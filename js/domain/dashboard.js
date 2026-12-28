import { addLocalDays, getWeekRange, toLocalDateKey } from "./dates.js";
import { getCalendarEvents } from "./calendar.js";
import { getTaskOccurrences, getOccurrenceState } from "./tasks.js";
import { getMonthlyFinance } from "./finances.js";
import { getGoalProgress } from "./goals.js";
import { calculateProductivity } from "./statistics.js";

function getExpenseCategories(transactions, month) {
  const totals = new Map();
  for (const transaction of transactions) {
    if (transaction.type !== "expense" || transaction.date.slice(0, 7) !== month) continue;
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amountCents);
  }
  const totalCents = [...totals.values()].reduce((sum, amount) => sum + amount, 0);
  return [...totals]
    .map(([category, amountCents]) => ({
      category,
      amountCents,
      percentage: totalCents === 0 ? 0 : amountCents / totalCents * 100
    }))
    .sort((first, second) => second.amountCents - first.amountCents || first.category.localeCompare(second.category, "nl"));
}

function getSavingsSummary(goals) {
  const goalsWithProgress = goals.map((goal) => ({ ...goal, progress: getGoalProgress(goal) }));
  const measurableGoals = goalsWithProgress.filter((goal) => goal.progress.percentage !== null);
  if (measurableGoals.length === 1) {
    return { goal: measurableGoals[0], percentage: measurableGoals[0].progress.percentage, count: 1 };
  }
  if (measurableGoals.length > 1) {
    return {
      goal: null,
      percentage: measurableGoals.reduce((sum, goal) => sum + goal.progress.percentage, 0) / measurableGoals.length,
      count: measurableGoals.length
    };
  }
  return { goal: null, percentage: null, count: 0 };
}

export function getDashboardData(state, now = new Date()) {
  const today = toLocalDateKey(now);
  const yesterday = addLocalDays(today, -1);
  const nextSix = addLocalDays(today, 6);
  const week = getWeekRange(today);
  const taskEvents = state.taskEvents ?? [];
  const appointments = state.appointments ?? [];
  const transactions = state.transactions ?? [];
  const goals = state.goals ?? [];
  const notes = state.notes ?? [];
  const todayOccurrences = getTaskOccurrences(state.tasks, today, today)
    .map((item) => ({ ...item, completed: getOccurrenceState(item.occurrenceId, taskEvents) }));
  const overdueOccurrences = state.tasks.filter((task) => task.dueDate <= yesterday)
    .flatMap((task) => getTaskOccurrences([task], task.dueDate, yesterday))
    .map((item) => ({ ...item, completed: getOccurrenceState(item.occurrenceId, taskEvents) }))
    .filter((item) => !item.completed);
  const weekOccurrences = getTaskOccurrences(state.tasks, week.start, week.end);
  const productivity = calculateProductivity(weekOccurrences, taskEvents, week.start, week.end);
  const month = today.slice(0, 7);
  const upcomingTasks = getTaskOccurrences(state.tasks, today, nextSix)
    .map((item) => ({ ...item, completed: getOccurrenceState(item.occurrenceId, taskEvents) }))
    .filter((item, index, list) => list.findIndex((other) => other.occurrenceId === item.occurrenceId) === index)
    .sort((first, second) =>
      first.dueDate.localeCompare(second.dueDate) ||
      (first.time ?? "99:99").localeCompare(second.time ?? "99:99") ||
      ({ high: 0, normal: 1, low: 2 }[first.priority] ?? 1) - ({ high: 0, normal: 1, low: 2 }[second.priority] ?? 1)
    );
  const todayEvents = getCalendarEvents(state, today, today).get(today) ?? [];
  const completedTasks = todayOccurrences.filter((item) => item.completed).length;
  const taskCount = todayOccurrences.length;
  const finance = getMonthlyFinance(transactions, state.budgets, month);
  const goalsWithProgress = goals.map((goal) => ({ ...goal, progress: getGoalProgress(goal) }));
  const notifications = [
    ...overdueOccurrences.map((task) => ({ ...task, notificationKind: "overdue" })),
    ...todayOccurrences.filter((task) => !task.completed).map((task) => ({ ...task, notificationKind: "today" }))
  ];

  return {
    today,
    month,
    todayOccurrences,
    todayEvents,
    overdueOccurrences,
    upcomingTasks,
    taskSummary: {
      completed: completedTasks,
      remaining: taskCount - completedTasks,
      total: taskCount,
      percentage: taskCount === 0 ? 0 : completedTasks / taskCount * 100
    },
    finance,
    expenseCategories: getExpenseCategories(transactions, month),
    goals: goalsWithProgress,
    savingsSummary: getSavingsSummary(goals),
    productivity,
    notifications,
    week,
    hasSampleData: [...state.tasks, ...appointments, ...transactions, ...state.budgets, ...goals, ...notes].some((item) => item.isSample)
  };
}

export function searchDashboardItems(state, query) {
  const normalizedQuery = String(query ?? "").trim().toLocaleLowerCase("nl-BE");
  if (!normalizedQuery) return [];

  return [
    ...(state.tasks ?? []).map((item) => ({ kind: "task", id: item.id, title: item.title, text: item.title })),
    ...(state.notes ?? []).map((item) => ({ kind: "note", id: item.id, title: item.title, text: item.title + " " + item.body })),
    ...(state.goals ?? []).map((item) => ({ kind: "goal", id: item.id, title: item.title, text: item.title }))
  ]
    .filter((item) => item.text.toLocaleLowerCase("nl-BE").includes(normalizedQuery))
    .map(({ kind, id, title }) => ({ kind, id, title }));
}
