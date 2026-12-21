import { addLocalDays, getWeekRange, toLocalDateKey } from "./dates.js";
import { getTaskOccurrences, getOccurrenceState } from "./tasks.js";
import { getMonthlyFinance } from "./finances.js";
import { getGoalProgress } from "./goals.js";
import { calculateProductivity } from "./statistics.js";

export function getDashboardData(state, now = new Date()) {
  const today = toLocalDateKey(now);
  const yesterday = addLocalDays(today, -1);
  const nextSix = addLocalDays(today, 6);
  const week = getWeekRange(today, state.settings.firstDayOfWeek);
  const todayOccurrences = getTaskOccurrences(state.tasks, today, today).map((item) => ({ ...item, completed: getOccurrenceState(item.occurrenceId, state.taskEvents) }));
  const overdueOccurrences = state.tasks.filter((task) => task.dueDate <= yesterday)
    .flatMap((task) => getTaskOccurrences([task], task.dueDate, yesterday))
    .map((item) => ({ ...item, completed: getOccurrenceState(item.occurrenceId, state.taskEvents) }))
    .filter((item) => !item.completed);
  const weekOccurrences = getTaskOccurrences(state.tasks, week.start, week.end);
  const productivity = calculateProductivity(weekOccurrences, state.taskEvents, week.start, week.end);
  const month = today.slice(0, 7);
  const upcomingTasks = getTaskOccurrences(state.tasks, today, nextSix)
    .map((item) => ({ ...item, completed: getOccurrenceState(item.occurrenceId, state.taskEvents) }));
  const timeline = [
    ...todayOccurrences.filter((item) => item.time).map((item) => ({ id: item.occurrenceId, title: item.title, time: item.time, kind: "task" }))
  ].sort((a, b) => a.time.localeCompare(b.time));
  return {
    today, todayOccurrences, overdueOccurrences, timeline, upcomingTasks,
    finance: getMonthlyFinance(state.transactions, state.budgets, month),
    goals: state.goals.map((goal) => ({ ...goal, progress: getGoalProgress(goal) })),
    productivity, week, hasSampleData: [...state.tasks, ...state.appointments, ...state.transactions, ...state.budgets, ...state.goals, ...(state.notes ?? [])].some((item) => item.isSample)
  };
}
