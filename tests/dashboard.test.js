import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getDashboardData, getDashboardEventsForDate, searchDashboardItems } from "../js/domain/dashboard.js";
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

test("Dashboard UI provides budget and monthly expense sections", async () => {
  const source = await readFile(new URL("../js/pages/dashboard.js", import.meta.url), "utf8");
  assert.match(source, /Budget deze maand/);
  assert.match(source, /Uitgaven deze maand/);
  assert.match(source, /Geen aankomende taken in de komende dagen\./);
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

test("dashboard derives today's completion totals, monthly budget use, and expense categories", () => {
  const state = {
    tasks: [
      { id: "done", title: "Afgerond", dueDate: "2026-12-20", recurrence: "none" },
      { id: "todo", title: "Nog doen", dueDate: "2026-12-20", recurrence: "none" },
      { id: "later", title: "Later", dueDate: "2026-12-22", recurrence: "none" }
    ],
    taskEvents: [{
      id: "completion",
      taskOccurrenceId: "done::2026-12-20",
      action: "completed",
      timestamp: "2026-12-20T08:00:00.000Z",
      localDate: "2026-12-20"
    }],
    appointments: [],
    transactions: [
      { id: "rent", description: "Huur", type: "expense", amountCents: 70000, date: "2026-12-02", category: "Wonen" },
      { id: "food", description: "Boodschappen", type: "expense", amountCents: 30000, date: "2026-12-03", category: "Eten" },
      { id: "income", description: "Inkomen", type: "income", amountCents: 120000, date: "2026-12-04", category: "Inkomen" },
      { id: "old", description: "Vorige maand", type: "expense", amountCents: 90000, date: "2026-11-30", category: "Wonen" }
    ],
    budgets: [{ id: "budget", month: "2026-12", amountCents: 150000 }],
    goals: [],
    notes: [],
    settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));

  assert.deepEqual(data.taskSummary, { completed: 1, remaining: 1, total: 2, percentage: 50 });
  assert.equal(data.finance.expenseCents, 100000);
  assert.equal(data.finance.budgetCents, 150000);
  assert.deepEqual(data.expenseCategories.map(({ category, amountCents, percentage }) => [
    category,
    amountCents,
    percentage
  ]), [["Wonen", 70000, 70], ["Eten", 30000, 30]]);
});

test("dashboard schedule combines appointments and task occurrences in chronological order", () => {
  const state = {
    tasks: [
      { id: "task-late", title: "Taak later", dueDate: "2026-12-20", time: "15:00", recurrence: "none" },
      { id: "task-early", title: "Taak vroeg", dueDate: "2026-12-20", time: "09:00", recurrence: "none" }
    ],
    taskEvents: [],
    appointments: [
      { id: "appointment", title: "Afspraak", date: "2026-12-20", time: "11:30" }
    ],
    transactions: [], budgets: [], goals: [], notes: [],
    settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));
  assert.deepEqual(data.todayEvents.map(({ kind, title, time }) => [kind, title, time]), [
    ["task", "Taak vroeg", "09:00"],
    ["appointment", "Afspraak", "11:30"],
    ["task", "Taak later", "15:00"]
  ]);
});

test("Dashboard schedule events are derived for the selected date and empty dates", () => {
  const state = {
    tasks: [
      { id: "today", title: "Vandaag", dueDate: "2026-12-20", recurrence: "none" },
      { id: "selected", title: "Geselecteerde taak", dueDate: "2026-12-22", time: "09:00", recurrence: "none" }
    ],
    taskEvents: [],
    appointments: [{ id: "appointment", title: "Geselecteerde afspraak", date: "2026-12-22", time: "10:30" }]
  };

  assert.deepEqual(
    getDashboardEventsForDate(state, "2026-12-22").map(({ kind, title, time }) => [kind, title, time]),
    [
      ["task", "Geselecteerde taak", "09:00"],
      ["appointment", "Geselecteerde afspraak", "10:30"]
    ]
  );
  assert.deepEqual(getDashboardEventsForDate(state, "2026-12-23"), []);
});

test("Dashboard calendar selection refreshes its schedule heading and events", async () => {
  const source = await readFile(new URL("../js/pages/dashboard.js", import.meta.url), "utf8");
  assert.match(source, /renderScheduleCard\(state, calendarState\.selectedDate, data\.today\)/);
  assert.match(source, /scheduleCard\.replaceWith\(nextScheduleCard\)/);
  assert.match(source, /Planning van \$\{formatAccessibleDate\(date\)\}/);
  assert.match(source, /Er staan op deze dag geen taken of afspraken gepland\./);
});

test("dashboard notifications include overdue and incomplete today's tasks only", () => {
  const state = {
    tasks: [
      { id: "overdue", title: "Te laat", dueDate: "2026-12-19", recurrence: "none" },
      { id: "today-open", title: "Vandaag open", dueDate: "2026-12-20", recurrence: "none" },
      { id: "today-done", title: "Vandaag klaar", dueDate: "2026-12-20", recurrence: "none" },
      { id: "later", title: "Later", dueDate: "2026-12-21", recurrence: "none" }
    ],
    taskEvents: [{
      id: "completed-today",
      taskOccurrenceId: "today-done::2026-12-20",
      action: "completed",
      timestamp: "2026-12-20T08:00:00.000Z",
      localDate: "2026-12-20"
    }],
    appointments: [], transactions: [], budgets: [], goals: [], notes: [],
    settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));
  assert.deepEqual(data.notifications.map(({ title, notificationKind }) => [title, notificationKind]), [
    ["Te laat", "overdue"],
    ["Vandaag open", "today"]
  ]);
});

test("dashboard savings summary respects units and does not add incomparable goals", () => {
  const state = {
    tasks: [], taskEvents: [], appointments: [], transactions: [], budgets: [], notes: [],
    goals: [
      { id: "pages", title: "Boeken lezen", currentValue: 20, targetValue: 40, unit: "pagina's" },
      { id: "distance", title: "Wandelen", currentValue: 15, targetValue: 30, unit: "km" }
    ],
    settings: { firstDayOfWeek: 1 }
  };
  const data = getDashboardData(state, new Date(2026, 11, 20, 10));
  assert.equal(data.savingsSummary.goal, null);
  assert.equal(data.savingsSummary.count, 2);
  assert.equal(data.savingsSummary.percentage, 50);
  assert.equal(data.goals[0].progress.percentage, 50);
  assert.equal(data.goals[1].unit, "km");
});

test("dashboard search matches tasks, note bodies, and goals without changing source records", () => {
  const state = {
    tasks: [{ id: "task", title: "Project afronden" }],
    notes: [{ id: "note", title: "Notitie", body: "LifyTrack ontwerp" }],
    goals: [{ id: "goal", title: "Project presenteren" }]
  };
  assert.deepEqual(searchDashboardItems(state, "project").map(({ kind, id }) => [kind, id]), [
    ["task", "task"],
    ["goal", "goal"]
  ]);
  assert.deepEqual(searchDashboardItems(state, "LIFYTRACK").map(({ kind, id }) => [kind, id]), [
    ["note", "note"]
  ]);
  assert.deepEqual(state.tasks, [{ id: "task", title: "Project afronden" }]);
  assert.deepEqual(searchDashboardItems(state, "  "), []);
});
