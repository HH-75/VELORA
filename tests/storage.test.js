import test from "node:test";
import assert from "node:assert/strict";
import { createStorage, STORAGE_KEY } from "../js/storage.js";
import { appendOccurrenceEvent, createTask, getTaskOccurrenceId } from "../js/domain/tasks.js";
import { createTransaction } from "../js/domain/finances.js";

function fakeStorage(initial = null) {
  let value = initial;
  return {
    getItem() { return value; },
    setItem(key, next) { assert.equal(key, STORAGE_KEY); value = next; },
    read() { return value; }
  };
}

test("sample data is initialized once and is not restored after its records are removed", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const first = storage.load(new Date(2026, 11, 20));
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

test("older valid stored state without notes loads with an empty notes collection", () => {
  const backing = fakeStorage();
  const firstStorage = createStorage(backing);
  const state = firstStorage.load(new Date(2026, 11, 20));
  delete state.notes;
  backing.setItem(STORAGE_KEY, JSON.stringify(state));

  const restored = createStorage(backing).load();
  assert.deepEqual(restored.notes, []);
  assert.equal(restored.tasks.length, state.tasks.length);
});

test("malformed stored JSON is reported and not overwritten", () => {
  const backing = fakeStorage("{bad json");
  const storage = createStorage(backing);
  assert.throws(() => storage.load(), /kan de lokale gegevens niet veilig laden/);
  assert.equal(backing.read(), "{bad json");
});

test("malformed individual records are rejected without changing valid saved records", () => {
  const backing = fakeStorage();
  const state = createStorage(backing).load(new Date(2026, 11, 20));
  const cases = [
    { ...state, tasks: [...state.tasks, null] },
    { ...state, transactions: [...state.transactions, { id: "missing-description", type: "income", amountCents: 500, date: "2026-12-20", category: "Werk" }] },
    { ...state, notes: [null] },
    { ...state, taskEvents: [{ id: "broken-event", taskOccurrenceId: "task-1::2026-12-20", action: "completed", timestamp: "not-a-date", localDate: "2026-12-20" }] }
  ];

  for (const invalidState of cases) {
    const saved = JSON.stringify(invalidState);
    backing.setItem(STORAGE_KEY, saved);
    assert.throws(() => createStorage(backing).load(), /kan de lokale gegevens niet veilig laden/);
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

  assert.throws(() => failingStorage.save({ ...state, notes: [] }), /Wijzigingen konden niet lokaal worden opgeslagen/);
  assert.equal(backing.read(), saved);
});

test("a failed first-launch sample write is reported instead of returning unsaved data", () => {
  let writeAttempts = 0;
  const storage = createStorage({
    getItem() { return null; },
    setItem() { writeAttempts += 1; throw new Error("storage unavailable"); }
  });

  assert.throws(() => storage.load(new Date(2026, 11, 20)), /kan de lokale gegevens niet veilig laden/);
  assert.equal(writeAttempts, 1);
});

test("created and completed tasks persist through storage reload", () => {
  const backing = fakeStorage();
  const storage = createStorage(backing);
  const state = storage.load(new Date(2026, 11, 20));
  const tasks = createTask(state.tasks, { title: "Persistente taak", dueDate: "2026-12-21" });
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
  assert.equal(restored.taskEvents.at(-1)?.taskOccurrenceId, getTaskOccurrenceId(createdTask));
  assert.equal(restored.taskEvents.at(-1)?.action, "completed");
});

test("unavailable storage is reported as a recoverable error", () => {
  const storage = createStorage({ getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
  assert.throws(() => storage.load(), /kan de lokale gegevens niet veilig laden/);
});
