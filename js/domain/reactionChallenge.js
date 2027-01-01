export const REACTION_ATTEMPTS_PER_SESSION = 5;
export const REACTION_DELAY_MIN_MS = 1500;
export const REACTION_DELAY_MAX_MS = 5000;

export function getReactionDelayMs(random = Math.random) {
  const sample = random();
  if (!Number.isFinite(sample)) throw new Error("De wachttijd kon niet worden bepaald.");
  const boundedSample = Math.min(1 - Number.EPSILON, Math.max(0, sample));
  return REACTION_DELAY_MIN_MS +
    Math.floor(boundedSample * (REACTION_DELAY_MAX_MS - REACTION_DELAY_MIN_MS + 1));
}

export function createReactionSession() {
  return {
    status: "ready",
    attempts: 0,
    reactionTimes: [],
    falseStarts: 0,
    delayMs: null,
    signalAt: null
  };
}

export function startReactionAttempt(session, delayMs) {
  if (!["ready", "feedback"].includes(session.status) ||
      session.attempts >= REACTION_ATTEMPTS_PER_SESSION) {
    return session;
  }
  if (!Number.isSafeInteger(delayMs) ||
      delayMs < REACTION_DELAY_MIN_MS ||
      delayMs > REACTION_DELAY_MAX_MS) {
    throw new Error("De wachttijd voor deze poging is ongeldig.");
  }
  return {
    ...session,
    status: "waiting",
    attempts: session.attempts + 1,
    delayMs,
    signalAt: null
  };
}

export function showReactionSignal(session, timestamp) {
  if (session.status !== "waiting") return session;
  if (!Number.isFinite(timestamp) || timestamp < 0) {
    throw new Error("Het reactiemoment is ongeldig.");
  }
  return { ...session, status: "signal", signalAt: timestamp };
}

export function submitReactionClick(session, timestamp) {
  if (!["waiting", "signal"].includes(session.status)) return session;
  if (!Number.isFinite(timestamp) || timestamp < 0) {
    throw new Error("Het reactiemoment is ongeldig.");
  }

  const falseStart = session.status === "waiting";
  const reactionTimes = falseStart
    ? session.reactionTimes
    : [...session.reactionTimes, Math.max(0, Math.round(timestamp - session.signalAt))];
  const attemptsComplete = session.attempts === REACTION_ATTEMPTS_PER_SESSION;
  return {
    ...session,
    status: attemptsComplete ? "complete" : "feedback",
    reactionTimes,
    falseStarts: session.falseStarts + (falseStart ? 1 : 0),
    delayMs: null,
    signalAt: null
  };
}

export function getReactionSessionResults(session) {
  if (session.status !== "complete") return null;
  const totalReactionMs = session.reactionTimes.reduce((total, time) => total + time, 0);
  return {
    attempts: session.attempts,
    successfulAttempts: session.reactionTimes.length,
    falseStarts: session.falseStarts,
    bestReactionMs: session.reactionTimes.length > 0
      ? Math.min(...session.reactionTimes)
      : null,
    averageReactionMs: session.reactionTimes.length > 0
      ? Math.round(totalReactionMs / session.reactionTimes.length)
      : null,
    totalReactionMs
  };
}

export function recordReactionSession(records, session) {
  const results = getReactionSessionResults(session);
  if (!results ||
      results.attempts !== REACTION_ATTEMPTS_PER_SESSION ||
      results.successfulAttempts + results.falseStarts !== results.attempts ||
      !Number.isSafeInteger(results.totalReactionMs)) {
    throw new Error("Een volledige reactiesessie is nodig om de resultaten op te slaan.");
  }

  const nextRecords = {
    ...records,
    schemaVersion: 1,
    sessionsPlayed: records.sessionsPlayed + 1,
    attemptsPlayed: records.attemptsPlayed + results.attempts,
    falseStarts: records.falseStarts + results.falseStarts,
    successfulReactions: records.successfulReactions + results.successfulAttempts,
    totalReactionMs: records.totalReactionMs + results.totalReactionMs,
    bestReactionMs: results.bestReactionMs === null
      ? records.bestReactionMs
      : records.bestReactionMs === null
        ? results.bestReactionMs
        : Math.min(records.bestReactionMs, results.bestReactionMs),
    bestSessionAverageMs: results.averageReactionMs === null
      ? records.bestSessionAverageMs
      : records.bestSessionAverageMs === null
        ? results.averageReactionMs
        : Math.min(records.bestSessionAverageMs, results.averageReactionMs)
  };
  if (!Object.values(nextRecords).every((value) => value === null || Number.isSafeInteger(value))) {
    throw new Error("De reactiesessiestatistieken kunnen niet veilig worden bijgewerkt.");
  }
  return nextRecords;
}
