import test from "node:test";
import assert from "node:assert/strict";
import { createStorage, LEGACY_STORAGE_KEY, STORAGE_KEY } from "../js/storage.js";
import { createSampleState } from "../js/data/sampleData.js";
import { appendOccurrenceEvent, createTask, getTaskOccurrenceId } from "../js/domain/tasks.js";
import { createTransaction } from "../js/domain/finances.js";
import { createAppointment } from "../js/domain/appointments.js";

function fakeStorage(initial = null, legacy = null) {
  const values = new Map();
  if (initial !== null) values.set(STORAGE_KEY, initial);
  if (legacy !== null) values.set(LEGACY_STORAGE_KEY, legacy);
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, next) {
      assert.ok([STORAGE_KEY, LEGACY_STORAGE_KEY].includes(key));
      values.set(key, next);
    },
    removeItem(key) { values.delete(key); },
    read(key = STORAGE_KEY) { return values.get(key) ?? null; }
  };
}

test("the rebrand preserves both established browser storage keys", () => {
  assert.equal(LEGACY_STORAGE_KEY, "velora.applicationData.v1");
  assert.equal(STORAGE_KEY, "velora.applicationData.v2");
});

test("sample data is initialized once and is not restored after its records are removed", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const first = storage.load(new Date(2026, 11, 20));
  assert.equal(first.schemaVersion, 2);
  assert.equal(first.sampleDataLoaded, true);
  first.tasks = [];
  first.notes = [];
  first.appointments = [];
  first.transactions = [];
  first.budgets = [];
  first.goals = [];
  storage.save(first);
  const nextLaunch = storage.load();
  assert.equal(nextLaunch.tasks.length, 0);
  assert.equal(nextLaunch.notes.length, 0);
  assert.equal(nextLaunch.sampleDataLoaded, true);
});

test("note records persist through storage reload", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const notes = [{ id: "note-test", title: "Bewaarbaar", body: "Een gewone tekstnotitie.", isSample: false }];
  storage.save({ ...state, notes });
  assert.deepEqual(storage.load().notes, notes);
});

test("notes and folders persist with optional note metadata and keep legacy state valid", () => {
  const stateWithoutFolders = createSampleState(new Date(2026, 11, 20));
  stateWithoutFolders.schemaVersion = 2;
  stateWithoutFolders.settings.density = "comfortable";
  const oldStoredValue = JSON.stringify(stateWithoutFolders);
  const oldStorage = fakeStorage(oldStoredValue);
  assert.deepEqual(createStorage(oldStorage).load().notes, stateWithoutFolders.notes);
  assert.equal(oldStorage.read(), oldStoredValue);

  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const noteFolders = [{ id: "folder-study", name: "Studie" }];
  const notes = [{
    id: "note-formatted", title: "Weekplanning", body: "# Taken\n\n- [ ] Oefenen",
    folderId: "folder-study", isPinned: true, isSample: false
  }];
  storage.save({ ...state, notes, noteFolders });
  assert.deepEqual(storage.load().notes, notes);
  assert.deepEqual(storage.load().noteFolders, noteFolders);
});

test("income and expense transactions persist as integer cents", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const transactions = createTransaction(state.transactions, {
    description: "Koffie", amount: "2,35", type: "expense", category: "Eten", date: "2026-12-21"
  });
  storage.save({ ...state, transactions });
  const restored = storage.load().transactions.find((item) => item.description === "Koffie");
  assert.equal(restored.amountCents, 235);
  assert.equal(restored.type, "expense");
  assert.equal(restored.category, "Eten");
});

test("appointments persist with their validated local date and time", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const appointments = createAppointment(state.appointments, {
    title: "Afspraak",
    date: "2026-12-21",
    time: "13:45"
  });
  storage.save({ ...state, appointments });
  assert.deepEqual(storage.load().appointments, appointments);
});

test("optional task groups and task assignments persist without migration", () => {
  const existingState = createSampleState(new Date(2026, 11, 20));
  existingState.schemaVersion = 2;
  existingState.settings.density = "comfortable";
  const storedState = JSON.stringify(existingState);
  const backing = fakeStorage(storedState);
  const storage = createStorage(backing);
  const state = storage.load();
  assert.equal(state.taskGroups, undefined);
  assert.equal(backing.read(), storedState);
  const taskGroups = [{ id: "group-study", name: "Studie" }];
  const tasks = [{ ...state.tasks[0], groupId: "group-study" }, ...state.tasks.slice(1)];
  storage.save({ ...state, taskGroups, tasks });
  const restored = storage.load();
  assert.deepEqual(restored.taskGroups, taskGroups);
  assert.equal(restored.tasks[0].groupId, "group-study");
});

test("task group validation rejects duplicate names and dangling task assignments", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  for (const invalidState of [
    { ...state, taskGroups: [{ id: "one", name: "Studie" }, { id: "two", name: "studie" }] },
    { ...state, taskGroups: [{ id: "one", name: "Studie" }], tasks: [{ ...state.tasks[0], groupId: "missing" }, ...state.tasks.slice(1)] },
    { ...state, taskGroups: [], tasks: [{ ...state.tasks[0], groupId: "missing" }, ...state.tasks.slice(1)] }
  ]) {
    assert.throws(() => storage.save(invalidState), /ongeldige structuur/);
  }
});

test("older valid stored state without notes loads with an empty notes collection", () => {
  const state = createSampleState(new Date(2026, 11, 20));
  delete state.notes;
  const legacy = JSON.stringify(state);
  const backing = fakeStorage(null, legacy);
  const restored = createStorage(backing).load();
  assert.deepEqual(restored.notes, []);
  assert.equal(restored.tasks.length, state.tasks.length);
  assert.equal(backing.read(LEGACY_STORAGE_KEY), legacy);
  assert.equal(JSON.parse(backing.read()).schemaVersion, 2);
});

test("v1 migration preserves every existing record and completion event", () => {
  const state = createSampleState(new Date(2026, 11, 20));
  state.taskEvents = [{
    id: "history-1",
    taskOccurrenceId: "sample-task-today::2026-12-20",
    action: "completed",
    timestamp: "2026-12-20T09:00:00.000Z",
    localDate: "2026-12-20"
  }];
  const legacy = JSON.stringify(state);
  const backing = fakeStorage(null, legacy);

  const migrated = createStorage(backing).load();

  assert.equal(migrated.schemaVersion, 2);
  assert.deepEqual(migrated.tasks, state.tasks);
  assert.deepEqual(migrated.taskEvents, state.taskEvents);
  assert.deepEqual(migrated.appointments, state.appointments);
  assert.deepEqual(migrated.transactions, state.transactions);
  assert.deepEqual(migrated.budgets, state.budgets);
  assert.deepEqual(migrated.goals, state.goals);
  assert.deepEqual(migrated.notes, state.notes);
  assert.equal(migrated.sampleDataLoaded, state.sampleDataLoaded);
  assert.equal(migrated.settings.dateFormat, state.settings.dateFormat);
  assert.equal(migrated.settings.timeFormat, state.settings.timeFormat);
  assert.equal(migrated.settings.density, "comfortable");
  assert.equal(backing.read(LEGACY_STORAGE_KEY), legacy);
});

test("failed migration writes identify the cause and leave the original v1 data unchanged", () => {
  const legacy = JSON.stringify(createSampleState(new Date(2026, 11, 20)));
  const backing = fakeStorage(null, legacy);
  const failingStorage = createStorage({
    getItem(key) { return backing.getItem(key); },
    setItem(key, value) {
      if (key === STORAGE_KEY) throw new Error("quota exceeded");
      backing.setItem(key, value);
    },
    removeItem(key) { backing.removeItem(key); }
  });

  assert.throws(() => failingStorage.load(), /migreren.*quota exceeded/);
  assert.equal(backing.read(LEGACY_STORAGE_KEY), legacy);
  assert.equal(backing.read(STORAGE_KEY), null);
});

test("malformed stored JSON is reported and not overwritten", () => {
  const backing = fakeStorage("{bad json");
  const storage = createStorage(backing);
  assert.throws(() => storage.load(), /ongeldige JSON/);
  assert.equal(backing.read(), "{bad json");
});

test("malformed individual records are rejected without changing valid saved records", () => {
  const backing = fakeStorage();
  const state = createStorage(backing).load(new Date(2026, 11, 20));
  const cases = [
    { ...state, tasks: [...state.tasks, null] },
    { ...state, transactions: [...state.transactions, { id: "missing-description", type: "income", amountCents: 500, date: "2026-12-20", category: "Werk" }] },
    { ...state, notes: [null] },
    { ...state, notes: [{ id: "note-pinned", title: "Notitie", body: "Tekst", isPinned: "yes" }] },
    { ...state, noteFolders: [{ id: "folder", name: "Studie" }], notes: [{ id: "note", title: "Los", body: "Tekst", folderId: "missing" }] },
    { ...state, noteFolders: [{ id: "one", name: "Studie" }, { id: "two", name: "studie" }] },
    { ...state, taskEvents: [{ id: "broken-event", taskOccurrenceId: "task-1::2026-12-20", action: "completed", timestamp: "not-a-date", localDate: "2026-12-20" }] }
  ];

  for (const invalidState of cases) {
    const saved = JSON.stringify(invalidState);
    backing.setItem(STORAGE_KEY, saved);
    assert.throws(() => createStorage(backing).load(), /ongeldige of niet-ondersteunde structuur/);
    assert.equal(backing.read(), saved);
    assert.equal(JSON.parse(backing.read()).tasks[0].id, state.tasks[0].id);
  }
});

test("a failed save leaves the previously stored valid data unchanged", () => {
  const backing = fakeStorage();
  const state = createStorage(backing).load(new Date(2026, 11, 20));
  const saved = backing.read();
  const failingStorage = createStorage({
    getItem() { return saved; },
    setItem() { throw new Error("quota exceeded"); }
  });

  assert.throws(() => failingStorage.save({ ...state, notes: [] }), /opslaan.*quota exceeded/);
  assert.equal(backing.read(), saved);
});

test("a failed first-launch sample write is reported instead of returning unsaved data", () => {
  let writeAttempts = 0;
  const storage = createStorage({
    getItem() { return null; },
    setItem() { writeAttempts += 1; throw new Error("storage unavailable"); }
  });

  assert.throws(() => storage.load(new Date(2026, 11, 20)), /initialiseren.*storage unavailable/);
  assert.equal(writeAttempts, 1);
});

test("restricted browser storage reports a security-specific error without overwriting data", () => {
  const saved = JSON.stringify(createSampleState(new Date(2026, 11, 20)));
  const backing = fakeStorage(saved);
  const storage = createStorage({
    getItem() { throw new DOMException("Access denied", "SecurityError"); },
    setItem(key, value) { backing.setItem(key, value); }
  });

  assert.throws(() => storage.load(), (error) => {
    assert.match(error.message, /Browseropslag is geblokkeerd/);
    assert.match(error.message, /lokale HTTP-server/);
    assert.equal(error.cause.name, "SecurityError");
    return true;
  });
  assert.equal(backing.read(), saved);
});

test("a localStorage property getter failure is caught by load instead of escaping initialization", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() { throw new DOMException("Access denied", "SecurityError"); }
  });

  try {
    assert.throws(() => createStorage().load(), /Browseropslag is geblokkeerd/);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});

test("storage quota errors explain the failure and preserve previously saved data", () => {
  const backing = fakeStorage();
  const state = createStorage(backing).load(new Date(2026, 11, 20));
  const saved = backing.read();
  const fullStorage = createStorage({
    getItem(key) { return backing.getItem(key); },
    setItem() { throw new DOMException("Storage is full", "QuotaExceededError"); }
  });

  assert.throws(() => fullStorage.save({ ...state, notes: [] }), /Browseropslag is vol/);
  assert.equal(backing.read(), saved);
});

test("imports validate v1 and v2 state without writing before explicit replacement", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const currentState = storage.load(new Date(2026, 11, 20));
  const currentValue = backing.read();
  const legacy = createSampleState(new Date(2026, 11, 21));

  const imported = storage.parseImport(JSON.stringify(legacy));
  assert.equal(imported.schemaVersion, 2);
  assert.equal(imported.tasks[0].dueDate, "2026-12-21");
  assert.equal(backing.read(), currentValue);
  assert.deepEqual(storage.parseImport(JSON.stringify(currentState)), currentState);
  assert.throws(() => storage.parseImport("{broken"), /geldige JSON/);
  assert.throws(() => storage.parseImport(JSON.stringify({ schemaVersion: 99 })), /geldige LifyTrack-gegevens/);
  assert.equal(backing.read(), currentValue);
});

test("clearing data persists an empty state and prevents sample reload", () => {
  const legacy = JSON.stringify(createSampleState(new Date(2026, 11, 20)));
  const backing = fakeStorage(null, legacy);
  const storage = createStorage(backing);

  const result = storage.clear();

  assert.equal(result.state.schemaVersion, 2);
  assert.equal(result.state.sampleDataLoaded, true);
  assert.deepEqual(result.state.tasks, []);
  assert.equal(result.cleanupError, null);
  assert.equal(backing.read(LEGACY_STORAGE_KEY), null);
  assert.deepEqual(storage.load().tasks, []);
});

test("legacy cleanup failure reports the error after persisting the empty state", () => {
  const legacy = JSON.stringify(createSampleState(new Date(2026, 11, 20)));
  const backing = fakeStorage(null, legacy);
  const storage = createStorage({
    getItem(key) { return backing.getItem(key); },
    setItem(key, value) { backing.setItem(key, value); },
    removeItem() { throw new Error("storage unavailable"); }
  });

  const result = storage.clear();

  assert.deepEqual(result.state.tasks, []);
  assert.match(result.cleanupError.message, /oude lokale kopie kon niet worden verwijderd/);
  assert.equal(backing.read(LEGACY_STORAGE_KEY), legacy);
  assert.deepEqual(storage.load().tasks, []);
});

test("created and completed tasks persist through storage reload", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const tasks = createTask(state.tasks, {
    title: "Persistente taak",
    dueDate: "2026-12-21",
    priority: "high",
    recurrence: "weekly"
  });
  const createdTask = tasks[tasks.length - 1];
  const taskEvents = appendOccurrenceEvent(
    state.taskEvents,
    getTaskOccurrenceId(createdTask),
    "completed",
    new Date("2026-12-21T09:00:00Z")
  );
  storage.save({ ...state, tasks, taskEvents });

  const restored = storage.load();
  assert.equal(restored.tasks.find((task) => task.id === createdTask.id)?.title, "Persistente taak");
  assert.equal(restored.tasks.find((task) => task.id === createdTask.id)?.priority, "high");
  assert.equal(restored.tasks.find((task) => task.id === createdTask.id)?.recurrence, "weekly");
  assert.equal(restored.taskEvents.at(-1)?.taskOccurrenceId, getTaskOccurrenceId(createdTask));
  assert.equal(restored.taskEvents.at(-1)?.action, "completed");
});

test("unavailable storage is reported as a recoverable error", () => {
  const storage = createStorage({ getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
  assert.throws(() => storage.load(), /lokale gegevens niet lezen.*blocked/);
});
