import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TASK_GROUPS,
  createTaskGroup,
  deleteTaskGroup,
  getInitialTaskGroupId,
  getTaskGroups,
  updateTaskGroup
} from "../js/domain/taskGroups.js";

test("default groups are available without being written into existing state", () => {
  const state = { tasks: [{ id: "task-1", title: "Taken zonder groep" }] };
  assert.deepEqual(DEFAULT_TASK_GROUPS.map((group) => group.name), ["Gym", "Studie", "Werk", "Privé", "Financiën"]);
  assert.deepEqual(getTaskGroups(state).map((group) => group.id), [
    "default-gym", "default-study", "default-work", "default-private", "default-finances", "ungrouped"
  ]);
  assert.equal(state.taskGroups, undefined);
});

test("initial task group prefers ungrouped tasks then the first populated group", () => {
  const state = {
    taskGroups: [
      { id: "empty", name: "Leeg" },
      { id: "populated", name: "Werk" }
    ],
    tasks: [
      { id: "grouped-task", groupId: "populated", title: "Werktaak" },
      { id: "ungrouped-task", title: "Losse taak" }
    ]
  };
  assert.equal(getInitialTaskGroupId(state), "ungrouped");

  state.tasks = [state.tasks[0]];
  assert.equal(getInitialTaskGroupId(state), "populated");

  state.tasks = [];
  assert.equal(getInitialTaskGroupId(state), "empty");
});

test("task groups can be created and renamed with normalized unique names", () => {
  const groups = [...DEFAULT_TASK_GROUPS];
  const created = createTaskGroup(groups, "  Creatief  ", new Date("2026-12-28T12:00:00Z"));
  const renamed = updateTaskGroup(created, created.at(-1).id, "Projecten");
  assert.equal(renamed.at(-1).name, "Projecten");
  assert.throws(() => createTaskGroup(renamed, "gym"), /bestaat al/);
  assert.throws(() => createTaskGroup(renamed, "   "), /Geef de taakgroep een naam/);
  assert.throws(() => createTaskGroup(renamed, "x".repeat(41)), /maximaal 40/);
});

test("deleting a group keeps its tasks and history while unassigning those tasks", () => {
  const state = {
    taskGroups: [{ id: "group-1", name: "Project" }],
    tasks: [
      { id: "task-1", groupId: "group-1", title: "Werk", occurrenceId: "keep-this-id" },
      { id: "task-2", groupId: null, title: "Overig" }
    ],
    taskEvents: [{ id: "event-1", taskOccurrenceId: "keep-this-id", action: "completed" }]
  };
  const next = deleteTaskGroup(state, "group-1");
  assert.deepEqual(next.taskGroups, []);
  assert.deepEqual(next.tasks, [
    { id: "task-1", groupId: null, title: "Werk", occurrenceId: "keep-this-id" },
    { id: "task-2", groupId: null, title: "Overig" }
  ]);
  assert.deepEqual(next.taskEvents, state.taskEvents);
});
