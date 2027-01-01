import { isValidMemoryGameRecords } from "./memoryGameStorage.js";
import { isValidReactionRecords } from "./reactionChallengeStorage.js";
import { isValidDailyPuzzleRecords } from "./dailyPuzzleStorage.js";

export const LIFYTRACK_BACKUP_VERSION = 1;

const GAME_RECORD_VALIDATORS = Object.freeze({
  memory: isValidMemoryGameRecords,
  reaction: isValidReactionRecords,
  dailyPuzzle: isValidDailyPuzzleRecords
});

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidGameRecords(value) {
  return isRecord(value) &&
    Object.keys(value).length === Object.keys(GAME_RECORD_VALIDATORS).length &&
    Object.entries(GAME_RECORD_VALIDATORS).every(([key, validate]) => validate(value[key]));
}

export function createLifyTrackBackup(productivity, miniGames) {
  if (!isValidGameRecords(miniGames)) {
    throw new Error("De Mini Games-records zijn ongeldig; de reservekopie is niet gemaakt.");
  }
  return {
    backupVersion: LIFYTRACK_BACKUP_VERSION,
    productivity,
    miniGames: {
      memory: miniGames.memory,
      reaction: miniGames.reaction,
      dailyPuzzle: miniGames.dailyPuzzle
    }
  };
}

export function parseLifyTrackBackup(input, parseProductivityImport) {
  let parsed;
  try {
    parsed = typeof input === "string" ? JSON.parse(input) : input;
  } catch (error) {
    throw new Error("Het gekozen bestand bevat geen geldige JSON.", { cause: error });
  }

  if (!isRecord(parsed) || !Object.hasOwn(parsed, "backupVersion")) {
    return { productivity: parseProductivityImport(input), miniGames: null };
  }
  if (parsed.backupVersion !== LIFYTRACK_BACKUP_VERSION) {
    throw new Error("Deze LifyTrack-reservekopie heeft een niet-ondersteunde versie.");
  }
  if (Object.keys(parsed).length !== 3 ||
      !isRecord(parsed.productivity) || !isValidGameRecords(parsed.miniGames)) {
    throw new Error("De reservekopie bevat ongeldige gegevens; er is niets gewijzigd.");
  }

  return {
    productivity: parseProductivityImport(parsed.productivity),
    miniGames: {
      memory: parsed.miniGames.memory,
      reaction: parsed.miniGames.reaction,
      dailyPuzzle: parsed.miniGames.dailyPuzzle
    }
  };
}

export function applyLifyTrackImport(imported, { saveProductivity, gameStorage }) {
  if (!imported || !isRecord(imported.productivity)) {
    throw new Error("De gekozen LifyTrack-gegevens zijn ongeldig; er is niets gewijzigd.");
  }
  if (imported.miniGames === null) {
    saveProductivity(imported.productivity);
    return imported.productivity;
  }
  if (!isValidGameRecords(imported.miniGames)) {
    throw new Error("De Mini Games-records zijn ongeldig; er is niets gewijzigd.");
  }

  const keys = Object.keys(GAME_RECORD_VALIDATORS);
  const previousRecords = Object.fromEntries(keys.map((key) => [key, gameStorage[key].load()]));
  const writtenKeys = [];
  try {
    for (const key of keys) {
      gameStorage[key].save(imported.miniGames[key]);
      writtenKeys.push(key);
    }
    saveProductivity(imported.productivity);
  } catch (error) {
    const rollbackErrors = [];
    for (const key of writtenKeys.reverse()) {
      try {
        gameStorage[key].save(previousRecords[key]);
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError instanceof Error ? rollbackError.message : String(rollbackError));
      }
    }
    const detail = error instanceof Error ? error.message : String(error);
    if (rollbackErrors.length > 0) {
      throw new Error(
        `De reservekopie kon niet volledig worden opgeslagen. ${detail} Ook het herstellen van Mini Games-records mislukte: ${rollbackErrors.join(" ")}`,
        { cause: error }
      );
    }
    throw new Error(`De reservekopie kon niet worden opgeslagen. ${detail} Bestaande gegevens zijn behouden.`, {
      cause: error
    });
  }
  return imported.productivity;
}
