import {
  createMemoryGame,
  flipMemoryCard,
  getMemoryGameElapsedSeconds,
  hideMemoryMismatch,
  MEMORY_GAME_PAIR_COUNT,
  recordCompletedMemoryGame
} from "../domain/memoryGame.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const MISMATCH_DELAY_MS = 900;

function element(tag, className = "", text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function gamepadIcon(className = "") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG_NS, "use");
  use.setAttribute("href", "#icon-mini-games");
  svg.append(use);
  return svg;
}

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, "0");
  const seconds = (safeSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function metric(label, value) {
  const card = element("div", "memory-metric");
  const symbol = element("span", "memory-metric-symbol", value.symbol);
  symbol.setAttribute("aria-hidden", "true");
  const copy = element("span", "memory-metric-copy");
  copy.append(element("span", "memory-metric-label", label), value.node);
  card.append(symbol, copy);
  return card;
}

function makeAchievement(title, description, isUnlocked) {
  const item = element("li", `memory-achievement${isUnlocked ? " is-unlocked" : ""}`);
  const mark = element("span", "memory-achievement-mark", isUnlocked ? "✓" : "•");
  mark.setAttribute("aria-hidden", "true");
  const copy = element("span", "memory-achievement-copy");
  copy.append(element("strong", "", title), element("span", "", description));
  item.append(mark, copy);
  return item;
}

export function renderMiniGames(memoryStorage) {
  const content = document.querySelector("#page-content");
  if (!content) return;

  let records = null;
  let recordsMessage = "";
  try {
    records = memoryStorage.load();
  } catch (error) {
    recordsMessage = error instanceof Error ? error.message : "Je spelrecords zijn niet beschikbaar.";
  }

  let game = createMemoryGame();
  let timeoutId = null;
  let timerId = null;
  let roundVersion = 0;
  const view = element("div", "mini-games-view");
  const gameNavigation = element("nav", "mini-games-tabs");
  gameNavigation.setAttribute("aria-label", "Mini Games");

  const memoryTab = element("button", "mini-game-tab is-active");
  memoryTab.type = "button";
  memoryTab.setAttribute("aria-current", "page");
  memoryTab.append(element("span", "mini-game-tab-icon", "▣"), document.createTextNode("Memory Game"));
  const futureTabs = [];
  for (const label of ["Reaction Challenge", "Daily Puzzle"]) {
    const tab = element("button", "mini-game-tab is-coming-soon");
    tab.type = "button";
    tab.disabled = true;
    tab.append(element("span", "mini-game-tab-icon", "♙"), document.createTextNode(label), element("span", "coming-soon-badge", "Binnenkort"));
    futureTabs.push(tab);
  }
  gameNavigation.append(memoryTab, ...futureTabs);

  const gamePanel = element("section", "memory-game-panel");
  gamePanel.setAttribute("aria-labelledby", "memory-game-title");
  const panelHeading = element("div", "memory-game-heading");
  const headingMark = element("span", "memory-game-heading-mark");
  headingMark.append(gamepadIcon());
  const headingCopy = element("div", "memory-game-heading-copy");
  const gameTitle = element("h2", "", "Memory Game");
  gameTitle.id = "memory-game-title";
  headingCopy.append(gameTitle, element("p", "", "Vind alle gelijke kaartjes en test je geheugen!"));
  const newGameButton = element("button", "memory-new-game", "↻  Nieuw spel");
  newGameButton.type = "button";
  newGameButton.setAttribute("aria-label", "Start een nieuw memoryspel");
  panelHeading.append(headingMark, headingCopy, newGameButton);

  const timerValue = element("output", "memory-metric-value", "00:00");
  timerValue.setAttribute("aria-label", "Verstreken tijd");
  const attemptsValue = element("output", "memory-metric-value", "0");
  attemptsValue.setAttribute("aria-label", "Aantal pogingen");
  const pairsValue = element("output", "memory-metric-value", `0 / ${MEMORY_GAME_PAIR_COUNT}`);
  pairsValue.setAttribute("aria-label", "Gevonden paren");
  const metrics = element("div", "memory-metrics");
  metrics.append(
    metric("Tijd", { symbol: "◷", node: timerValue }),
    metric("Pogingen", { symbol: "⇄", node: attemptsValue }),
    metric("Gevonden paren", { symbol: "◎", node: pairsValue })
  );

  const progressWrap = element("div", "memory-progress-wrap");
  const progress = element("progress", "memory-progress");
  progress.max = MEMORY_GAME_PAIR_COUNT;
  progress.value = 0;
  progress.setAttribute("aria-label", "Voortgang: gevonden paren");
  progressWrap.append(progress);
  const board = element("div", "memory-board");
  board.setAttribute("role", "group");
  board.setAttribute("aria-label", "Geheugenspel met twaalf kaarten");
  const gameMessage = element("p", "memory-game-message");
  gameMessage.setAttribute("role", "status");
  gameMessage.setAttribute("aria-live", "polite");
  gameMessage.textContent = "Kies een kaart om te beginnen.";
  gamePanel.append(panelHeading, metrics, progressWrap, board, gameMessage);

  const recordsRail = element("aside", "memory-records-rail", undefined);
  recordsRail.setAttribute("aria-label", "Jouw spelrecords");
  const bestPanel = element("section", "memory-record-card memory-best-card");
  const bestHeading = element("h2", "memory-record-title");
  bestHeading.append(element("span", "memory-record-title-icon", "♜"), document.createTextNode("Jouw record"));
  const bestValue = element("strong", "memory-best-value", "—");
  bestValue.setAttribute("aria-label", "Persoonlijk record");
  bestPanel.append(bestHeading, bestValue);

  const statsPanel = element("section", "memory-record-card");
  const statsHeading = element("h2", "memory-record-title");
  statsHeading.append(element("span", "memory-record-title-icon", "▥"), document.createTextNode("Jouw statistieken"));
  const statsList = element("dl", "memory-stat-list");
  const gamesPlayedValue = element("dd", "", "—");
  const bestAttemptsValue = element("dd", "", "—");
  const averageTimeValue = element("dd", "", "—");
  for (const [label, value, symbol] of [
    ["Gespeelde spellen", gamesPlayedValue, "♧"],
    ["Beste pogingen", bestAttemptsValue, "◎"],
    ["Gemiddelde tijd", averageTimeValue, "◷"]
  ]) {
    const row = element("div", "memory-stat-row");
    row.append(element("dt", "", `${symbol}  ${label}`), value);
    statsList.append(row);
  }
  statsPanel.append(statsHeading, statsList);

  const achievementsPanel = element("section", "memory-record-card memory-achievements-panel");
  achievementsPanel.append(element("h2", "memory-record-title", "♙  Prestaties"));
  const achievements = element("ul", "memory-achievements");
  achievementsPanel.append(achievements);
  const recordsNotice = element("p", "memory-record-notice");
  recordsNotice.setAttribute("role", "alert");
  recordsNotice.hidden = true;
  recordsRail.append(bestPanel, statsPanel, achievementsPanel, recordsNotice);
  view.append(gameNavigation, bestPanel, gamePanel, recordsRail);
  content.replaceChildren(view);
  content.setAttribute("aria-busy", "false");

  const updateRecordPanels = () => {
    const available = records !== null;
    bestValue.textContent = available && records.bestTimeSeconds !== null
      ? formatTime(records.bestTimeSeconds)
      : "—";
    gamesPlayedValue.textContent = available ? String(records.gamesPlayed) : "—";
    bestAttemptsValue.textContent = available && records.bestAttempts !== null
      ? String(records.bestAttempts)
      : "—";
    averageTimeValue.textContent = available && records.gamesPlayed > 0
      ? formatTime(Math.round(records.totalTimeSeconds / records.gamesPlayed))
      : "—";
    achievements.replaceChildren(
      makeAchievement("Eerste spel", "Speel je eerste memory game.", Boolean(available && records.gamesPlayed > 0)),
      makeAchievement("Sneldenker", "Rond een spel af in minder dan 1 minuut.", Boolean(available && records.bestTimeSeconds !== null && records.bestTimeSeconds < 60)),
      makeAchievement("Perfecte ronde", "Vind alle paren in maximaal 12 pogingen.", Boolean(available && records.bestAttempts !== null && records.bestAttempts <= 12))
    );
    recordsNotice.textContent = recordsMessage;
    recordsNotice.hidden = !recordsMessage;
  };

  const updateMetrics = () => {
    timerValue.textContent = formatTime(getMemoryGameElapsedSeconds(game));
    attemptsValue.textContent = String(game.attempts);
    pairsValue.textContent = `${game.matchedPairs} / ${MEMORY_GAME_PAIR_COUNT}`;
    progress.value = game.matchedPairs;
  };

  const updateRecordsAfterWin = () => {
    if (!records) {
      recordsMessage = recordsMessage || "Je spel is voltooid, maar de records zijn niet beschikbaar en konden niet worden bijgewerkt.";
      updateRecordPanels();
      return;
    }
    try {
      const nextRecords = recordCompletedMemoryGame(records, game);
      memoryStorage.save(nextRecords);
      records = nextRecords;
      recordsMessage = "";
    } catch (error) {
      recordsMessage = error instanceof Error ? error.message : "Je record kon niet worden opgeslagen.";
    }
    updateRecordPanels();
  };

  const renderBoard = () => {
    const focusedCardId = board.contains(document.activeElement) ? document.activeElement.dataset.cardId : null;
    board.replaceChildren();
    game.cards.forEach((card, index) => {
      const visible = card.faceUp || card.matched;
      const button = element("button", `memory-card${visible ? " is-face-up" : ""}${card.matched ? " is-matched" : ""}`);
      button.type = "button";
      button.setAttribute("aria-pressed", String(visible));
      button.setAttribute("aria-label", card.matched
        ? `Paar gevonden: ${card.symbol}`
        : visible ? `${card.symbol}, kaart ${index + 1}` : `Kaart ${index + 1} omdraaien`);
      button.disabled = card.matched;
      button.dataset.cardId = card.id;
      const inner = element("span", "memory-card-inner");
      const back = element("span", "memory-card-face memory-card-back", "?");
      back.setAttribute("aria-hidden", "true");
      const front = element("span", "memory-card-face memory-card-front", card.symbol);
      front.setAttribute("aria-hidden", "true");
      inner.append(back, front);
      button.append(inner);
      board.append(button);
    });
    if (focusedCardId) {
      const nextFocusedButton = [...board.querySelectorAll("button.memory-card")]
        .find((button) => button.dataset.cardId === focusedCardId);
      (nextFocusedButton && !nextFocusedButton.disabled ? nextFocusedButton : newGameButton).focus();
    }
  };

  const announceFlip = (previousGame, nextGame) => {
    if (nextGame === previousGame) return;
    if (nextGame.status === "complete") {
      gameMessage.textContent = `Geweldig! Je vond alle paren in ${formatTime(game.elapsedSeconds)} en ${game.attempts} pogingen.`;
      updateRecordsAfterWin();
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    } else if (nextGame.pendingMismatch) {
      gameMessage.textContent = "Geen paar. De kaarten draaien zo weer om.";
    } else if (nextGame.matchedPairs > previousGame.matchedPairs) {
      gameMessage.textContent = `Goed gevonden! ${nextGame.matchedPairs} van de ${MEMORY_GAME_PAIR_COUNT} paren gevonden.`;
    } else if (previousGame.startedAt === null) {
      gameMessage.textContent = "De timer loopt. Zoek het eerste paar.";
    }
    updateMetrics();
    renderBoard();
    if (nextGame.pendingMismatch) {
      const currentRound = roundVersion;
      timeoutId = window.setTimeout(() => {
        if (currentRound !== roundVersion) return;
        game = hideMemoryMismatch(game);
        timeoutId = null;
        gameMessage.textContent = "Kies opnieuw twee kaarten.";
        renderBoard();
      }, MISMATCH_DELAY_MS);
    }
  };

  const onBoardClick = (event) => {
    const cardButton = event.target.closest("button.memory-card");
    if (!cardButton || !board.contains(cardButton) || cardButton.disabled) return;
    const previousGame = game;
    const nextGame = flipMemoryCard(game, cardButton.dataset.cardId);
    game = nextGame;
    announceFlip(previousGame, nextGame);
  };
  board.addEventListener("click", onBoardClick);

  const startNewGame = () => {
    roundVersion += 1;
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    game = createMemoryGame();
    gameMessage.textContent = "Kies een kaart om te beginnen.";
    updateMetrics();
    renderBoard();
  };
  newGameButton.addEventListener("click", startNewGame);

  timerId = window.setInterval(() => {
    if (game.startedAt !== null && game.status === "playing") {
      timerValue.textContent = formatTime(getMemoryGameElapsedSeconds(game));
    }
  }, 1000);
  updateMetrics();
  updateRecordPanels();
  renderBoard();

  const headerCopy = document.querySelector(".page-header .header-copy");
  const headerMark = element("span", "mini-games-header-mark");
  headerMark.append(gamepadIcon());
  if (headerCopy) headerCopy.prepend(headerMark);

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    headerMark.remove();
  };
}
