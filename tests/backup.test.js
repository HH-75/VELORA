import test from "node:test";
import assert from "node:assert/strict";
import {
  applyLifyTrackImport,
  createLifyTrackBackup,
  LIFYTRACK_BACKUP_VERSION,
  parseLifyTrackBackup
} from "../js/backup.js";
import { createDailyPuzzleStorage, DAILY_PUZZLE_STORAGE_KEY } from "../js/dailyPuzzleStorage.js";
import { createEmptyState, createStorage, STORAGE_KEY } from "../js/storage.js";
import { createMemoryGameStorage, MEMORY_GAME_STORAGE_KEY } from "../js/memoryGameStorage.js";
import { createReactionChallengeStorage, REACTION_CHALLENGE_STORAGE_KEY } from "../js/reactionChallengeStorage.js";

const memoryRecords = {
  schemaVersion: 1,
  gamesPlayed: 1,
  bestTimeSeconds: 15,
  bestAttempts: 6,
  totalTimeSeconds: 15
};

const reactionRecords = {
  schemaVersion: 1,
  sessionsPlayed: 1,
  attemptsPlayed: 5,
  falseStarts: 0,
  successfulReactions: 5,
  totalReactionMs: 500,
  bestReactionMs: 80,
  bestSessionAverageMs: 100
};

const dailyPuzzleRecords = { schemaVersion: 1, completedDays: [], today: null };

function createEnvironment() {
  const productivity = createEmptyState(false);
  const values = new Map([[STORAGE_KEY, JSON.stringify(productivity)]]);
  const backing = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
  const productivityStorage = createStorage(backing);
  const gameStorage = {
    memory: createMemoryGameStorage(backing),
    reaction: createReactionChallengeStorage(backing),
    dailyPuzzle: createDailyPuzzleStorage(backing)
  };
  gameStorage.memory.save(memoryRecords);
  gameStorage.reaction.save(reactionRecords);
  gameStorage.dailyPuzzle.save(dailyPuzzleRecords);
  return { values, productivityStorage, gameStorage, productivity };
}

function createBackupFor(environment, overrides = {}) {
  return createLifyTrackBackup(environment.productivity, {
    memory: overrides.memory ?? memoryRecords,
    reaction: overrides.reaction ?? reactionRecords,
    dailyPuzzle: overrides.dailyPuzzle ?? dailyPuzzleRecords
  });
}

test("versioned LifyTrack backups include all validated Mini Games records", () => {
  const environment = createEnvironment();
  const miniGames = Object.fromEntries(
    Object.entries(environment.gameStorage).map(([key, storage]) => [key, storage.load()])
  );
  const backup = createLifyTrackBackup(environment.productivity, miniGames);

  assert.equal(backup.backupVersion, LIFYTRACK_BACKUP_VERSION);
  assert.deepEqual(Object.keys(backup.miniGames).sort(), ["dailyPuzzle", "memory", "reaction"]);
  assert.deepEqual(backup.miniGames, miniGames);
  const parsed = parseLifyTrackBackup(JSON.stringify(backup), (value) =>
    environment.productivityStorage.parseImport(value)
  );
  assert.deepEqual(parsed, { productivity: environment.productivity, miniGames });
});

test("invalid memory, reaction, or daily puzzle records reject the backup without changing storage", () => {
  const environment = createEnvironment();
  const originalValues = new Map(environment.values);
  const invalidRecords = [
    { memory: { ...memoryRecords, gamesPlayed: -1 } },
    { reaction: { ...reactionRecords, sessionsPlayed: -1 } },
    { dailyPuzzle: { ...dailyPuzzleRecords, completedDays: [{ date: "invalid" }] } }
  ];
  const validBackup = createBackupFor(environment);

  for (const invalid of invalidRecords) {
    const backup = { ...validBackup, miniGames: { ...validBackup.miniGames, ...invalid } };
    assert.throws(() => parseLifyTrackBackup(JSON.stringify(backup), (value) =>
      environment.productivityStorage.parseImport(value)
    ), /ongeldige gegevens/);
    assert.throws(() => applyLifyTrackImport({
      productivity: environment.productivity,
      miniGames: backup.miniGames
    }, {
      saveProductivity: (state) => environment.productivityStorage.save(state),
      gameStorage: environment.gameStorage
    }), /Mini Games-records zijn ongeldig/);
    assert.deepEqual(environment.values, originalValues);
  }
});

test("a complete import replaces productivity and all game records after validation", () => {
  const environment = createEnvironment();
  const importedProductivity = { ...environment.productivity, settings: { ...environment.productivity.settings, density: "compact" } };
  const incomingGames = {
    memory: { ...memoryRecords, gamesPlayed: 2, totalTimeSeconds: 30 },
    reaction: { ...reactionRecords, sessionsPlayed: 2, attemptsPlayed: 10, successfulReactions: 10, totalReactionMs: 1000 },
    dailyPuzzle: dailyPuzzleRecords
  };
  const backup = createLifyTrackBackup(importedProductivity, incomingGames);
  const imported = parseLifyTrackBackup(backup, (value) =>
    environment.productivityStorage.parseImport(value)
  );

  const result = applyLifyTrackImport(imported, {
    saveProductivity: (state) => environment.productivityStorage.save(state),
    gameStorage: environment.gameStorage
  });

  assert.equal(result.settings.density, "compact");
  assert.equal(environment.productivityStorage.load().settings.density, "compact");
  assert.deepEqual(Object.fromEntries(
    Object.entries(environment.gameStorage).map(([key, storage]) => [key, storage.load()])
  ), incomingGames);
  assert.ok(environment.values.has(STORAGE_KEY));
  assert.ok(environment.values.has(MEMORY_GAME_STORAGE_KEY));
  assert.ok(environment.values.has(REACTION_CHALLENGE_STORAGE_KEY));
  assert.ok(environment.values.has(DAILY_PUZZLE_STORAGE_KEY));
});

test("productivity-only backups remain importable and preserve current game records", () => {
  const environment = createEnvironment();
  const originalValues = new Map(environment.values);
  const oldBackup = JSON.stringify(environment.productivity);
  const imported = parseLifyTrackBackup(oldBackup, (value) =>
    environment.productivityStorage.parseImport(value)
  );

  assert.equal(imported.miniGames, null);
  applyLifyTrackImport(imported, {
    saveProductivity: (state) => environment.productivityStorage.save(state),
    gameStorage: environment.gameStorage
  });
  for (const key of [MEMORY_GAME_STORAGE_KEY, REACTION_CHALLENGE_STORAGE_KEY, DAILY_PUZZLE_STORAGE_KEY]) {
    assert.equal(environment.values.get(key), originalValues.get(key));
  }
});

test("a failed full-backup write restores already-written game records", () => {
  const environment = createEnvironment();
  const originalValues = new Map(environment.values);
  const imported = parseLifyTrackBackup(
    createBackupFor(environment, {
      memory: { ...memoryRecords, gamesPlayed: 2, totalTimeSeconds: 30 }
    }),
    (value) => environment.productivityStorage.parseImport(value)
  );
  const failingGameStorage = {
    ...environment.gameStorage,
    reaction: {
      ...environment.gameStorage.reaction,
      save() { throw new Error("write blocked"); }
    }
  };

  assert.throws(() => applyLifyTrackImport(imported, {
    saveProductivity: (state) => environment.productivityStorage.save(state),
    gameStorage: failingGameStorage
  }), /Bestaande gegevens zijn behouden/);
  assert.deepEqual(environment.values, originalValues);
});

