import { createSampleState } from "./data/sampleData.js";
import { fromLocalDateKey } from "./domain/dates.js";

export const STORAGE_KEY = "velora.applicationData.v1";

export function createEmptyState() {
  return {
    schemaVersion: 1,
    sampleDataLoaded: false,
    tasks: [], taskEvents: [], appointments: [], transactions: [], budgets: [], goals: [], notes: [],
    settings: { firstDayOfWeek: 1, dateFormat: "DD/MM/YYYY", timeFormat: "24h" }
  };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isOptionalSampleFlag(value) {
  return value === undefined || typeof value === "boolean";
}

function isOptionalDate(value) {
  return value === undefined || value === null || (typeof value === "string" && Boolean(fromLocalDateKey(value)));
}

function isValidTask(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.title) &&
    isOptionalDate(value.dueDate) &&
    (value.time === undefined || value.time === null || (typeof value.time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.time))) &&
    (value.recurrence === undefined || ["none", "daily", "weekly", "monthly"].includes(value.recurrence)) &&
    (value.occurrenceId === undefined || isNonEmptyString(value.occurrenceId)) && isOptionalSampleFlag(value.isSample);
}

function isValidTaskEvent(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.taskOccurrenceId) &&
    ["completed", "reopened"].includes(value.action) && typeof value.timestamp === "string" &&
    Number.isFinite(Date.parse(value.timestamp)) && typeof value.localDate === "string" && Boolean(fromLocalDateKey(value.localDate));
}

function isValidAppointment(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.title) &&
    typeof value.date === "string" && Boolean(fromLocalDateKey(value.date)) &&
    typeof value.time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.time) && isOptionalSampleFlag(value.isSample);
}

function isValidTransaction(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.description) &&
    (value.type === "income" || value.type === "expense") && Number.isSafeInteger(value.amountCents) && value.amountCents > 0 &&
    typeof value.category === "string" && value.category.trim().length > 0 &&
    typeof value.date === "string" && Boolean(fromLocalDateKey(value.date)) && isOptionalSampleFlag(value.isSample);
}

function isValidBudget(value) {
  return isRecord(value) && isNonEmptyString(value.id) && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.month) &&
    Number.isSafeInteger(value.amountCents) && value.amountCents > 0 && isOptionalSampleFlag(value.isSample);
}

function isValidGoal(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.title) &&
    Number.isFinite(value.currentValue) && value.currentValue >= 0 &&
    Number.isFinite(value.targetValue) && value.targetValue >= 0 && isOptionalSampleFlag(value.isSample);
}

function isValidNote(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.title) &&
    typeof value.body === "string" && value.body.trim().length > 0 && isOptionalSampleFlag(value.isSample);
}

function isValidSettings(value) {
  return isRecord(value) && Number.isInteger(value.firstDayOfWeek) && value.firstDayOfWeek >= 0 && value.firstDayOfWeek <= 6 &&
    (value.dateFormat === undefined || ["DD/MM/YYYY", "YYYY-MM-DD"].includes(value.dateFormat)) &&
    (value.timeFormat === undefined || ["24h", "12h"].includes(value.timeFormat));
}

function isValidState(value) {
  return isRecord(value) && value.schemaVersion === 1 && typeof value.sampleDataLoaded === "boolean" &&
    Array.isArray(value.tasks) && value.tasks.every(isValidTask) &&
    Array.isArray(value.taskEvents) && value.taskEvents.every(isValidTaskEvent) &&
    Array.isArray(value.appointments) && value.appointments.every(isValidAppointment) &&
    Array.isArray(value.transactions) && value.transactions.every(isValidTransaction) &&
    Array.isArray(value.budgets) && value.budgets.every(isValidBudget) &&
    Array.isArray(value.goals) && value.goals.every(isValidGoal) &&
    (value.notes === undefined || (Array.isArray(value.notes) && value.notes.every(isValidNote))) &&
    isValidSettings(value.settings);
}

export function createStorage(storage = globalThis.localStorage) {
  return {
    load(now = new Date()) {
      try {
        const saved = storage.getItem(STORAGE_KEY);
        if (saved === null) {
          const initial = createSampleState(now);
          storage.setItem(STORAGE_KEY, JSON.stringify(initial));
          return initial;
        }
        const parsed = JSON.parse(saved);
        if (!isValidState(parsed)) throw new Error("De opgeslagen Velora-gegevens hebben een ongeldig formaat.");
        return { ...parsed, notes: parsed.notes ?? [] };
      } catch (error) {
        throw new Error("Velora kan de lokale gegevens niet veilig laden of opslaan. Je gegevens zijn niet overschreven.", { cause: error });
      }
    },
    save(state) {
      try {
        if (!isValidState(state)) throw new Error("Ongeldige gegevensstructuur.");
        storage.setItem(STORAGE_KEY, JSON.stringify({ ...state, notes: state.notes ?? [] }));
      } catch (error) {
        throw new Error("Wijzigingen konden niet lokaal worden opgeslagen.", { cause: error });
      }
    }
  };
}
