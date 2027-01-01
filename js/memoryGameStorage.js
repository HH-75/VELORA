export const MEMORY_GAME_STORAGE_KEY = "lifytrack.memoryGame.v1";

const EMPTY_RECORDS = Object.freeze({
  schemaVersion: 1,
  gamesPlayed: 0,
  bestTimeSeconds: null,
  bestAttempts: null,
  totalTimeSeconds: 0
});

export function isValidMemoryGameRecords(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.schemaVersion !== 1 ||
      !Number.isSafeInteger(value.gamesPlayed) || value.gamesPlayed < 0 ||
      !Number.isSafeInteger(value.totalTimeSeconds) || value.totalTimeSeconds < 0 ||
      !(value.bestTimeSeconds === null || (Number.isSafeInteger(value.bestTimeSeconds) && value.bestTimeSeconds >= 0)) ||
      !(value.bestAttempts === null || (Number.isSafeInteger(value.bestAttempts) && value.bestAttempts >= 6))) {
    return false;
  }

  if (value.gamesPlayed === 0) {
    return value.bestTimeSeconds === null && value.bestAttempts === null && value.totalTimeSeconds === 0;
  }
  return value.bestTimeSeconds !== null && value.bestAttempts !== null;
}

function resolveStorage(storage) {
  try {
    const resolved = storage ?? globalThis.localStorage;
    if (!resolved) throw new Error("Browseropslag is niet beschikbaar.");
    return resolved;
  } catch (error) {
    throw new Error("De spelrecords kunnen niet uit browseropslag worden gelezen.", { cause: error });
  }
}

export function createMemoryGameStorage(storage) {
  return {
    load() {
      const localStorage = resolveStorage(storage);
      let saved;
      try {
        saved = localStorage.getItem(MEMORY_GAME_STORAGE_KEY);
      } catch (error) {
        throw new Error("De spelrecords kunnen niet uit browseropslag worden gelezen.", { cause: error });
      }
      if (saved === null) return { ...EMPTY_RECORDS };

      let records;
      try {
        records = JSON.parse(saved);
      } catch (error) {
        throw new Error("De opgeslagen spelrecords zijn geen geldige JSON. De bestaande inhoud is behouden.", { cause: error });
      }
      if (!isValidMemoryGameRecords(records)) {
        throw new Error("De opgeslagen spelrecords hebben een ongeldige structuur. De bestaande inhoud is behouden.");
      }
      return records;
    },
    clear() {
      const localStorage = resolveStorage(storage);
      try {
        localStorage.removeItem(MEMORY_GAME_STORAGE_KEY);
      } catch (error) {
        throw new Error("De spelrecords konden niet uit browseropslag worden verwijderd.", { cause: error });
      }
    },
    save(records) {
      if (!isValidMemoryGameRecords(records)) {
        throw new Error("De spelrecords zijn ongeldig en zijn niet opgeslagen.");
      }
      const localStorage = resolveStorage(storage);
      try {
        localStorage.setItem(MEMORY_GAME_STORAGE_KEY, JSON.stringify(records));
      } catch (error) {
        throw new Error("De spelrecords konden niet in browseropslag worden opgeslagen.", { cause: error });
      }
    }
  };
}
