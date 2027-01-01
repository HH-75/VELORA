import test from "node:test";
import assert from "node:assert/strict";
import {
  createMemoryGame,
  flipMemoryCard,
  hideMemoryMismatch,
  MEMORY_GAME_PAIR_COUNT,
  recordCompletedMemoryGame
} from "../js/domain/memoryGame.js";
import {
  createMemoryGameStorage,
  isValidMemoryGameRecords,
  MEMORY_GAME_STORAGE_KEY
} from "../js/memoryGameStorage.js";
import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "../js/storage.js";

function createFakeStorage(initialValue = null) {
  let value = initialValue;
  return {
    getItem(key) {
      assert.equal(key, MEMORY_GAME_STORAGE_KEY);
      return value;
    },
    setItem(key, nextValue) {
      assert.equal(key, MEMORY_GAME_STORAGE_KEY);
      value = nextValue;
    },
    removeItem(key) {
      assert.equal(key, MEMORY_GAME_STORAGE_KEY);
      value = null;
    },
    read() {
      return value;
    }
  };
}

function findPair(game) {
  return game.cards.find((card) => game.cards.some((other) => other.pairId === card.pairId && other.id !== card.id));
}

test("a new round contains six shuffled matching pairs", () => {
  const game = createMemoryGame(() => 0);
  const nextGame = createMemoryGame(() => 0.999);
  const pairCounts = new Map();
  game.cards.forEach((card) => pairCounts.set(card.pairId, (pairCounts.get(card.pairId) ?? 0) + 1));

  assert.equal(game.cards.length, 12);
  assert.equal(pairCounts.size, MEMORY_GAME_PAIR_COUNT);
  assert.deepEqual([...pairCounts.values()], Array(MEMORY_GAME_PAIR_COUNT).fill(2));
  assert.notDeepEqual(game.cards.map((card) => card.id), nextGame.cards.map((card) => card.id));
  assert.ok(game.cards.every((card) => !card.faceUp && !card.matched));
  assert.equal(nextGame.attempts, 0);
  assert.equal(nextGame.matchedPairs, 0);
  assert.equal(nextGame.startedAt, null);
});

test("matching pairs stay visible and increment attempts and progress", () => {
  const game = createMemoryGame();
  const first = findPair(game);
  const secondId = game.cards.find((card) => card.pairId === first.pairId && card.id !== first.id).id;

  const oneCard = flipMemoryCard(game, first.id, 1000);
  const matched = flipMemoryCard(oneCard, secondId, 2500);

  assert.equal(matched.attempts, 1);
  assert.equal(matched.matchedPairs, 1);
  assert.equal(matched.pendingMismatch, null);
  assert.ok(matched.cards.filter((card) => card.pairId === first.pairId).every((card) => card.faceUp && card.matched));
  assert.equal(flipMemoryCard(matched, first.id, 3000), matched);
});

test("finding all six pairs completes the round and freezes its elapsed time", () => {
  let game = createMemoryGame();
  let now = 1000;
  for (let pairId = 0; pairId < MEMORY_GAME_PAIR_COUNT; pairId += 1) {
    const pair = game.cards.filter((card) => card.pairId === pairId);
    game = flipMemoryCard(game, pair[0].id, now);
    game = flipMemoryCard(game, pair[1].id, now + 2500);
    now += 3000;
  }

  assert.equal(game.status, "complete");
  assert.equal(game.matchedPairs, MEMORY_GAME_PAIR_COUNT);
  assert.equal(game.attempts, MEMORY_GAME_PAIR_COUNT);
  assert.equal(game.elapsedSeconds, 17);
  assert.ok(game.cards.every((card) => card.matched && card.faceUp));
  assert.equal(flipMemoryCard(game, game.cards[0].id, now), game);
});

test("mismatches lock the board until flipped back and invalid flips are ignored", () => {
  const game = createMemoryGame();
  const first = game.cards[0];
  const mismatch = game.cards.find((card) => card.pairId !== first.pairId);
  const third = game.cards.find((card) => card.id !== first.id && card.id !== mismatch.id);
  const oneCard = flipMemoryCard(game, first.id, 1000);
  assert.equal(flipMemoryCard(oneCard, first.id, 1200), oneCard);
  const twoCards = flipMemoryCard(oneCard, mismatch.id, 1500);

  assert.equal(twoCards.attempts, 1);
  assert.equal(flipMemoryCard(twoCards, third.id, 1800), twoCards);
  assert.equal(flipMemoryCard(twoCards, first.id, 1800), twoCards);
  assert.equal(flipMemoryCard(game, "unknown-card", 1000), game);

  const resolved = hideMemoryMismatch(twoCards);
  assert.equal(resolved.pendingMismatch, null);
  assert.equal(resolved.cards.filter((card) => card.faceUp && !card.matched).length, 0);
  assert.equal(resolved.attempts, 1);
});

test("completed rounds update a validated personal best and survive reload", () => {
  const backing = createFakeStorage();
  const storage = createMemoryGameStorage(backing);
  const initialRecords = storage.load();
  const completedGame = {
    status: "complete",
    matchedPairs: MEMORY_GAME_PAIR_COUNT,
    elapsedSeconds: 57,
    attempts: 10
  };
  const updatedRecords = recordCompletedMemoryGame(initialRecords, completedGame);
  storage.save(updatedRecords);
  const improvedRecords = recordCompletedMemoryGame(updatedRecords, {
    ...completedGame,
    elapsedSeconds: 45,
    attempts: 8
  });
  storage.save(improvedRecords);

  assert.equal(MEMORY_GAME_STORAGE_KEY, "lifytrack.memoryGame.v1");
  assert.notEqual(MEMORY_GAME_STORAGE_KEY, STORAGE_KEY);
  assert.notEqual(MEMORY_GAME_STORAGE_KEY, LEGACY_STORAGE_KEY);
  assert.equal(createMemoryGameStorage(backing).load().bestTimeSeconds, 45);
  assert.deepEqual(createMemoryGameStorage(backing).load(), {
    schemaVersion: 1,
    gamesPlayed: 2,
    bestTimeSeconds: 45,
    bestAttempts: 8,
    totalTimeSeconds: 102
  });
  assert.equal(isValidMemoryGameRecords({ ...updatedRecords, bestTimeSeconds: -1 }), false);
});

test("invalid saved game records are rejected without overwriting their localStorage value", () => {
  const corruptValue = JSON.stringify({
    schemaVersion: 1,
    gamesPlayed: 3,
    bestTimeSeconds: "fast",
    bestAttempts: 9,
    totalTimeSeconds: 180
  });
  const backing = createFakeStorage(corruptValue);

  assert.throws(() => createMemoryGameStorage(backing).load(), /ongeldige structuur/);
  assert.equal(backing.read(), corruptValue);

  const invalidJson = "{";
  const malformedBacking = createFakeStorage(invalidJson);
  assert.throws(() => createMemoryGameStorage(malformedBacking).load(), /geen geldige JSON/);
  assert.equal(malformedBacking.read(), invalidJson);
});

test("clearing game records removes only the dedicated game key", () => {
  const backing = createFakeStorage(JSON.stringify({
    schemaVersion: 1,
    gamesPlayed: 1,
    bestTimeSeconds: 57,
    bestAttempts: 10,
    totalTimeSeconds: 57
  }));

  createMemoryGameStorage(backing).clear();
  assert.equal(backing.read(), null);
});

test("only completed valid rounds can update records", () => {
  const records = createMemoryGameStorage(createFakeStorage()).load();
  assert.throws(() => recordCompletedMemoryGame(records, {
    status: "playing",
    elapsedSeconds: 20,
    attempts: 6
  }), /Alle paren/);
  assert.throws(() => recordCompletedMemoryGame(records, {
    status: "complete",
    matchedPairs: MEMORY_GAME_PAIR_COUNT,
    elapsedSeconds: -1,
    attempts: 6
  }), /Alle paren/);
});
