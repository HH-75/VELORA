import { createSampleState } from "./data/sampleData.js";
import { fromLocalDateKey } from "./domain/dates.js";
import { DEFAULT_SETTINGS } from "./domain/settings.js";

export const LEGACY_STORAGE_KEY = "velora.applicationData.v1";
export const STORAGE_KEY = "velora.applicationData.v2";

export function createEmptyState(sampleDataLoaded = false) {
  return {
    schemaVersion: 2,
    sampleDataLoaded,
    tasks: [], taskEvents: [], appointments: [], transactions: [], budgets: [], goals: [], notes: [], noteFolders: [],
    settings: { ...DEFAULT_SETTINGS }
  };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function hasUniqueIds(records) {
  return new Set(records.map((record) => record.id)).size === records.length;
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
    (value.priority === undefined || value.priority === null || ["low", "normal", "high"].includes(value.priority)) &&
    (value.recurrence === undefined || ["none", "daily", "weekly", "monthly"].includes(value.recurrence)) &&
    (value.groupId === undefined || value.groupId === null || isNonEmptyString(value.groupId)) &&
    (value.occurrenceId === undefined || isNonEmptyString(value.occurrenceId)) && isOptionalSampleFlag(value.isSample);
}

function isValidTaskGroup(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.name) && value.name.trim().length <= 40;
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

function getLegacyTransactionDescription(value) {
  if (isNonEmptyString(value.description)) return value.description;
  for (const field of ["name", "title", "label", "memo"]) {
    if (isNonEmptyString(value[field])) return value[field].trim();
  }
  return "Onbekende transactie";
}

function normalizeLegacyTransaction(value) {
  return isNonEmptyString(value.description)
    ? value
    : { ...value, description: getLegacyTransactionDescription(value) };
}

function isValidLegacyTransaction(value) {
  return isRecord(value) && isValidTransaction(normalizeLegacyTransaction(value));
}

function isValidBudget(value) {
  return isRecord(value) && isNonEmptyString(value.id) && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.month) &&
    Number.isSafeInteger(value.amountCents) && value.amountCents > 0 &&
    (value.category === undefined || value.category === null || isNonEmptyString(value.category)) &&
    isOptionalSampleFlag(value.isSample);
}

function isValidGoal(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.title) &&
    Number.isFinite(value.currentValue) && value.currentValue >= 0 &&
    Number.isFinite(value.targetValue) && value.targetValue >= 0 &&
    (value.unit === undefined || value.unit === null || typeof value.unit === "string") &&
    (value.description === undefined || value.description === null || typeof value.description === "string") &&
    (value.category === undefined || ["personal", "study", "financial", "health"].includes(value.category)) &&
    (value.status === undefined || ["active", "paused"].includes(value.status)) &&
    (value.icon === undefined || ["target", "finance", "health", "study", "travel", "reading"].includes(value.icon)) &&
    (value.savingsTransactions === undefined ||
      (Array.isArray(value.savingsTransactions) &&
        value.savingsTransactions.every(isValidGoalSavingsTransaction) &&
        new Set(value.savingsTransactions.map((transaction) => transaction.id)).size === value.savingsTransactions.length)) &&
    isOptionalDate(value.targetDate) && isOptionalSampleFlag(value.isSample);
}

function isValidGoalSavingsTransaction(value) {
  return isRecord(value) && isNonEmptyString(value.id) &&
    ["deposit", "withdrawal"].includes(value.type) &&
    Number.isSafeInteger(value.amountCents) && value.amountCents > 0 &&
    typeof value.date === "string" && Boolean(fromLocalDateKey(value.date)) &&
    (value.description === undefined || (typeof value.description === "string" && value.description.length <= 200));
}

function isValidNote(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.title) &&
    typeof value.body === "string" && value.body.trim().length > 0 &&
    (value.folderId === undefined || value.folderId === null || isNonEmptyString(value.folderId)) &&
    (value.isPinned === undefined || typeof value.isPinned === "boolean") &&
    isOptionalSampleFlag(value.isSample);
}

function isValidNoteFolder(value) {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.name) && value.name.trim().length <= 40;
}

function isValidSettings(value, version = 2) {
  return isRecord(value) && Number.isInteger(value.firstDayOfWeek) &&
    (version === 1 ? value.firstDayOfWeek >= 0 && value.firstDayOfWeek <= 6 : [0, 1].includes(value.firstDayOfWeek)) &&
    (value.dateFormat === undefined || ["DD/MM/YYYY", "YYYY-MM-DD"].includes(value.dateFormat)) &&
    (value.timeFormat === undefined || ["24h", "12h"].includes(value.timeFormat)) &&
    (version === 1 || ["comfortable", "compact"].includes(value.density));
}

function isValidState(value, version = 2) {
  if (!isRecord(value)) return false;
  const notesAreValid = version === 1
    ? value.notes === undefined || (Array.isArray(value.notes) && value.notes.every(isValidNote) && hasUniqueIds(value.notes))
    : Array.isArray(value.notes) && value.notes.every(isValidNote) && hasUniqueIds(value.notes);
  const foldersAreValid = value.noteFolders === undefined
    ? !Array.isArray(value.notes) || value.notes.every((note) => isRecord(note) && !note.folderId)
    : Array.isArray(value.noteFolders) &&
      value.noteFolders.every(isValidNoteFolder) &&
      hasUniqueIds(value.noteFolders) &&
      new Set(value.noteFolders.map((folder) => folder.name.trim().toLocaleLowerCase("nl"))).size === value.noteFolders.length &&
      (!Array.isArray(value.notes) || value.notes.every((note) => isRecord(note) &&
        (!note.folderId || value.noteFolders.some((folder) => folder.id === note.folderId))));
  const groupsAreValid = Array.isArray(value.tasks) && (value.taskGroups === undefined
    ? value.tasks.every((task) => isRecord(task) && !task.groupId)
    : Array.isArray(value.taskGroups) &&
      value.taskGroups.every(isValidTaskGroup) &&
      hasUniqueIds(value.taskGroups) &&
      new Set(value.taskGroups.map((group) => group.name.trim().toLocaleLowerCase("nl"))).size === value.taskGroups.length &&
      value.tasks.every((task) => isRecord(task) && (!task.groupId || value.taskGroups.some((group) => group.id === task.groupId))));
  const transactionsAreValid = Array.isArray(value.transactions) && value.transactions.every(
    version === 1 ? isValidLegacyTransaction : isValidTransaction
  ) && hasUniqueIds(value.transactions);
  return value.schemaVersion === version && typeof value.sampleDataLoaded === "boolean" &&
    Array.isArray(value.tasks) && value.tasks.every(isValidTask) && hasUniqueIds(value.tasks) &&
    groupsAreValid &&
    Array.isArray(value.taskEvents) && value.taskEvents.every(isValidTaskEvent) && hasUniqueIds(value.taskEvents) &&
    Array.isArray(value.appointments) && value.appointments.every(isValidAppointment) && hasUniqueIds(value.appointments) &&
    transactionsAreValid &&
    Array.isArray(value.budgets) && value.budgets.every(isValidBudget) && hasUniqueIds(value.budgets) &&
    Array.isArray(value.goals) && value.goals.every(isValidGoal) && hasUniqueIds(value.goals) &&
    notesAreValid && foldersAreValid &&
    isValidSettings(value.settings, version);
}

function migrateV1State(value) {
  const settings = {
    ...DEFAULT_SETTINGS,
    ...value.settings,
    firstDayOfWeek: value.settings.firstDayOfWeek === 0 ? 0 : 1,
    density: ["comfortable", "compact"].includes(value.settings.density)
      ? value.settings.density
      : DEFAULT_SETTINGS.density
  };
  return {
    ...value,
    schemaVersion: 2,
    transactions: value.transactions.map(normalizeLegacyTransaction),
    notes: value.notes ?? [],
    noteFolders: value.noteFolders ?? [],
    settings
  };
}

function removeRetiredSampleAppointment(state) {
  const appointments = state.appointments.filter((appointment) =>
    appointment.id !== "sample-appointment" || appointment.isSample !== true
  );
  return appointments.length === state.appointments.length ? state : { ...state, appointments };
}

function storageFailure(error, action) {
  const cause = error instanceof Error ? error : new Error(String(error));
  if (cause.name === "SecurityError") {
    let fileProtocol = false;
    try {
      fileProtocol = globalThis.location?.protocol === "file:";
    } catch {
      fileProtocol = false;
    }
    const guidance = fileProtocol
      ? "LifyTrack is geopend via file://. Start de app via een lokale HTTP-server, bijvoorbeeld http://localhost."
      : "Controleer of browseropslag voor deze pagina is toegestaan en open LifyTrack zo nodig via een lokale HTTP-server.";
    return new Error(`Browseropslag is geblokkeerd. ${guidance} Je bestaande gegevens zijn niet overschreven.`, { cause });
  }
  if (cause.name === "QuotaExceededError") {
    return new Error(`Browseropslag is vol; LifyTrack kon de gegevens niet ${action}. Maak ruimte vrij in de browseropslag en probeer opnieuw. Je bestaande gegevens zijn niet overschreven.`, { cause });
  }
  const detail = cause.message ? ` De browser gaf: ${cause.message}` : "";
  return new Error(`LifyTrack kon de lokale gegevens niet ${action}.${detail} Je bestaande gegevens zijn niet overschreven.`, { cause });
}

function resolveStorage(storage) {
  try {
    const resolved = storage ?? globalThis.localStorage;
    if (!resolved) throw new Error("Browseropslag is niet beschikbaar.");
    return resolved;
  } catch (error) {
    throw storageFailure(error, "openen");
  }
}

function readStorageValue(storage, key) {
  try {
    return storage.getItem(key);
  } catch (error) {
    throw storageFailure(error, "lezen");
  }
}

function writeStorageValue(storage, key, value, action) {
  try {
    storage.setItem(key, value);
  } catch (error) {
    throw storageFailure(error, action);
  }
}

function parseStoredJson(value) {
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error("De opgeslagen LifyTrack-gegevens bevatten ongeldige JSON. De bestaande inhoud is behouden; herstel deze via Instellingen als je een reservekopie hebt.", { cause: error });
  }
}

function parseImportedState(input) {
  let parsed;
  try {
    parsed = typeof input === "string" ? JSON.parse(input) : input;
  } catch (error) {
    throw new Error("Het gekozen bestand bevat geen geldige JSON.", { cause: error });
  }

  if (isValidState(parsed, 2)) return removeRetiredSampleAppointment(parsed);
  if (isValidState(parsed, 1)) {
    const migrated = removeRetiredSampleAppointment(migrateV1State(parsed));
    if (isValidState(migrated, 2)) return migrated;
  }
  throw new Error("Het gekozen bestand bevat geen geldige LifyTrack-gegevens.");
}

export function createStorage(storage) {
  return {
    load(now = new Date()) {
      const localStorage = resolveStorage(storage);
      const saved = readStorageValue(localStorage, STORAGE_KEY);
      if (saved !== null) {
        const parsed = parseStoredJson(saved);
        if (!isValidState(parsed, 2)) {
          throw new Error("De opgeslagen LifyTrack-gegevens hebben een ongeldige of niet-ondersteunde structuur. Er is niets overschreven; herstel een geldige reservekopie via Instellingen.");
        }
        const cleaned = removeRetiredSampleAppointment(parsed);
        if (cleaned !== parsed) {
          writeStorageValue(localStorage, STORAGE_KEY, JSON.stringify(cleaned), "opschonen");
        }
        return cleaned;
      }

      const legacySaved = readStorageValue(localStorage, LEGACY_STORAGE_KEY);
      const source = legacySaved === null ? createSampleState(now) : parseStoredJson(legacySaved);
      if (legacySaved !== null && !isValidState(source, 1)) {
        throw new Error("De bestaande LifyTrack-gegevens zijn ongeldig en konden niet worden gemigreerd. De oude lokale kopie is behouden.");
      }

      const migrated = removeRetiredSampleAppointment(migrateV1State(source));
      if (!isValidState(migrated, 2)) {
        throw new Error("De gemigreerde LifyTrack-gegevens zijn ongeldig. De oude lokale kopie is behouden.");
      }
      writeStorageValue(
        localStorage,
        STORAGE_KEY,
        JSON.stringify(migrated),
        legacySaved === null ? "initialiseren" : "migreren"
      );
      return migrated;
    },
    save(state) {
      if (!isValidState(state, 2)) {
        throw new Error("Wijzigingen zijn niet opgeslagen omdat de gegevens een ongeldige structuur hebben.");
      }
      writeStorageValue(resolveStorage(storage), STORAGE_KEY, JSON.stringify(state), "opslaan");
    },
    parseImport(input) {
      return parseImportedState(input);
    },
    clear() {
      const emptyState = createEmptyState(true);
      this.save(emptyState);
      let cleanupError = null;
      try {
        resolveStorage(storage).removeItem(LEGACY_STORAGE_KEY);
      } catch (error) {
        cleanupError = new Error(
          `De nieuwe lege gegevens zijn opgeslagen, maar de oude lokale kopie kon niet worden verwijderd. ${error.message}`,
          { cause: error }
        );
      }
      return { state: emptyState, cleanupError };
    }
  };
}
