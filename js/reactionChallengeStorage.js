import { REACTION_ATTEMPTS_PER_SESSION } from "./domain/reactionChallenge.js";

export const REACTION_CHALLENGE_STORAGE_KEY = "lifytrack.reactionChallenge.v1";

export const EMPTY_REACTION_RECORDS = Object.freeze({
  schemaVersion: 1,
  sessionsPlayed: 0,
  attemptsPlayed: 0,
  falseStarts: 0,
  successfulReactions: 0,
  totalReactionMs: 0,
  bestReactionMs: null,
  bestSessionAverageMs: null
});

export function isValidReactionRecords(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      value.schemaVersion !== 1 ||
      !Number.isSafeInteger(value.sessionsPlayed) || value.sessionsPlayed < 0 ||
      !Number.isSafeInteger(value.attemptsPlayed) ||
      value.attemptsPlayed !== value.sessionsPlayed * REACTION_ATTEMPTS_PER_SESSION ||
      !Number.isSafeInteger(value.falseStarts) || value.falseStarts < 0 ||
      value.falseStarts > value.attemptsPlayed ||
      !Number.isSafeInteger(value.successfulReactions) ||
      value.successfulReactions < 0 ||
      value.successfulReactions + value.falseStarts !== value.attemptsPlayed ||
      !Number.isSafeInteger(value.totalReactionMs) || value.totalReactionMs < 0 ||
      !(value.bestReactionMs === null ||
        (Number.isSafeInteger(value.bestReactionMs) && value.bestReactionMs >= 0)) ||
      !(value.bestSessionAverageMs === null ||
        (Number.isSafeInteger(value.bestSessionAverageMs) && value.bestSessionAverageMs >= 0))) {
    return false;
  }

  if (value.successfulReactions === 0) {
    return value.totalReactionMs === 0 &&
      value.bestReactionMs === null &&
      value.bestSessionAverageMs === null;
  }
  return value.bestReactionMs !== null &&
    value.bestSessionAverageMs !== null &&
    value.bestReactionMs <= value.totalReactionMs &&
    value.bestSessionAverageMs <= value.totalReactionMs;
}

function resolveStorage(storage) {
  try {
    const resolved = storage ?? globalThis.localStorage;
    if (!resolved) throw new Error("Browseropslag is niet beschikbaar.");
    return resolved;
  } catch (error) {
    throw new Error("De reactieresultaten kunnen niet uit browseropslag worden gelezen.", { cause: error });
  }
}

export function createReactionChallengeStorage(storage) {
  return {
    load() {
      let saved;
      try {
        saved = resolveStorage(storage).getItem(REACTION_CHALLENGE_STORAGE_KEY);
      } catch (error) {
        throw new Error("De reactieresultaten kunnen niet uit browseropslag worden gelezen.", { cause: error });
      }
      if (saved === null) return { ...EMPTY_REACTION_RECORDS };

      let records;
      try {
        records = JSON.parse(saved);
      } catch (error) {
        throw new Error("De opgeslagen reactieresultaten zijn geen geldige JSON. De bestaande inhoud is behouden.", { cause: error });
      }
      if (!isValidReactionRecords(records)) {
        throw new Error("De opgeslagen reactieresultaten hebben een ongeldige structuur. De bestaande inhoud is behouden.");
      }
      return records;
    },
    save(records) {
      if (!isValidReactionRecords(records)) {
        throw new Error("De reactieresultaten zijn ongeldig en zijn niet opgeslagen.");
      }
      try {
        resolveStorage(storage).setItem(REACTION_CHALLENGE_STORAGE_KEY, JSON.stringify(records));
      } catch (error) {
        throw new Error("De reactieresultaten konden niet in browseropslag worden opgeslagen.", { cause: error });
      }
    },
    clear() {
      try {
        resolveStorage(storage).removeItem(REACTION_CHALLENGE_STORAGE_KEY);
      } catch (error) {
        throw new Error("De reactieresultaten konden niet uit browseropslag worden verwijderd.", { cause: error });
      }
    }
  };
}
