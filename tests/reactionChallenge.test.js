import test from "node:test";
import assert from "node:assert/strict";
import {
  createReactionSession,
  getReactionDelayMs,
  getReactionSessionResults,
  REACTION_ATTEMPTS_PER_SESSION,
  REACTION_DELAY_MAX_MS,
  REACTION_DELAY_MIN_MS,
  recordReactionSession,
  showReactionSignal,
  startReactionAttempt,
  submitReactionClick
} from "../js/domain/reactionChallenge.js";
import {
  createReactionChallengeStorage,
  EMPTY_REACTION_RECORDS,
  isValidReactionRecords,
  REACTION_CHALLENGE_STORAGE_KEY
} from "../js/reactionChallengeStorage.js";
import { MEMORY_GAME_STORAGE_KEY } from "../js/memoryGameStorage.js";

function playCompletedSession(reactionTimes = [240, 260, 220, 300, 280]) {
  let session = createReactionSession();
  let now = 1000;
  reactionTimes.forEach((reactionTime) => {
    session = startReactionAttempt(session, REACTION_DELAY_MIN_MS);
    session = showReactionSignal(session, now);
    session = submitReactionClick(session, now + reactionTime);
    now += 1000;
  });
  return session;
}

test("reaction delay is randomized within the safe waiting range", () => {
  assert.equal(getReactionDelayMs(() => 0), REACTION_DELAY_MIN_MS);
  assert.equal(getReactionDelayMs(() => 1), REACTION_DELAY_MAX_MS);
  assert.equal(getReactionDelayMs(() => 0.5), 3250);
  assert.throws(() => getReactionDelayMs(() => Number.NaN), /wachttijd/);
});

test("reaction rounds require a signal and early clicks consume an attempt", () => {
  let session = startReactionAttempt(createReactionSession(), 1800);
  assert.equal(session.status, "waiting");
  const falseStart = submitReactionClick(session, 1200);
  assert.equal(falseStart.falseStarts, 1);
  assert.equal(falseStart.attempts, 1);
  assert.equal(falseStart.status, "feedback");
  assert.equal(submitReactionClick(falseStart, 1300), falseStart);
  assert.equal(showReactionSignal(falseStart, 1800), falseStart);

  session = startReactionAttempt(falseStart, 2000);
  session = showReactionSignal(session, 5000);
  const result = submitReactionClick(session, 5247);
  assert.deepEqual(result.reactionTimes, [247]);
  assert.equal(result.attempts, 2);
  assert.equal(result.falseStarts, 1);
  assert.equal(submitReactionClick(result, 5300), result);
});

test("a complete session reports best and average reaction times", () => {
  const session = playCompletedSession();
  assert.equal(session.status, "complete");
  assert.equal(session.attempts, REACTION_ATTEMPTS_PER_SESSION);
  assert.deepEqual(getReactionSessionResults(session), {
    attempts: 5,
    successfulAttempts: 5,
    falseStarts: 0,
    bestReactionMs: 220,
    averageReactionMs: 260,
    totalReactionMs: 1300
  });
  assert.equal(startReactionAttempt(session, 1800), session);
});

test("incomplete reaction sessions cannot update saved statistics", () => {
  const records = { ...EMPTY_REACTION_RECORDS };
  const session = startReactionAttempt(createReactionSession(), REACTION_DELAY_MIN_MS);
  assert.throws(() => recordReactionSession(records, session), /volledige reactiesessie/);
  assert.deepEqual(records, EMPTY_REACTION_RECORDS);
});

test("false starts affect sessions and records without inventing a reaction time", () => {
  let session = createReactionSession();
  for (let attempt = 0; attempt < REACTION_ATTEMPTS_PER_SESSION; attempt += 1) {
    session = startReactionAttempt(session, REACTION_DELAY_MIN_MS);
    session = submitReactionClick(session, attempt * 1000);
  }
  assert.equal(session.status, "complete");
  assert.deepEqual(getReactionSessionResults(session), {
    attempts: 5,
    successfulAttempts: 0,
    falseStarts: 5,
    bestReactionMs: null,
    averageReactionMs: null,
    totalReactionMs: 0
  });
  const records = recordReactionSession({ ...EMPTY_REACTION_RECORDS }, session);
  assert.equal(records.falseStarts, 5);
  assert.equal(records.bestReactionMs, null);
});

test("personal best, best session average, and aggregates persist independently", () => {
  const values = new Map([[MEMORY_GAME_STORAGE_KEY, "existing-memory-record"]]);
  const backing = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
  const storage = createReactionChallengeStorage(backing);
  const first = recordReactionSession(storage.load(), playCompletedSession());
  const fasterSession = recordReactionSession(first, playCompletedSession([180, 200, 210, 220, 240]));
  storage.save(fasterSession);

  assert.equal(REACTION_CHALLENGE_STORAGE_KEY, "lifytrack.reactionChallenge.v1");
  assert.notEqual(REACTION_CHALLENGE_STORAGE_KEY, MEMORY_GAME_STORAGE_KEY);
  assert.equal(createReactionChallengeStorage(backing).load().bestReactionMs, 180);
  assert.equal(createReactionChallengeStorage(backing).load().bestSessionAverageMs, 210);
  assert.equal(createReactionChallengeStorage(backing).load().sessionsPlayed, 2);
  assert.equal(values.get(MEMORY_GAME_STORAGE_KEY), "existing-memory-record");
});

test("invalid reaction records and malformed JSON are rejected without overwriting storage", () => {
  const corruptRecords = JSON.stringify({
    ...EMPTY_REACTION_RECORDS,
    sessionsPlayed: 1,
    attemptsPlayed: 4
  });
  const values = new Map([[REACTION_CHALLENGE_STORAGE_KEY, corruptRecords]]);
  const backing = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
  assert.equal(isValidReactionRecords(JSON.parse(corruptRecords)), false);
  assert.throws(() => createReactionChallengeStorage(backing).load(), /ongeldige structuur/);
  assert.equal(values.get(REACTION_CHALLENGE_STORAGE_KEY), corruptRecords);

  values.set(REACTION_CHALLENGE_STORAGE_KEY, "{");
  assert.throws(() => createReactionChallengeStorage(backing).load(), /geen geldige JSON/);
  assert.equal(values.get(REACTION_CHALLENGE_STORAGE_KEY), "{");
});
