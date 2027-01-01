export const MEMORY_GAME_SYMBOLS = ["🌙", "🌲", "⛰️", "☀️", "⭐", "🌸"];
export const MEMORY_GAME_PAIR_COUNT = MEMORY_GAME_SYMBOLS.length;

export function createMemoryGame(random = Math.random) {
  const cards = MEMORY_GAME_SYMBOLS.flatMap((symbol, pairId) => [
    { id: `card-${pairId}-a`, pairId, symbol, faceUp: false, matched: false },
    { id: `card-${pairId}-b`, pairId, symbol, faceUp: false, matched: false }
  ]);

  for (let index = cards.length - 1; index > 0; index -= 1) {
    const target = Math.min(index, Math.max(0, Math.floor(random() * (index + 1))));
    [cards[index], cards[target]] = [cards[target], cards[index]];
  }

  return {
    cards,
    attempts: 0,
    matchedPairs: 0,
    startedAt: null,
    elapsedSeconds: 0,
    status: "playing",
    pendingMismatch: null
  };
}

export function flipMemoryCard(game, cardId, now = Date.now()) {
  if (game.status !== "playing" || game.pendingMismatch) return game;
  const card = game.cards.find((item) => item.id === cardId);
  if (!card || card.faceUp || card.matched) return game;

  const faceUpCards = game.cards.filter((item) => item.faceUp && !item.matched);
  if (faceUpCards.length >= 2) return game;

  const startedAt = game.startedAt ?? now;
  const cards = game.cards.map((item) => item.id === cardId ? { ...item, faceUp: true } : item);
  if (faceUpCards.length === 0) {
    return { ...game, cards, startedAt };
  }

  const firstCard = faceUpCards[0];
  const attempts = game.attempts + 1;
  if (firstCard.pairId !== card.pairId) {
    return { ...game, cards, startedAt, attempts, pendingMismatch: [firstCard.id, card.id] };
  }

  const nextCards = cards.map((item) => item.pairId === card.pairId
    ? { ...item, faceUp: true, matched: true }
    : item);
  const matchedPairs = game.matchedPairs + 1;
  const complete = matchedPairs === MEMORY_GAME_PAIR_COUNT;
  return {
    ...game,
    cards: nextCards,
    startedAt,
    attempts,
    matchedPairs,
    status: complete ? "complete" : "playing",
    elapsedSeconds: complete ? Math.max(0, Math.floor((now - startedAt) / 1000)) : game.elapsedSeconds
  };
}

export function hideMemoryMismatch(game) {
  if (!game.pendingMismatch) return game;
  const mismatchedIds = new Set(game.pendingMismatch);
  return {
    ...game,
    cards: game.cards.map((card) => mismatchedIds.has(card.id) ? { ...card, faceUp: false } : card),
    pendingMismatch: null
  };
}

export function getMemoryGameElapsedSeconds(game, now = Date.now()) {
  if (game.status === "complete" || game.startedAt === null) return game.elapsedSeconds;
  return Math.max(0, Math.floor((now - game.startedAt) / 1000));
}

export function recordCompletedMemoryGame(records, game) {
  if (game.status !== "complete" || game.matchedPairs !== MEMORY_GAME_PAIR_COUNT ||
      !Number.isSafeInteger(game.elapsedSeconds) || game.elapsedSeconds < 0 ||
      !Number.isSafeInteger(game.attempts) || game.attempts < MEMORY_GAME_PAIR_COUNT) {
    throw new Error("Alle paren moeten gevonden zijn voordat het resultaat kan worden opgeslagen.");
  }
  const gamesPlayed = records.gamesPlayed + 1;
  const totalTimeSeconds = records.totalTimeSeconds + game.elapsedSeconds;
  if (!Number.isSafeInteger(gamesPlayed) || !Number.isSafeInteger(totalTimeSeconds)) {
    throw new Error("De spelstatistieken kunnen niet veilig worden bijgewerkt.");
  }
  return {
    ...records,
    gamesPlayed,
    totalTimeSeconds,
    bestTimeSeconds: records.bestTimeSeconds === null
      ? game.elapsedSeconds
      : Math.min(records.bestTimeSeconds, game.elapsedSeconds),
    bestAttempts: records.bestAttempts === null
      ? game.attempts
      : Math.min(records.bestAttempts, game.attempts)
  };
}
