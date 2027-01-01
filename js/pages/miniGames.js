import { getLocalDateKey, getDailyPuzzleStatistics } from "../domain/dailyPuzzle.js";
import { renderDailyPuzzle } from "./dailyPuzzle.js";
import { renderMemoryGame } from "./memoryGame.js";
import { renderReactionChallenge } from "./reactionChallenge.js";

const GAME_CARDS = [
  {
    id: "memory",
    title: "Brain Break",
    subtitle: "Memory Game",
    description: "Vind alle gelijke kaartjes en train je geheugen.",
    icon: "icon-memory-game",
    renderer: renderMemoryGame
  },
  {
    id: "reaction",
    title: "Reaction Challenge",
    subtitle: "Test je reactiesnelheid",
    description: "Klik zo snel mogelijk wanneer het signaal verschijnt.",
    icon: "icon-reaction-game",
    renderer: renderReactionChallenge
  },
  {
    id: "dailyPuzzle",
    title: "Daily Puzzle",
    subtitle: "Los elke dag een korte puzzel op",
    description: "Train je logica en houd je brein scherp.",
    icon: "icon-daily-puzzle",
    renderer: renderDailyPuzzle
  }
];

function element(tag, className = "", text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(symbolId, className = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${symbolId}`);
  svg.append(use);
  return svg;
}

function readGameData(gameStorage) {
  const result = {};
  const errors = [];
  for (const game of GAME_CARDS) {
    try {
      result[game.id] = gameStorage[game.id].load();
    } catch (error) {
      result[game.id] = null;
      errors.push(error instanceof Error ? error.message : `De gegevens voor ${game.title} zijn niet beschikbaar.`);
    }
  }
  return { records: result, errors };
}

function createGameCard(game, onPlay) {
  const card = element("article", `mini-game-card mini-game-card-${game.id}`);
  const badge = element("span", "mini-game-availability", "Beschikbaar");
  const illustration = element("div", "mini-game-illustration");
  illustration.append(icon(game.icon));
  const title = element("h2", "mini-game-card-title", game.title);
  const subtitle = element("p", "mini-game-card-subtitle", game.subtitle);
  const description = element("p", "mini-game-card-description", game.description);
  const playButton = element("button", "mini-game-play-button");
  playButton.type = "button";
  playButton.dataset.game = game.id;
  playButton.append(icon("icon-mini-games", "mini-game-play-icon"), document.createTextNode("Speel nu"));
  playButton.addEventListener("click", () => onPlay(game));
  card.append(badge, illustration, title, subtitle, description, playButton);
  return card;
}

function createStatCard(iconId, label, value, className = "") {
  const card = element("div", `mini-games-stat${className ? ` ${className}` : ""}`);
  card.append(icon(iconId, "mini-games-stat-icon"));
  const copy = element("div", "mini-games-stat-copy");
  copy.append(element("span", "mini-games-stat-label", label), element("strong", "", value));
  card.append(copy);
  return card;
}

export function renderMiniGames(gameStorage) {
  const content = document.querySelector("#page-content");
  if (!content) return;

  const root = element("div", "mini-games-root");
  let cleanupCurrentGame = () => {};
  let selectedGameId = null;
  const headerCopy = document.querySelector(".page-header .header-copy");
  const headerMark = element("span", "mini-games-header-mark");
  headerMark.append(icon("icon-mini-games"));
  if (headerCopy) headerCopy.prepend(headerMark);

  const renderOverview = () => {
    const { records, errors } = readGameData(gameStorage);
    const overview = element("div", "mini-games-overview");
    const cardGrid = element("div", "mini-games-card-grid");
    GAME_CARDS.forEach((game) => cardGrid.append(createGameCard(game, openGame)));

    const statistics = element("section", "mini-games-statistics");
    statistics.setAttribute("aria-labelledby", "mini-games-statistics-title");
    const statisticsTitle = element("h2", "mini-games-statistics-title");
    statisticsTitle.id = "mini-games-statistics-title";
    const statisticsIcon = element("span", "", "▥");
    statisticsIcon.setAttribute("aria-hidden", "true");
    statisticsTitle.append(statisticsIcon, document.createTextNode("Jouw Game Statistieken"));
    const statisticsGrid = element("div", "mini-games-statistics-grid");
    const memoryRecords = records.memory;
    const reactionRecords = records.reaction;
    const dailyStats = records.dailyPuzzle
      ? getDailyPuzzleStatistics(records.dailyPuzzle, getLocalDateKey())
      : null;
    statisticsGrid.append(
      createStatCard(
        "icon-mini-games",
        "Voltooide Memory-spellen",
        memoryRecords ? String(memoryRecords.gamesPlayed) : "—"
      ),
      createStatCard(
        "icon-reaction-game",
        "Beste reactietijd",
        reactionRecords?.bestReactionMs === null || !reactionRecords
          ? "—"
          : `${reactionRecords.bestReactionMs} ms`
      ),
      createStatCard(
        "icon-daily-puzzle",
        "Huidige puzzelreeks",
        dailyStats ? `${dailyStats.currentStreak} dagen` : "—"
      )
    );
    statistics.append(statisticsTitle, statisticsGrid);
    overview.append(cardGrid, statistics);
    if (errors.length > 0) {
      const notice = element("p", "mini-game-storage-notice", errors.join(" "));
      notice.setAttribute("role", "alert");
      overview.append(notice);
    }
    root.replaceChildren(overview);
    if (selectedGameId) {
      root.querySelector(`[data-game="${selectedGameId}"]`)?.focus();
      selectedGameId = null;
    }
  };

  function openGame(game) {
    cleanupCurrentGame();
    selectedGameId = game.id;
    const screen = element("section", "mini-game-screen");
    const backButton = element("button", "mini-game-back", "←  Overzicht");
    backButton.type = "button";
    backButton.addEventListener("click", () => {
      cleanupCurrentGame();
      cleanupCurrentGame = () => {};
      renderOverview();
    });
    const playArea = element("div", "mini-game-play-area");
    screen.append(backButton, playArea);
    root.replaceChildren(screen);
    cleanupCurrentGame = game.renderer(playArea, gameStorage[game.id]) || (() => {});
    backButton.focus();
  }

  content.replaceChildren(root);
  content.setAttribute("aria-busy", "false");
  renderOverview();

  return () => {
    cleanupCurrentGame();
    headerMark.remove();
  };
}
