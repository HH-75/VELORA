import {
  DAILY_HINT_LIMIT,
  DAILY_PUZZLES,
  isDailyPuzzleForDate,
  isLocalDateKey
} from "./domain/dailyPuzzle.js";

export const DAILY_PUZZLE_STORAGE_KEY = "lifytrack.dailyPuzzle.v1";

export const EMPTY_DAILY_PUZZLE_RECORDS = Object.freeze({
  schemaVersion: 1,
  completedDays: Object.freeze([]),
  today: null
});

export function isValidDailyPuzzleRecords(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      value.schemaVersion !== 1 || !Array.isArray(value.completedDays)) {
    return false;
  }

  let previousDate = "";
  for (const day of value.completedDays) {
    if (!day || typeof day !== "object" || Array.isArray(day) ||
        !isLocalDateKey(day.date) ||
        day.date <= previousDate ||
        typeof day.solved !== "boolean" ||
        !DAILY_PUZZLES.some((puzzle) =>
            puzzle.id === day.puzzleId && isDailyPuzzleForDate(day.puzzleId, day.date))) {
      return false;
    }
    previousDate = day.date;
  }

  if (value.today === null) return true;
  const progress = value.today;
  if (!progress || typeof progress !== "object" || Array.isArray(progress) ||
      !isLocalDateKey(progress.date) ||
      !isDailyPuzzleForDate(progress.puzzleId, progress.date) ||
      !["playing", "solved", "revealed"].includes(progress.status) ||
      !Number.isSafeInteger(progress.hintsUsed) ||
      progress.hintsUsed < 0 || progress.hintsUsed > DAILY_HINT_LIMIT ||
      !Number.isSafeInteger(progress.attempts) || progress.attempts < 0) {
    return false;
  }

  const completion = value.completedDays.find((day) => day.date === progress.date);
  if (progress.status === "playing") return completion === undefined;
  return completion !== undefined &&
    completion.puzzleId === progress.puzzleId &&
    completion.solved === (progress.status === "solved");
}

function resolveStorage(storage) {
  try {
    const resolved = storage ?? globalThis.localStorage;
    if (!resolved) throw new Error("Browseropslag is niet beschikbaar.");
    return resolved;
  } catch (error) {
    throw new Error("De puzzelvoortgang kan niet uit browseropslag worden gelezen.", { cause: error });
  }
}

export function createDailyPuzzleStorage(storage) {
  return {
    load() {
      let saved;
      try {
        saved = resolveStorage(storage).getItem(DAILY_PUZZLE_STORAGE_KEY);
      } catch (error) {
        throw new Error("De puzzelvoortgang kan niet uit browseropslag worden gelezen.", { cause: error });
      }
      if (saved === null) {
        return {
          schemaVersion: EMPTY_DAILY_PUZZLE_RECORDS.schemaVersion,
          completedDays: [],
          today: EMPTY_DAILY_PUZZLE_RECORDS.today
        };
      }

      let records;
      try {
        records = JSON.parse(saved);
      } catch (error) {
        throw new Error("De opgeslagen puzzelvoortgang is geen geldige JSON. De bestaande inhoud is behouden.", { cause: error });
      }
      if (!isValidDailyPuzzleRecords(records)) {
        throw new Error("De opgeslagen puzzelvoortgang heeft een ongeldige structuur. De bestaande inhoud is behouden.");
      }
      return records;
    },
    save(records) {
      if (!isValidDailyPuzzleRecords(records)) {
        throw new Error("De puzzelvoortgang is ongeldig en is niet opgeslagen.");
      }
      try {
        resolveStorage(storage).setItem(DAILY_PUZZLE_STORAGE_KEY, JSON.stringify(records));
      } catch (error) {
        throw new Error("De puzzelvoortgang kon niet in browseropslag worden opgeslagen.", { cause: error });
      }
    },
    clear() {
      try {
        resolveStorage(storage).removeItem(DAILY_PUZZLE_STORAGE_KEY);
      } catch (error) {
        throw new Error("De puzzelvoortgang kon niet uit browseropslag worden verwijderd.", { cause: error });
      }
    }
  };
}

export function createDailyPuzzleProgressWriter(storage, initialRecords) {
  let savedRecords = initialRecords;
  let pendingRecords = null;

  function save(records) {
    try {
      storage.save(records);
      savedRecords = records;
      pendingRecords = null;
      return { saved: true, error: null };
    } catch (error) {
      pendingRecords = records;
      return {
        saved: false,
        error: error instanceof Error ? error : new Error("De puzzelvoortgang kon niet worden opgeslagen.")
      };
    }
  }

  return {
    get records() {
      return savedRecords;
    },
    get hasPendingSave() {
      return pendingRecords !== null;
    },
    save,
    retry() {
      return pendingRecords === null
        ? { saved: true, error: null }
        : save(pendingRecords);
    }
  };
}
