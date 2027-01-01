import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState, createStorage, LEGACY_STORAGE_KEY, STORAGE_KEY } from "../js/storage.js";
import { createSampleState } from "../js/data/sampleData.js";
import {
  appendOccurrenceEvent,
  createTask,
  deleteTask,
  getTaskOccurrenceId,
  updateTask
} from "../js/domain/tasks.js";
import { createBudget, createTransaction } from "../js/domain/finances.js";
import { createAppointment } from "../js/domain/appointments.js";
import { addGoalSavings, createGoal } from "../js/domain/goals.js";
import { createNote, createNoteFolder, toggleNotePinned } from "../js/domain/notes.js";
import { updateSettings } from "../js/domain/settings.js";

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

function createStateWithAllCollections() {
  const state = createEmptyState(true);
  state.tasks = [{ id: "task-1", title: "Taak", priority: "normal", recurrence: "none", occurrenceId: "task-1::once" }];
  state.taskGroups = [{ id: "group-1", name: "Studie" }];
  state.taskEvents = [{
    id: "event-1",
    taskOccurrenceId: "task-1::once",
    action: "completed",
    timestamp: "2027-01-02T09:00:00.000Z",
    localDate: "2027-01-02"
  }];
  state.appointments = [{ id: "appointment-1", title: "Afspraak", date: "2027-01-02", time: "10:00" }];
  state.transactions = [{
    id: "transaction-1",
    description: "Uitgave",
    type: "expense",
    amountCents: 1250,
    category: "Eten",
    date: "2027-01-02"
  }];
  state.budgets = [{ id: "budget-1", month: "2027-01", amountCents: 50000 }];
  state.goals = [{
    id: "goal-1",
    title: "Spaardoel",
    currentValue: 10,
    targetValue: 100,
    savingsTransactions: [{
      id: "savings-1",
      type: "deposit",
      amountCents: 1000,
      date: "2027-01-02"
    }]
  }];
  state.notes = [{ id: "note-1", title: "Notitie", body: "Inhoud" }];
  state.noteFolders = [{ id: "folder-1", name: "Persoonlijk" }];
  return state;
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
  assert.deepEqual(first.appointments, []);
  assert.equal(first.goals.find((goal) => goal.id === "sample-goal").category, "financial");
  assert.equal(first.goals.find((goal) => goal.id === "sample-goal").unit, "EUR");
  assert.deepEqual(createStorage(backing).load(), first);
  assert.deepEqual(JSON.parse(backing.read()), first);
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

test("existing valid user state is loaded without seeding samples even when its sample flag is false", () => {
  const state = createEmptyState(false);
  state.tasks = [{
    id: "user-task", title: "Bewaarde taak", dueDate: "2027-01-02", priority: "normal", recurrence: "none"
  }];
  state.goals = [{
    id: "sample-goal",
    title: "Spaardoel",
    currentValue: 240,
    targetValue: 600,
    isSample: true,
    savingsTransactions: [{
      id: "saved-deposit",
      type: "deposit",
      amountCents: 1000,
      date: "2026-12-31"
    }]
  }];
  const original = JSON.stringify(state);
  const backing = fakeStorage(original);

  assert.deepEqual(createStorage(backing).load(), state);
  assert.equal(backing.read(), original);
});

test("all user data survives closing and reopening with the same storage alongside samples", () => {
  const backing = fakeStorage();
  const firstStorage = createStorage(backing);
  const initial = firstStorage.load(new Date(2026, 11, 20));
  const createdAt = new Date("2026-12-21T10:00:00.000Z");
  const taskGroups = [{ id: "group-persisted", name: "Persoonlijk" }];
  const tasks = createTask(initial.tasks, {
    title: "Persistente taak",
    dueDate: "2026-12-22",
    time: "08:30",
    priority: "high",
    recurrence: "none",
    groupId: "group-persisted"
  }, createdAt);
  const userTask = tasks.at(-1);
  const taskEvents = appendOccurrenceEvent(
    initial.taskEvents,
    getTaskOccurrenceId(userTask),
    "completed",
    createdAt
  );
  const appointments = createAppointment(initial.appointments, {
    title: "Persistente afspraak", date: "2026-12-23", time: "11:15"
  }, createdAt);
  const noteFolders = createNoteFolder(initial.noteFolders, { name: "Project" }, createdAt);
  const folder = noteFolders.at(-1);
  const createdNotes = createNote(initial.notes, {
    title: "Persistente notitie", body: "Bewaar deze inhoud.", folderId: folder.id
  }, createdAt);
  const notes = toggleNotePinned(createdNotes, createdNotes.at(-1).id);
  const transactions = createTransaction(initial.transactions, {
    description: "Persistente uitgave",
    amount: "8,25",
    type: "expense",
    category: "Wonen",
    date: "2026-12-21"
  }, createdAt);
  const budgets = createBudget(initial.budgets, {
    month: "2027-01", amount: "250,00", category: "Wonen"
  }, createdAt);
  const goals = createGoal(initial.goals, {
    title: "Persistent doel",
    currentValue: "2",
    targetValue: "8",
    unit: "stappen",
    category: "personal",
    targetDate: "2027-06-30"
  }, createdAt);
  const savedState = updateSettings({
    ...initial,
    taskGroups,
    tasks,
    taskEvents,
    appointments,
    noteFolders,
    notes,
    transactions,
    budgets,
    goals
  }, {
    firstDayOfWeek: 0,
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    density: "compact"
  });

  firstStorage.save(savedState);
  const reopenedState = createStorage(backing).load();

  assert.deepEqual(reopenedState, savedState);
  assert.ok(reopenedState.tasks.some((item) => item.id === "sample-task-today" && item.isSample));
  assert.ok(reopenedState.notes.some((item) => item.id === "sample-note" && item.isSample));
  assert.ok(reopenedState.transactions.some((item) => item.id === "sample-income" && item.isSample));
  assert.ok(reopenedState.budgets.some((item) => item.id === "sample-budget" && item.isSample));
  assert.ok(reopenedState.goals.some((item) => item.id === "sample-goal" && item.isSample));
  assert.equal(reopenedState.appointments.some((item) => item.id === "sample-appointment"), false);
});

test("savings history persists on reload and legacy goals without history remain valid", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = createEmptyState(false);
  state.goals = [
    { id: "legacy-euro-goal", title: "Fiets", currentValue: 40, targetValue: 100, unit: "euro", category: "financial" },
    { id: "legacy-book-goal", title: "Boeken", currentValue: 2, targetValue: 8, unit: "boeken", category: "personal" }
  ];
  storage.save(state);

  const reopened = createStorage(backing).load();
  const updatedGoals = addGoalSavings(
    reopened.goals,
    "legacy-euro-goal",
    { amount: "5,25", description: "Verjaardagsgeld" },
    new Date(2027, 0, 3, 10)
  );
  storage.save({ ...reopened, goals: updatedGoals });

  const restored = createStorage(backing).load();
  assert.equal(restored.goals.find((goal) => goal.id === "legacy-euro-goal").currentValue, 45.25);
  assert.deepEqual(restored.goals.find((goal) => goal.id === "legacy-euro-goal").savingsTransactions[0], {
    id: restored.goals.find((goal) => goal.id === "legacy-euro-goal").savingsTransactions[0].id,
    type: "deposit",
    amountCents: 525,
    date: "2027-01-03",
    description: "Verjaardagsgeld"
  });
  assert.deepEqual(restored.goals.find((goal) => goal.id === "legacy-book-goal"), state.goals[1]);
});

test("record edits and deletions survive another close and reopen cycle", () => {
  const backing = fakeStorage();
  const firstStorage = createStorage(backing);
  const initial = firstStorage.load(new Date(2026, 11, 20));
  const tasks = createTask(initial.tasks, {
    title: "Taak voor bewerking",
    dueDate: "2026-12-21",
    priority: "normal",
    recurrence: "none"
  }, new Date("2026-12-20T10:00:00.000Z"));
  const taskId = tasks.at(-1).id;
  firstStorage.save({ ...initial, tasks });

  const reopened = createStorage(backing).load();
  const updatedState = {
    ...reopened,
    tasks: updateTask(reopened.tasks, taskId, {
      title: "Aangepaste taak",
      dueDate: "2026-12-22",
      priority: "high",
      recurrence: "none"
    })
  };
  createStorage(backing).save(updatedState);

  const reopenedAfterEdit = createStorage(backing).load();
  assert.equal(reopenedAfterEdit.tasks.find((item) => item.id === taskId)?.title, "Aangepaste taak");
  const deletedState = deleteTask(reopenedAfterEdit, taskId);
  createStorage(backing).save(deletedState);

  const reopenedAfterDelete = createStorage(backing).load();
  assert.equal(reopenedAfterDelete.tasks.some((item) => item.id === taskId), false);
  assert.ok(reopenedAfterDelete.tasks.some((item) => item.id === "sample-task-today"));
});

test("loading removes only the retired sample appointment and persists the cleanup", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const retiredSample = {
    id: "sample-appointment", title: "Studieblok", date: "2027-01-01", time: "13:00", isSample: true
  };
  const realAppointment = {
    id: "real-appointment", title: "Doktersafspraak", date: "2027-01-02", time: "09:15", isSample: false
  };
  const otherSample = {
    id: "other-sample-appointment", title: "Andere sample", date: "2027-01-03", time: "10:00", isSample: true
  };
  const stored = { ...state, appointments: [retiredSample, realAppointment, otherSample] };
  backing.setItem(STORAGE_KEY, JSON.stringify(stored));

  const expected = { ...stored, appointments: [realAppointment, otherSample] };
  assert.deepEqual(storage.load(), expected);
  assert.deepEqual(JSON.parse(backing.read()), expected);
  assert.deepEqual(storage.load(), expected);
});

test("retired sample appointment cleanup failure preserves the stored state", () => {
  const state = createSampleState(new Date(2026, 11, 20));
  state.schemaVersion = 2;
  state.settings.density = "comfortable";
  state.appointments = [{
    id: "sample-appointment", title: "Studieblok", date: "2027-01-01", time: "13:00", isSample: true
  }];
  const original = JSON.stringify(state);
  const backing = fakeStorage(original);
  const failingStorage = createStorage({
    getItem(key) { return backing.getItem(key); },
    setItem(key, value) {
      if (key === STORAGE_KEY) throw new Error("quota exceeded");
      backing.setItem(key, value);
    },
    removeItem(key) { backing.removeItem(key); }
  });

  assert.throws(() => failingStorage.load(), /opschonen.*quota exceeded/);
  assert.equal(backing.read(), original);
});

test("importing older sample data cannot restore the retired sample appointment", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const realAppointment = {
    id: "real-appointment", title: "Doktersafspraak", date: "2027-01-02", time: "09:15", isSample: false
  };
  const imported = storage.parseImport({
    ...state,
    appointments: [
      { id: "sample-appointment", title: "Studieblok", date: "2027-01-01", time: "13:00", isSample: true },
      realAppointment
    ]
  });

  assert.deepEqual(imported.appointments, [realAppointment]);
  assert.deepEqual(imported.tasks, state.tasks);
  assert.deepEqual(imported.notes, state.notes);
  assert.deepEqual(imported.transactions, state.transactions);
  assert.deepEqual(imported.budgets, state.budgets);
  assert.deepEqual(imported.goals, state.goals);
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

test("imports and storage reject duplicate IDs in every productivity collection", () => {
  const state = createStateWithAllCollections();
  const saved = JSON.stringify(state);
  const backing = fakeStorage(saved);
  const storage = createStorage(backing);
  const cases = [
    ["tasks", (duplicate) => { duplicate.title = "Andere taak"; }],
    ["taskGroups", (duplicate) => { duplicate.name = "Werk"; }],
    ["taskEvents", (duplicate) => { duplicate.action = "reopened"; }],
    ["appointments", (duplicate) => { duplicate.title = "Andere afspraak"; }],
    ["transactions", (duplicate) => { duplicate.description = "Andere uitgave"; }],
    ["budgets", (duplicate) => { duplicate.amountCents = 60000; }],
    ["goals", (duplicate) => { duplicate.title = "Ander doel"; }],
    ["notes", (duplicate) => { duplicate.title = "Andere notitie"; }],
    ["noteFolders", (duplicate) => { duplicate.name = "Werk"; }]
  ];

  for (const [collection, customizeDuplicate] of cases) {
    const candidate = JSON.parse(saved);
    const duplicate = { ...candidate[collection][0] };
    customizeDuplicate(duplicate);
    candidate[collection].push(duplicate);
    assert.throws(() => storage.parseImport(candidate), /geldige LifyTrack-gegevens/, collection);
    assert.throws(() => storage.save(candidate), /ongeldige structuur/, collection);
    assert.equal(backing.read(), saved, `${collection} rejection must not overwrite saved data`);

    const invalidStoredValue = JSON.stringify(candidate);
    const invalidBacking = fakeStorage(invalidStoredValue);
    assert.throws(() => createStorage(invalidBacking).load(), /ongeldige of niet-ondersteunde structuur/, collection);
    assert.equal(invalidBacking.read(), invalidStoredValue, `${collection} load rejection must preserve stored data`);
  }

  const duplicateSavingsTransaction = JSON.parse(saved);
  duplicateSavingsTransaction.goals[0].savingsTransactions.push({
    ...duplicateSavingsTransaction.goals[0].savingsTransactions[0],
    amountCents: 2000
  });
  assert.throws(() => storage.parseImport(duplicateSavingsTransaction), /geldige LifyTrack-gegevens/);
  assert.equal(backing.read(), saved);
});

test("duplicate IDs in legacy imports are rejected without changing existing data", () => {
  const backing = fakeStorage(JSON.stringify(createStateWithAllCollections()));
  const storage = createStorage(backing);
  const saved = backing.read();
  const legacy = createSampleState(new Date(2027, 0, 2));
  legacy.tasks.push({ ...legacy.tasks[0], title: "Dubbele taak-ID" });

  assert.throws(() => storage.parseImport(JSON.stringify(legacy)), /geldige LifyTrack-gegevens/);
  assert.equal(backing.read(), saved);
  assert.deepEqual(storage.load(), JSON.parse(saved));
});

test("storage validation rejects unsupported task priorities and accepts supported or unset values", () => {
  for (const priority of ["low", "normal", "high", null, undefined]) {
    const state = createStateWithAllCollections();
    if (priority === undefined) delete state.tasks[0].priority;
    else state.tasks[0].priority = priority;
    assert.doesNotThrow(() => createStorage().parseImport(state));
  }

  const legacy = createSampleState(new Date(2027, 0, 2));
  delete legacy.tasks[0].priority;
  assert.doesNotThrow(() => createStorage().parseImport(legacy));

  const state = createStateWithAllCollections();
  const backing = fakeStorage(JSON.stringify(state));
  const storage = createStorage(backing);
  const saved = backing.read();
  const invalidState = JSON.parse(saved);
  invalidState.tasks[0].priority = "urgent";

  assert.throws(() => storage.parseImport(invalidState), /geldige LifyTrack-gegevens/);
  assert.throws(() => storage.save(invalidState), /ongeldige structuur/);
  assert.equal(backing.read(), saved);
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

test("v1 migration preserves transactions with missing descriptions and leaves the legacy value unchanged", () => {
  const state = createSampleState(new Date(2026, 11, 20));
  state.transactions = [
    { id: "legacy-expense", type: "expense", amountCents: 1250, category: "Wonen", date: "2026-12-20", isSample: false },
    { id: "legacy-income", type: "income", amountCents: 5000, category: "Salaris", date: "2026-12-20", isSample: false }
  ];
  const legacy = JSON.stringify(state);
  const backing = fakeStorage(null, legacy);

  const migrated = createStorage(backing).load();
  const expectedTransactions = state.transactions.map((transaction) => ({
    ...transaction,
    description: "Onbekende transactie"
  }));

  assert.deepEqual(migrated.transactions, expectedTransactions);
  assert.deepEqual(migrated.tasks, state.tasks);
  assert.deepEqual(migrated.taskEvents, state.taskEvents);
  assert.deepEqual(migrated.appointments, state.appointments);
  assert.deepEqual(migrated.budgets, state.budgets);
  assert.deepEqual(migrated.goals, state.goals);
  assert.deepEqual(migrated.notes, state.notes);
  assert.equal(migrated.sampleDataLoaded, state.sampleDataLoaded);
  assert.equal(backing.read(LEGACY_STORAGE_KEY), legacy);
  assert.deepEqual(JSON.parse(backing.read(STORAGE_KEY)).transactions, expectedTransactions);
  assert.deepEqual(createStorage(backing).load(), migrated);
  assert.equal(backing.read(LEGACY_STORAGE_KEY), legacy);
});

test("v1 migration recovers an invalid description from an existing legacy text field", () => {
  const state = createSampleState(new Date(2026, 11, 20));
  state.transactions = [
    { id: "legacy-with-memo", description: null, memo: "Boodschappen", type: "expense", amountCents: 1250, category: "Wonen", date: "2026-12-20" },
    { id: "legacy-with-title", description: "  ", title: "Studietoelage", type: "income", amountCents: 5000, category: "Salaris", date: "2026-12-20" }
  ];
  const backing = fakeStorage(null, JSON.stringify(state));

  const migrated = createStorage(backing).load();

  assert.equal(migrated.transactions[0].description, "Boodschappen");
  assert.equal(migrated.transactions[1].description, "Studietoelage");
  assert.equal(migrated.transactions[0].memo, "Boodschappen");
  assert.equal(migrated.transactions[1].title, "Studietoelage");
});

test("failed migration writes identify the cause and leave the original v1 data unchanged", () => {
  const state = createSampleState(new Date(2026, 11, 20));
  state.transactions = [
    { id: "legacy-expense", type: "expense", amountCents: 1250, category: "Wonen", date: "2026-12-20" },
    { id: "legacy-income", type: "income", amountCents: 5000, category: "Salaris", date: "2026-12-20" }
  ];
  const legacy = JSON.stringify(state);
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
