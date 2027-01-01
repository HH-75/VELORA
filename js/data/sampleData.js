import { addLocalDays, toLocalDateKey } from "../domain/dates.js";

export function createSampleState(now = new Date()) {
  const today = toLocalDateKey(now);
  const yesterday = addLocalDays(today, -1);
  const month = today.slice(0, 7);
  return {
    schemaVersion: 1,
    sampleDataLoaded: true,
    tasks: [
      { id: "sample-task-today", title: "Lesmateriaal doornemen", dueDate: today, time: "09:30", priority: "normal", recurrence: "none", isSample: true },
      { id: "sample-task-later", title: "Wandeling plannen", dueDate: today, time: "16:00", priority: "low", recurrence: "none", isSample: true },
      { id: "sample-task-overdue", title: "Weekplanning afronden", dueDate: yesterday, time: "12:00", priority: "high", recurrence: "none", isSample: true }
    ],
    taskEvents: [],
    notes: [
      { id: "sample-note", title: "Welkom bij LifyTrack", body: "Dit is een voorbeeldnotitie. Je kunt deze aanpassen of verwijderen.", isSample: true }
    ],
    appointments: [
      { id: "sample-appointment", title: "Studieblok", date: today, time: "13:00", isSample: true }
    ],
    transactions: [
      { id: "sample-income", description: "Maandelijkse inkomsten", type: "income", amountCents: 85000, date: today, category: "Inkomsten", isSample: true },
      { id: "sample-expense", description: "Dagelijkse uitgaven", type: "expense", amountCents: 2450, date: today, category: "Dagelijks", isSample: true }
    ],
    budgets: [{ id: "sample-budget", month, amountCents: 120000, isSample: true }],
    goals: [{ id: "sample-goal", title: "Spaardoel", currentValue: 240, targetValue: 600, isSample: true }],
    settings: { firstDayOfWeek: 1, dateFormat: "DD/MM/YYYY", timeFormat: "24h" }
  };
}
