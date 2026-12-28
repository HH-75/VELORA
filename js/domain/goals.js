import { fromLocalDateKey } from "./dates.js";

export function getGoalProgress(goal) {
  if (goal.targetValue === 0) return { percentage: null, label: "Niet ingesteld" };
  const percentage = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
  return { percentage, label: Math.round(percentage) + "%" };
}

export const GOAL_CATEGORIES = ["personal", "study", "financial", "health"];
export const GOAL_ICONS = ["target", "finance", "health", "study", "travel", "reading"];

function createRecordId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "goal-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

function numberValue(value, label) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`Geef een geldige ${label} op.`);
  return parsed;
}

export function normalizeGoalInput(input) {
  const title = String(input.title ?? "").trim();
  const description = String(input.description ?? "").trim();
  const unit = String(input.unit ?? "").trim();
  const category = input.category ?? "personal";
  const icon = input.icon ?? "target";
  const status = input.status ?? "active";
  const targetDate = String(input.targetDate ?? "").trim() || null;
  if (!title) throw new Error("Geef je doel een titel.");
  if (title.length > 120) throw new Error("De titel mag maximaal 120 tekens bevatten.");
  if (description.length > 300) throw new Error("De omschrijving mag maximaal 300 tekens bevatten.");
  if (unit.length > 30) throw new Error("De eenheid mag maximaal 30 tekens bevatten.");
  if (!GOAL_CATEGORIES.includes(category)) throw new Error("Kies een geldige categorie.");
  if (!GOAL_ICONS.includes(icon)) throw new Error("Kies een geldig pictogram.");
  if (!["active", "paused"].includes(status)) throw new Error("Kies een geldige status.");
  if (targetDate && !fromLocalDateKey(targetDate)) throw new Error("Kies een geldige deadline.");
  return { title, description, category, icon, status,
    currentValue: numberValue(input.currentValue, "huidige waarde"),
    targetValue: numberValue(input.targetValue, "streefwaarde"), unit, targetDate };
}

export function createGoal(goals, input, now = new Date()) {
  return [...goals, { id: createRecordId(now), ...normalizeGoalInput(input), isSample: false }];
}

export function updateGoal(goals, goalId, input) {
  if (!goals.some((goal) => goal.id === goalId)) throw new Error("Dit doel kan niet worden gevonden.");
  return goals.map((goal) => goal.id === goalId ? { ...goal, ...normalizeGoalInput(input) } : goal);
}

export function deleteGoal(goals, goalId) {
  if (!goals.some((goal) => goal.id === goalId)) throw new Error("Dit doel kan niet worden gevonden.");
  return goals.filter((goal) => goal.id !== goalId);
}
