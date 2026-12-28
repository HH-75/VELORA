import test from "node:test";
import assert from "node:assert/strict";
import {
  appendOccurrenceEvent,
  createTask,
  deleteTask,
  getOccurrenceState,
  getTaskOccurrenceId,
  getTaskOccurrences,
  updateTask
} from "../js/domain/tasks.js";

test("task creation trims its title and rejects missing or invalid values", () => {
  const tasks = createTask([], { title: "  Boodschappen doen  ", dueDate: "2026-12-20", time: "09:15" }, new Date("2026-12-20T08:00:00Z"));
  assert.equal(tasks[0].title, "Boodschappen doen");
  assert.equal(tasks[0].dueDate, "2026-12-20");
  assert.equal(tasks[0].time, "09:15");
  assert.throws(() => createTask([], { title: "   " }), /Geef de taak een titel/);
  assert.throws(() => createTask([], { title: "Taak", dueDate: "2026-02-30" }), /geldige datum/);
  assert.throws(() => createTask([], { title: "Taak", time: "25:90" }), /geldige tijd/);
});

test("task updates preserve its occurrence identity and completion history", () => {
  const tasks = createTask([], { title: "Eerste titel", dueDate: "2026-12-20" }, new Date("2026-12-20T08:00:00Z"));
  const occurrenceId = getTaskOccurrenceId(tasks[0]);
  const events = appendOccurrenceEvent([], occurrenceId, "completed", new Date("2026-12-20T08:30:00Z"));
  const updatedTasks = updateTask(tasks, tasks[0].id, { title: "Nieuwe titel", dueDate: "2026-12-21" });
  assert.equal(updatedTasks[0].title, "Nieuwe titel");
  assert.equal(updatedTasks[0].dueDate, "2026-12-21");
  assert.equal(getTaskOccurrenceId(updatedTasks[0]), occurrenceId);
  assert.equal(getOccurrenceState(getTaskOccurrenceId(updatedTasks[0]), events), true);
});

test("deleting a task removes its record but leaves completion events intact", () => {
  const tasks = createTask([], { title: "Afgeronde taak", dueDate: "2026-12-20" });
  const occurrenceId = getTaskOccurrenceId(tasks[0]);
  const events = appendOccurrenceEvent([], occurrenceId, "completed");
  const state = { tasks, taskEvents: events, appointments: [], transactions: [], budgets: [], goals: [], settings: {} };
  const nextState = deleteTask(state, tasks[0].id);
  assert.deepEqual(nextState.tasks, []);
  assert.deepEqual(nextState.taskEvents, events);
});

test("completion and reopening append independent events and preserve history", () => {
  const firstTime = new Date("2026-12-20T08:00:00.000Z");
  const secondTime = new Date("2026-12-20T09:00:00.000Z");
  const completed = appendOccurrenceEvent([], "task-1::2026-12-20", "completed", firstTime);
  const reopened = appendOccurrenceEvent(completed, "task-1::2026-12-20", "reopened", secondTime);
  assert.equal(completed.length, 1);
  assert.equal(reopened.length, 2);
  assert.equal(reopened[0].action, "completed");
  assert.equal(reopened[1].action, "reopened");
  assert.equal(reopened[0].taskOccurrenceId, "task-1::2026-12-20");
  assert.equal(getOccurrenceState("task-1::2026-12-20", reopened), false);
});

test("repeated completion of an already complete occurrence adds no duplicate action", () => {
  const events = appendOccurrenceEvent([], "task-1::2026-12-20", "completed", new Date("2026-12-20T08:00:00Z"));
  assert.equal(appendOccurrenceEvent(events, "task-1::2026-12-20", "completed").length, 1);
});

test("monthly recurrence clamps to the last valid date of February", () => {
  const tasks = [{ id: "monthly", title: "Maandelijks", dueDate: "2026-01-31", recurrence: "monthly" }];
  const occurrences = getTaskOccurrences(tasks, "2026-02-01", "2026-02-28");
  assert.deepEqual(occurrences.map((item) => item.dueDate), ["2026-02-28"]);
});

test("tasks create and update supported priority and recurrence values", () => {
  const tasks = createTask([], {
    title: "Wekelijkse planning",
    dueDate: "2026-12-21",
    priority: "high",
    recurrence: "weekly"
  });
  assert.equal(tasks[0].priority, "high");
  assert.equal(tasks[0].recurrence, "weekly");
  const updated = updateTask(tasks, tasks[0].id, {
    title: "Dagelijkse planning",
    dueDate: "2026-12-21",
    priority: "low",
    recurrence: "daily"
  });
  assert.equal(updated[0].id, tasks[0].id);
  assert.equal(updated[0].priority, "low");
  assert.equal(updated[0].recurrence, "daily");
  assert.throws(() => createTask([], { title: "Taak", priority: "urgent" }), /geldige prioriteit/);
  assert.throws(() => createTask([], { title: "Taak", recurrence: "yearly" }), /geldige herhaling/);
  assert.throws(() => createTask([], { title: "Taak", recurrence: "daily" }), /datum voor een herhalende taak/);
});

test("tasks preserve an optional group assignment through create and update", () => {
  const tasks = createTask([], { title: "Gym", groupId: "default-gym" });
  assert.equal(tasks[0].groupId, "default-gym");
  const updated = updateTask(tasks, tasks[0].id, { title: "Gym gewijzigd", groupId: "default-study" });
  assert.equal(updated[0].groupId, "default-study");
  assert.throws(() => createTask([], { title: "Ongeldige groep", groupId: " " }), /geldige taakgroep/);
});

test("daily and weekly recurrence expand only occurrences in the requested date range", () => {
  const tasks = [
    { id: "daily", title: "Dagelijks", dueDate: "2026-12-20", recurrence: "daily" },
    { id: "weekly", title: "Wekelijks", dueDate: "2026-12-14", recurrence: "weekly" }
  ];
  assert.deepEqual(
    getTaskOccurrences(tasks, "2026-12-20", "2026-12-27").map(({ id, dueDate }) => [id, dueDate]),
    [
      ["daily", "2026-12-20"],
      ["daily", "2026-12-21"],
      ["weekly", "2026-12-21"],
      ["daily", "2026-12-22"],
      ["daily", "2026-12-23"],
      ["daily", "2026-12-24"],
      ["daily", "2026-12-25"],
      ["daily", "2026-12-26"],
      ["daily", "2026-12-27"]
    ]
  );
});
