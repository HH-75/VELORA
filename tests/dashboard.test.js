import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getDashboardData } from "../js/domain/dashboard.js";
import { appendOccurrenceEvent, createTask, getTaskOccurrenceId } from "../js/domain/tasks.js";

test("dashboard separates today's and overdue tasks and includes tasks through today plus six local days", () => {
  const state = {
    tasks: [
      { id: "today", title: "Vandaag", dueDate: "2026-12-20", recurrence: "none" },
      { id: "old", title: "Achterstallig", dueDate: "2026-12-19", recurrence: "none" },
      { id: "last-included", title: "Laatste dag in venster", dueDate: "2026-12-26", time: "18:30", recurrence: "none" },
      { id: "first-excluded", title: "Buiten venster", dueDate: "2026-12-27", recurrence: "none" }
    ],
    taskEvents: [],
    appointments: [],
    transactions: [], budgets: [], goals: [],
    settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));
  assert.deepEqual(data.todayOccurrences.map((item) => item.title), ["Vandaag"]);
  assert.deepEqual(data.overdueOccurrences.map((item) => item.title), ["Achterstallig"]);
  assert.deepEqual(data.upcomingTasks.map((item) => item.title), ["Vandaag", "Laatste dag in venster"]);
  assert.equal(data.upcomingTasks[1].dueDate, "2026-12-26");
  assert.equal(data.upcomingTasks[1].time, "18:30");
});

test("dashboard upcoming tasks are empty when no tasks fall in the local date window", () => {
  const state = {
    tasks: [{ id: "outside", title: "Later", dueDate: "2026-12-27", recurrence: "none" }],
    taskEvents: [], appointments: [], transactions: [], budgets: [], goals: [], settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));
  assert.deepEqual(data.upcomingTasks, []);
});

test("Dashboard UI provides an upcoming-task empty state and no budget status", async () => {
  const source = await readFile(new URL("../js/pages/dashboard.js", import.meta.url), "utf8");
  assert.match(source, /data\.upcomingTasks\.length === 0/);
  assert.match(source, /Geen taken gepland in de komende zeven dagen\./);
  assert.doesNotMatch(source, /budget|Budget/);
});

test("weekly productivity always uses Monday through Sunday, regardless of stored setting", () => {
  const sundayState = {
    tasks: [
      { id: "sunday", title: "Zondag", dueDate: "2026-12-20", recurrence: "none" },
      { id: "monday", title: "Maandag", dueDate: "2026-12-21", recurrence: "none" }
    ],
    taskEvents: [{ id: "e1", taskOccurrenceId: "sunday::2026-12-20", action: "completed", timestamp: "2026-12-20T09:00:00.000Z", localDate: "2026-12-20" }],
    appointments: [], transactions: [], budgets: [], goals: [], settings: { firstDayOfWeek: 0 }
  };
  const sundayData = getDashboardData(sundayState, new Date(2026, 11, 20, 10));
  assert.deepEqual(sundayData.week, { start: "2026-12-14", end: "2026-12-20" });
  assert.equal(sundayData.productivity.due, 1);
  assert.equal(sundayData.productivity.completed, 1);
  assert.equal(sundayData.productivity.percentage, 100);

  const mondayState = {
    ...sundayState,
    tasks: [
      { id: "monday", title: "Maandag", dueDate: "2026-12-21", recurrence: "none" },
      { id: "sunday", title: "Zondag", dueDate: "2026-12-27", recurrence: "none" }
    ],
    taskEvents: [{ id: "e2", taskOccurrenceId: "monday::2026-12-21", action: "completed", timestamp: "2026-12-21T09:00:00.000Z", localDate: "2026-12-21" }]
  };
  const mondayData = getDashboardData(mondayState, new Date(2026, 11, 21, 10));
  assert.deepEqual(mondayData.week, { start: "2026-12-21", end: "2026-12-27" });
  assert.equal(mondayData.productivity.due, 2);
  assert.equal(mondayData.productivity.completed, 1);
  assert.equal(mondayData.productivity.percentage, 50);
});

test("Dashboard task summaries reflect tasks and events from shared state", () => {
  const tasks = createTask([], { title: "Gedeelde taak", dueDate: "2026-12-20" });
  const task = tasks[0];
  const taskEvents = appendOccurrenceEvent([], getTaskOccurrenceId(task), "completed", new Date(2026, 11, 20, 9));
  const state = {
    tasks, taskEvents, appointments: [], transactions: [], budgets: [], goals: [],
    settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));
  assert.equal(data.todayOccurrences[0].title, "Gedeelde taak");
  assert.equal(data.todayOccurrences[0].completed, true);
});
