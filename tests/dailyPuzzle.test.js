import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DAILY_HINT_LIMIT,
  DAILY_PUZZLES,
  createDailyProgress,
  ensureDailyProgress,
  getDailyPuzzle,
  getDailyPuzzleById,
  getDailyPuzzleStatistics,
  getLocalDateKey,
  isLocalDateKey,
  recordDailyCompletion,
  revealDailySolution,
  submitDailyAnswer,
  useDailyHint
} from "../js/domain/dailyPuzzle.js";
import {
  createDailyPuzzleStorage,
  createDailyPuzzleProgressWriter,
  DAILY_PUZZLE_STORAGE_KEY,
  isValidDailyPuzzleRecords
} from "../js/dailyPuzzleStorage.js";
import { MEMORY_GAME_STORAGE_KEY } from "../js/memoryGameStorage.js";
import { REACTION_CHALLENGE_STORAGE_KEY } from "../js/reactionChallengeStorage.js";

const EMPTY_RECORDS = { schemaVersion: 1, completedDays: [], today: null };

function submitCorrect(progress, puzzle) {
  return submitDailyAnswer(progress, puzzle, puzzle.answers[0]);
}

test("daily puzzle selection is deterministic for local calendar dates", () => {
  const localDate = new Date(2027, 0, 1, 23, 59, 59);
  assert.equal(getLocalDateKey(localDate), "2027-01-01");
  assert.equal(getDailyPuzzle("2027-01-01").id, getDailyPuzzle("2027-01-01").id);
  assert.notEqual(getDailyPuzzle("2027-01-01").id, getDailyPuzzle("2027-01-02").id);
  const selected = Array.from({ length: DAILY_PUZZLES.length }, (_, index) => {
    const date = new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10);
    return getDailyPuzzle(date).id;
  });
  assert.equal(new Set(selected).size, DAILY_PUZZLES.length);
  const nextCycleDate = new Date(Date.UTC(2027, 0, 1 + DAILY_PUZZLES.length)).toISOString().slice(0, 10);
  assert.equal(getDailyPuzzle(nextCycleDate).id, selected[0]);
  const types = new Set(DAILY_PUZZLES.map((puzzle) => puzzle.type));
  assert.deepEqual([...types].sort(), ["Getallenreeks", "Patroon", "Redeneren"]);
  assert.ok(DAILY_PUZZLES.length > 9);
  assert.equal(isLocalDateKey("2027-02-29"), false);
  assert.equal(isLocalDateKey("2028-02-29"), true);
});

test("daily puzzles accept correct answers and reject incorrect answers", () => {
  const startOrdinal = Math.floor(Date.UTC(2027, 0, 1) / 86400000);
  for (let index = 0; index < DAILY_PUZZLES.length; index += 1) {
    const offset = (index - startOrdinal % DAILY_PUZZLES.length + DAILY_PUZZLES.length) %
      DAILY_PUZZLES.length;
    const date = new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);
    const puzzle = getDailyPuzzle(date);
    assert.equal(puzzle, DAILY_PUZZLES[index]);
    assert.equal(puzzle.hints.length, DAILY_HINT_LIMIT);
    const progress = createDailyProgress(date);
    assert.equal(submitDailyAnswer(progress, puzzle, puzzle.answers[0]).correct, true);
    const wrong = submitDailyAnswer(progress, puzzle, "__not_the_answer__");
    assert.equal(wrong.correct, false);
    assert.equal(wrong.progress.status, "playing");
    assert.equal(wrong.progress.attempts, 1);
    assert.equal(useDailyHint(progress, puzzle).hint, puzzle.hints[0]);
    assert.equal(useDailyHint(useDailyHint(progress, puzzle).progress, puzzle).hint, puzzle.hints[1]);
  }
});

test("hints are limited, persist in progress, and cannot be used after completion", () => {
  const date = "2027-01-01";
  const puzzle = getDailyPuzzle(date);
  let progress = createDailyProgress(date);
  for (let index = 0; index < DAILY_HINT_LIMIT; index += 1) {
    const result = useDailyHint(progress, puzzle);
    assert.equal(result.hint, puzzle.hints[index]);
    progress = result.progress;
  }
  assert.equal(progress.hintsUsed, DAILY_HINT_LIMIT);
  assert.equal(useDailyHint(progress, puzzle).hint, null);
  const solved = submitCorrect(progress, puzzle).progress;
  assert.equal(useDailyHint(solved, puzzle).hint, null);
});

test("daily completion is counted once and only correct solves increase correct answers", () => {
  const date = "2027-01-01";
  const puzzle = getDailyPuzzle(date);
  const solvedProgress = submitCorrect(createDailyProgress(date), puzzle).progress;
  const solvedRecords = recordDailyCompletion(EMPTY_RECORDS, solvedProgress);
  assert.equal(recordDailyCompletion(solvedRecords, solvedProgress), solvedRecords);
  assert.deepEqual(getDailyPuzzleStatistics(solvedRecords, date), {
    completedPuzzles: 1,
    correctAnswers: 1,
    currentStreak: 1,
    longestStreak: 1
  });

  const nextDate = "2027-01-02";
  const revealedProgress = revealDailySolution(
    createDailyProgress(nextDate),
    getDailyPuzzle(nextDate)
  );
  const records = recordDailyCompletion(solvedRecords, revealedProgress);
  assert.deepEqual(getDailyPuzzleStatistics(records, nextDate), {
    completedPuzzles: 2,
    correctAnswers: 1,
    currentStreak: 2,
    longestStreak: 2
  });
});

test("daily streaks stop after a missed day and retain the longest run", () => {
  const completedDays = ["2027-01-01", "2027-01-02", "2027-01-04"].map((date) => ({
    date,
    puzzleId: getDailyPuzzle(date).id,
    solved: true
  }));
  const records = { schemaVersion: 1, completedDays, today: null };
  assert.deepEqual(getDailyPuzzleStatistics(records, "2027-01-05"), {
    completedPuzzles: 3,
    correctAnswers: 3,
    currentStreak: 1,
    longestStreak: 2
  });
  assert.equal(getDailyPuzzleStatistics(records, "2027-01-06").currentStreak, 0);
});

test("daily progress and completed history survive reloads without duplicate days", () => {
  const values = new Map([
    [MEMORY_GAME_STORAGE_KEY, "existing-memory-record"],
    [REACTION_CHALLENGE_STORAGE_KEY, "existing-reaction-record"]
  ]);
  const backing = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
  const storage = createDailyPuzzleStorage(backing);
  let records = storage.load();
  records = ensureDailyProgress(records, "2027-01-01");
  records = { ...records, today: useDailyHint(records.today, getDailyPuzzle("2027-01-01")).progress };
  storage.save(records);

  let restored = createDailyPuzzleStorage(backing).load();
  assert.equal(restored.today.hintsUsed, 1);
  const puzzle = getDailyPuzzle(restored.today.date);
  restored = {
    ...restored,
    today: submitCorrect(restored.today, puzzle).progress
  };
  restored = recordDailyCompletion(restored, restored.today);
  storage.save(restored);
  const reloaded = createDailyPuzzleStorage(backing).load();

  assert.equal(DAILY_PUZZLE_STORAGE_KEY, "lifytrack.dailyPuzzle.v1");
  assert.equal(new Set([
    MEMORY_GAME_STORAGE_KEY,
    REACTION_CHALLENGE_STORAGE_KEY,
    DAILY_PUZZLE_STORAGE_KEY
  ]).size, 3);
  assert.equal(values.get(MEMORY_GAME_STORAGE_KEY), "existing-memory-record");
  assert.equal(values.get(REACTION_CHALLENGE_STORAGE_KEY), "existing-reaction-record");
  assert.equal(reloaded.completedDays.length, 1);
  assert.equal(reloaded.today.status, "solved");
  assert.equal(recordDailyCompletion(reloaded, reloaded.today).completedDays.length, 1);
  assert.equal(isValidDailyPuzzleRecords(reloaded), true);
});

test("legacy daily progress and completions remain valid when the puzzle bank expands", () => {
  let date = "2027-01-01";
  for (let offset = 0; offset < DAILY_PUZZLES.length; offset += 1) {
    const candidate = new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);
    const [year, month, day] = candidate.split("-").map(Number);
    const ordinal = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
    if (DAILY_PUZZLES[ordinal % 9].id !== getDailyPuzzle(candidate).id) {
      date = candidate;
      break;
    }
  }
  const legacyPuzzle = DAILY_PUZZLES[Math.floor(Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10))
  ) / 86400000) % 9];
  const legacyRecords = {
    schemaVersion: 1,
    completedDays: [],
    today: { date, puzzleId: legacyPuzzle.id, status: "playing", hintsUsed: 1, attempts: 2 }
  };

  assert.equal(isValidDailyPuzzleRecords(legacyRecords), true);
  assert.equal(ensureDailyProgress(legacyRecords, date), legacyRecords);
  assert.equal(getDailyPuzzleById(ensureDailyProgress(legacyRecords, date).today.puzzleId), legacyPuzzle);

  const solvedProgress = submitDailyAnswer(legacyRecords.today, legacyPuzzle, legacyPuzzle.answers[0]).progress;
  const completedRecords = recordDailyCompletion(EMPTY_RECORDS, solvedProgress);
  assert.equal(isValidDailyPuzzleRecords(completedRecords), true);
  assert.equal(ensureDailyProgress(completedRecords, date).today.puzzleId, legacyPuzzle.id);
  assert.equal(ensureDailyProgress(completedRecords, date).today.status, "solved");
});

test("failed puzzle writes retain the last saved progress and can be retried", () => {
  let failWrites = false;
  const values = new Map();
  const backing = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) {
      if (failWrites) throw new Error("quota exceeded");
      values.set(key, value);
    },
    removeItem(key) { values.delete(key); }
  };
  const storage = createDailyPuzzleStorage(backing);
  const savedRecords = storage.load();
  const writer = createDailyPuzzleProgressWriter(storage, savedRecords);
  const date = "2027-01-01";
  const attemptedRecords = ensureDailyProgress(savedRecords, date);
  const originalSavedValue = values.get(DAILY_PUZZLE_STORAGE_KEY) ?? null;
  failWrites = true;

  const failed = writer.save(attemptedRecords);
  assert.equal(failed.saved, false);
  assert.match(failed.error.message, /opgeslagen/);
  assert.deepEqual(writer.records, savedRecords);
  assert.equal(writer.hasPendingSave, true);
  assert.equal(values.get(DAILY_PUZZLE_STORAGE_KEY) ?? null, originalSavedValue);
  assert.deepEqual(storage.load(), savedRecords);

  failWrites = false;
  const recovered = writer.retry();
  assert.equal(recovered.saved, true);
  assert.equal(writer.hasPendingSave, false);
  assert.deepEqual(storage.load(), attemptedRecords);
});

test("daily puzzle UI marks unsaved progress and offers a safe retry", async () => {
  const source = await readFile(new URL("../js/pages/dailyPuzzle.js", import.meta.url), "utf8");
  assert.match(source, /createDailyPuzzleProgressWriter/);
  assert.match(source, /retryButton\.addEventListener\("click"/);
  assert.match(source, /writer\?\.hasPendingSave/);
  assert.match(source, /vernieuwen herstelt de laatst opgeslagen voortgang/);
  assert.match(source, /!writer \|\| progress\.status !== "playing"/);
});

test("existing completion for today's date restores its solved or revealed state", () => {
  const date = "2027-01-01";
  const completed = {
    date,
    puzzleId: getDailyPuzzle(date).id,
    solved: false
  };
  const records = { schemaVersion: 1, completedDays: [completed], today: null };
  const restored = ensureDailyProgress(records, date);
  assert.equal(restored.today.status, "revealed");
  assert.equal(recordDailyCompletion(restored, restored.today).completedDays.length, 1);
});

test("starting a new local date selects fresh progress but retains completion history", () => {
  const firstDate = "2027-01-01";
  const puzzle = getDailyPuzzle(firstDate);
  const solved = submitCorrect(createDailyProgress(firstDate), puzzle).progress;
  const completed = recordDailyCompletion(EMPTY_RECORDS, solved);
  const nextDate = "2027-01-02";
  const nextProgress = ensureDailyProgress(completed, nextDate);

  assert.equal(nextProgress.today.date, nextDate);
  assert.notEqual(nextProgress.today.puzzleId, completed.today.puzzleId);
  assert.equal(nextProgress.today.hintsUsed, 0);
  assert.equal(nextProgress.today.attempts, 0);
  assert.equal(nextProgress.completedDays.length, 1);
});

test("invalid daily records and malformed JSON are rejected without overwriting storage", () => {
  const invalidRecords = JSON.stringify({
    schemaVersion: 1,
    completedDays: [{ date: "2027-02-30", puzzleId: "sequence-doubling", solved: true }],
    today: null
  });
  const values = new Map([[DAILY_PUZZLE_STORAGE_KEY, invalidRecords]]);
  const backing = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
  assert.throws(() => createDailyPuzzleStorage(backing).load(), /ongeldige structuur/);
  assert.equal(values.get(DAILY_PUZZLE_STORAGE_KEY), invalidRecords);

  values.set(DAILY_PUZZLE_STORAGE_KEY, "not-json");
  assert.throws(() => createDailyPuzzleStorage(backing).load(), /geen geldige JSON/);
  assert.equal(values.get(DAILY_PUZZLE_STORAGE_KEY), "not-json");
});
