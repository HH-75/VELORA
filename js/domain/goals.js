import { fromLocalDateKey, toLocalDateKey } from "./dates.js";
import { parseEuroAmount } from "./finances.js";

export function getGoalProgress(goal) {
  if (goal.targetValue === 0) return { percentage: null, label: "Niet ingesteld" };
  const percentage = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
  return { percentage, label: Math.round(percentage) + "%" };
}

export const GOAL_CATEGORIES = ["personal", "study", "financial", "health"];
export const GOAL_ICONS = ["target", "finance", "health", "study", "travel", "reading"];
const EURO_UNITS = new Set(["€", "eur", "euro", "euros", "euro's"]);

function createRecordId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "goal-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

function createSavingsTransactionId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "goal-transaction-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

function numberValue(value, label) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`Geef een geldige ${label} op.`);
  return parsed;
}

export function isEuroSavingsGoal(goal) {
  const unit = String(goal?.unit ?? "").trim().toLocaleLowerCase("nl-BE");
  return EURO_UNITS.has(unit) || (!unit && goal?.category === "financial");
}

export function normalizeGoalSavingsTransactionInput(input) {
  const amountCents = typeof input?.amountCents === "number"
    ? input.amountCents
    : parseEuroAmount(input?.amount);
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new Error("Het bedrag moet een positief bedrag in eurocenten zijn.");
  }
  const description = String(input?.description ?? "").trim();
  if (description.length > 200) throw new Error("De omschrijving mag maximaal 200 tekens bevatten.");
  return { amountCents, ...(description ? { description } : {}) };
}

export function getGoalSavingsBalanceCents(goal) {
  if (!isEuroSavingsGoal(goal)) throw new Error("Geldtransacties zijn alleen beschikbaar voor spaardoelen in euro.");
  const balanceCents = Math.round(goal.currentValue * 100);
  if (!Number.isSafeInteger(balanceCents) || balanceCents < 0) {
    throw new Error("Het huidige spaarsaldo kan niet als eurocenten worden verwerkt.");
  }
  return balanceCents;
}

function recordGoalSavingsTransaction(goals, goalId, type, input, now) {
  const goal = goals.find((item) => item.id === goalId);
  if (!goal) throw new Error("Dit doel kan niet worden gevonden.");
  if (!["deposit", "withdrawal"].includes(type)) throw new Error("Kies een geldige transactiesoort.");
  const { amountCents, description } = normalizeGoalSavingsTransactionInput(input);
  const currentCents = getGoalSavingsBalanceCents(goal);
  if (type === "withdrawal" && amountCents > currentCents) {
    throw new Error("Je kunt niet meer opnemen dan het huidige spaarsaldo.");
  }
  const nextCents = type === "deposit" ? currentCents + amountCents : currentCents - amountCents;
  if (!Number.isSafeInteger(nextCents)) throw new Error("Het nieuwe spaarsaldo is te groot.");
  const currentValue = nextCents / 100;
  const returnsToActive = type === "withdrawal" &&
    getGoalProgress(goal).percentage === 100 &&
    currentValue < goal.targetValue;
  const savingsTransaction = {
    id: createSavingsTransactionId(now),
    type,
    amountCents,
    date: toLocalDateKey(now),
    ...(description ? { description } : {})
  };
  return goals.map((item) => item.id === goalId
    ? {
      ...item,
      currentValue,
      ...(returnsToActive ? { status: "active" } : {}),
      savingsTransactions: [...(item.savingsTransactions ?? []), savingsTransaction]
    }
    : item);
}

export function addGoalSavings(goals, goalId, input, now = new Date()) {
  return recordGoalSavingsTransaction(goals, goalId, "deposit", input, now);
}

export function withdrawGoalSavings(goals, goalId, input, now = new Date()) {
  return recordGoalSavingsTransaction(goals, goalId, "withdrawal", input, now);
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
