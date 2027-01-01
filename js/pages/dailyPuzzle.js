import {
  createDailyProgress,
  ensureDailyProgress,
  getDailyPuzzle,
  getDailyPuzzleById,
  getDailyPuzzleStatistics,
  getLocalDateKey,
  recordDailyCompletion,
  revealDailySolution,
  submitDailyAnswer,
  useDailyHint
} from "../domain/dailyPuzzle.js";
import { createDailyPuzzleProgressWriter } from "../dailyPuzzleStorage.js";

function element(tag, className = "", text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function metric(label, value) {
  const card = element("div", "mini-game-metric");
  card.append(element("span", "mini-game-metric-label", label), value);
  return card;
}

export function renderDailyPuzzle(container, storage) {
  let records = null;
  let writer = null;
  let recordsMessage = "";
  try {
    records = storage.load();
    writer = createDailyPuzzleProgressWriter(storage, records);
  } catch (error) {
    recordsMessage = error instanceof Error ? error.message : "Je puzzelvoortgang is niet beschikbaar.";
  }

  let dateKey = getLocalDateKey();
  let progress = records
    ? ensureDailyProgress(records, dateKey).today
    : createDailyProgress(dateKey);
  let puzzle = getDailyPuzzleById(progress.puzzleId) ?? getDailyPuzzle(dateKey);
  let feedbackText = "";
  let midnightTimeoutId = null;

  const panel = element("section", "daily-puzzle-panel");
  panel.setAttribute("aria-labelledby", "daily-puzzle-title");
  const heading = element("div", "mini-game-screen-heading");
  const title = element("h2", "", "Daily Puzzle");
  title.id = "daily-puzzle-title";
  const dateLabel = element("time", "daily-puzzle-date", `Puzzel van ${dateKey}`);
  dateLabel.dateTime = dateKey;
  heading.append(title, dateLabel);
  const category = element("span", "daily-puzzle-category");
  const prompt = element("p", "daily-puzzle-prompt");
  const metrics = element("div", "mini-game-metrics daily-puzzle-metrics");
  const attemptsValue = element("output", "", "0");
  attemptsValue.setAttribute("aria-label", "Ingezonden antwoorden");
  const hintsValue = element("output", "", "2");
  hintsValue.setAttribute("aria-label", "Resterende hints");
  metrics.append(metric("Pogingen", attemptsValue), metric("Hints over", hintsValue));

  const answerForm = element("form", "daily-puzzle-answer");
  answerForm.noValidate = true;
  const answerLabel = element("label", "", "Jouw antwoord");
  answerLabel.htmlFor = "daily-puzzle-answer-input";
  const answerInput = element("input", "form-input");
  answerInput.id = "daily-puzzle-answer-input";
  answerInput.name = "answer";
  answerInput.type = "text";
  answerInput.autocomplete = "off";
  answerInput.required = true;
  answerInput.setAttribute("aria-describedby", "daily-puzzle-feedback");
  const submitButton = element("button", "memory-new-game", "Controleer antwoord");
  submitButton.type = "submit";
  answerForm.append(answerLabel, answerInput, submitButton);

  const actions = element("div", "daily-puzzle-actions");
  const hintButton = element("button", "mini-game-secondary-button", "Geef een hint");
  hintButton.type = "button";
  const giveUpButton = element("button", "mini-game-secondary-button", "Toon de oplossing");
  giveUpButton.type = "button";
  actions.append(hintButton, giveUpButton);
  const hintList = element("ul", "daily-puzzle-hints");
  const feedback = element("p", "daily-puzzle-feedback");
  feedback.id = "daily-puzzle-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const solution = element("p", "daily-puzzle-solution");
  solution.setAttribute("role", "status");
  solution.tabIndex = -1;
  solution.hidden = true;

  const stats = element("section", "daily-puzzle-stats");
  stats.setAttribute("aria-label", "Jouw dagelijkse puzzelstatistieken");
  const completedValue = element("output", "", "—");
  const streakValue = element("output", "", "—");
  const longestValue = element("output", "", "—");
  const correctValue = element("output", "", "—");
  stats.append(
    metric("Voltooide dagen", completedValue),
    metric("Huidige reeks", streakValue),
    metric("Langste reeks", longestValue),
    metric("Correct opgelost", correctValue)
  );
  const notice = element("div", "mini-game-storage-notice");
  notice.setAttribute("role", "alert");
  notice.hidden = true;
  const noticeText = element("span");
  const retryButton = element("button", "mini-game-secondary-button", "Opnieuw proberen");
  retryButton.type = "button";
  retryButton.hidden = true;
  notice.append(noticeText, retryButton);

  panel.append(heading, category, prompt, metrics, answerForm, actions, hintList, feedback, solution, stats, notice);
  container.replaceChildren(panel);

  const persist = (nextRecords) => {
    if (!writer) return false;
    const result = writer.save(nextRecords);
    records = writer.records;
    recordsMessage = result.error
      ? `${result.error.message} De wijziging is niet opgeslagen; vernieuwen herstelt de laatst opgeslagen voortgang.`
      : "";
    return result.saved;
  };

  const persistProgress = (completed = false) => {
    if (!records) return;
    const nextRecords = completed
      ? recordDailyCompletion(records, progress)
      : { ...records, today: progress };
    persist(nextRecords);
  };

  const updateView = () => {
    dateLabel.textContent = `Puzzel van ${dateKey}`;
    dateLabel.dateTime = dateKey;
    category.textContent = puzzle.type;
    prompt.textContent = puzzle.prompt;
    attemptsValue.textContent = String(progress.attempts);
    hintsValue.textContent = String(Math.max(0, puzzle.hints.length - progress.hintsUsed));
    answerInput.disabled = !writer || progress.status !== "playing";
    submitButton.disabled = !writer || progress.status !== "playing";
    hintButton.disabled = !writer || progress.status !== "playing" || progress.hintsUsed >= puzzle.hints.length;
    hintButton.hidden = progress.status !== "playing";
    giveUpButton.hidden = progress.status !== "playing";
    giveUpButton.disabled = !writer || progress.status !== "playing";
    answerForm.hidden = progress.status !== "playing";
    hintList.replaceChildren(...puzzle.hints.slice(0, progress.hintsUsed).map((hint, index) => {
      const item = element("li", "", `Hint ${index + 1}: ${hint}`);
      return item;
    }));
    solution.hidden = progress.status === "playing";
    if (progress.status === "solved") {
      feedback.textContent = feedbackText || "Goed opgelost! Je dagelijkse puzzel is voltooid.";
      solution.textContent = puzzle.solution;
    } else if (progress.status === "revealed") {
      feedback.textContent = feedbackText || "Je hebt de oplossing bekeken. De puzzel is voor vandaag voltooid.";
      solution.textContent = puzzle.solution;
    } else {
      feedback.textContent = feedbackText || (progress.attempts > 0
        ? "Je hebt al antwoorden geprobeerd. Je kunt verdergaan."
        : "Los de puzzel op of gebruik een van je hints.");
    }

    const dailyStats = records ? getDailyPuzzleStatistics(records, dateKey) : null;
    completedValue.textContent = dailyStats ? String(dailyStats.completedPuzzles) : "—";
    streakValue.textContent = dailyStats ? `${dailyStats.currentStreak} dagen` : "—";
    longestValue.textContent = dailyStats ? `${dailyStats.longestStreak} dagen` : "—";
    correctValue.textContent = dailyStats ? String(dailyStats.correctAnswers) : "—";
    noticeText.textContent = recordsMessage;
    retryButton.hidden = !writer?.hasPendingSave;
    notice.hidden = !recordsMessage;
  };

  const updateForNewLocalDay = () => {
    const nextDateKey = getLocalDateKey();
    if (nextDateKey !== dateKey) {
      dateKey = nextDateKey;
      feedbackText = "";
      if (records) {
        const nextRecords = ensureDailyProgress(records, dateKey);
        progress = nextRecords.today;
        puzzle = getDailyPuzzleById(progress.puzzleId) ?? getDailyPuzzle(dateKey);
        if (nextRecords !== records) persist(nextRecords);
      } else {
        progress = createDailyProgress(dateKey);
        puzzle = getDailyPuzzleById(progress.puzzleId) ?? getDailyPuzzle(dateKey);
      }
      answerInput.value = "";
      updateView();
    }
    scheduleDayChange();
  };

  function scheduleDayChange() {
    if (midnightTimeoutId !== null) window.clearTimeout(midnightTimeoutId);
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnightTimeoutId = window.setTimeout(
      updateForNewLocalDay,
      Math.max(1000, nextMidnight.getTime() - now.getTime() + 20)
    );
  }

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (progress.status !== "playing") return;
    const result = submitDailyAnswer(progress, puzzle, answerInput.value);
    progress = result.progress;
    feedbackText = result.correct
      ? "Goed opgelost! Je dagelijkse puzzel is voltooid."
      : "Dat is nog niet juist. Probeer het opnieuw of gebruik een hint.";
    answerInput.value = "";
    if (result.correct) {
      persistProgress(true);
      solution.textContent = puzzle.solution;
    } else {
      persistProgress();
    }
    updateView();
    if (result.correct) solution.focus();
    else answerInput.focus();
  });

  hintButton.addEventListener("click", () => {
    const result = useDailyHint(progress, puzzle);
    if (!result.hint) {
      feedbackText = "Je hebt geen hints meer voor vandaag.";
      updateView();
      return;
    }
    progress = result.progress;
    feedbackText = result.hint;
    persistProgress();
    updateView();
  });

  giveUpButton.addEventListener("click", () => {
    if (progress.status !== "playing") return;
    progress = revealDailySolution(progress, puzzle);
    feedbackText = "Je hebt opgegeven. De oplossing staat hieronder.";
    persistProgress(true);
    updateView();
    solution.focus();
  });

  retryButton.addEventListener("click", () => {
    if (!writer) return;
    const result = writer.retry();
    records = writer.records;
    if (result.saved) {
      const nextRecords = ensureDailyProgress(records, dateKey);
      progress = nextRecords.today;
      puzzle = getDailyPuzzleById(progress.puzzleId) ?? getDailyPuzzle(dateKey);
      feedbackText = "Je puzzelvoortgang is opgeslagen.";
      recordsMessage = "";
      if (nextRecords !== records) persist(nextRecords);
    } else {
      recordsMessage = `${result.error.message} De wijziging is niet opgeslagen; vernieuwen herstelt de laatst opgeslagen voortgang.`;
    }
    updateView();
  });

  if (records) {
    const nextRecords = ensureDailyProgress(records, dateKey);
    progress = nextRecords.today;
    if (nextRecords !== records) persist(nextRecords);
  }
  updateView();
  scheduleDayChange();

  return () => {
    if (midnightTimeoutId !== null) window.clearTimeout(midnightTimeoutId);
  };
}
