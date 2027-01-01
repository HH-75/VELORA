import {
  createReactionSession,
  getReactionDelayMs,
  getReactionSessionResults,
  recordReactionSession,
  showReactionSignal,
  startReactionAttempt,
  submitReactionClick
} from "../domain/reactionChallenge.js";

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

function formatReactionTime(value) {
  return value === null ? "—" : `${value} ms`;
}

export function renderReactionChallenge(container, storage) {
  let records = null;
  let recordsMessage = "";
  try {
    records = storage.load();
  } catch (error) {
    recordsMessage = error instanceof Error ? error.message : "Je reactieresultaten zijn niet beschikbaar.";
  }

  let session = createReactionSession();
  let timeoutId = null;
  let lastAttemptMessage = "Druk op start en wacht tot het vlak groen wordt.";
  let sessionSaveAttempted = false;

  const panel = element("section", "reaction-game-panel");
  panel.setAttribute("aria-labelledby", "reaction-game-title");
  const heading = element("div", "mini-game-screen-heading");
  const title = element("h2", "", "Reaction Challenge");
  title.id = "reaction-game-title";
  heading.append(title, element("p", "", "Klik pas zodra het signaal verschijnt. Een valse start telt als poging."));

  const sessionMetrics = element("div", "mini-game-metrics");
  const attemptValue = element("output", "", `0 / 5`);
  attemptValue.setAttribute("aria-label", "Pogingen in deze sessie");
  const falseStartValue = element("output", "", "0");
  falseStartValue.setAttribute("aria-label", "Valse starts in deze sessie");
  sessionMetrics.append(
    metric("Pogingen", attemptValue),
    metric("Valse starts", falseStartValue)
  );

  const stage = element("button", "reaction-stage is-ready");
  stage.type = "button";
  stage.setAttribute("aria-live", "polite");
  stage.setAttribute("aria-label", "Reactievlak. Wacht tot het signaal verschijnt.");
  const stageLabel = element("span", "reaction-stage-label", "Klaar voor je eerste poging?");
  const stagePrompt = element("span", "reaction-stage-prompt", "Druk op Start om te beginnen.");
  stage.append(stageLabel, stagePrompt);
  const feedback = element("p", "reaction-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.textContent = lastAttemptMessage;

  const action = element("button", "memory-new-game reaction-action", "Start eerste poging");
  action.type = "button";

  const results = element("section", "reaction-results");
  results.setAttribute("aria-labelledby", "reaction-results-title");
  results.hidden = true;
  const resultsTitle = element("h3", "", "Sessie afgerond");
  resultsTitle.id = "reaction-results-title";
  const resultsSummary = element("p", "reaction-results-summary");
  const resultsMetrics = element("div", "mini-game-metrics");
  const resultBest = element("output", "", "—");
  const resultAverage = element("output", "", "—");
  const resultFalseStarts = element("output", "", "—");
  resultsMetrics.append(
    metric("Beste reactie", resultBest),
    metric("Gemiddelde reactie", resultAverage),
    metric("Valse starts", resultFalseStarts)
  );
  const playAgain = element("button", "memory-new-game", "Speel opnieuw");
  playAgain.type = "button";
  results.append(resultsTitle, resultsSummary, resultsMetrics, playAgain);

  const savedStats = element("section", "reaction-saved-stats");
  savedStats.setAttribute("aria-label", "Opgeslagen reactiestatistieken");
  const savedBest = element("output", "", "—");
  const savedBestSession = element("output", "", "—");
  const savedAverage = element("output", "", "—");
  const savedSessions = element("output", "", "—");
  savedStats.append(
    metric("Persoonlijk record", savedBest),
    metric("Beste sessiegemiddelde", savedBestSession),
    metric("Gemiddelde reactie", savedAverage),
    metric("Voltooide sessies", savedSessions)
  );
  const notice = element("p", "mini-game-storage-notice");
  notice.setAttribute("role", "alert");
  notice.hidden = true;
  panel.append(heading, sessionMetrics, stage, feedback, action, results, savedStats, notice);
  container.replaceChildren(panel);

  const updateView = () => {
    attemptValue.textContent = `${session.attempts} / 5`;
    falseStartValue.textContent = String(session.falseStarts);
    stage.className = `reaction-stage is-${session.status}`;
    stage.disabled = !["waiting", "signal"].includes(session.status);
    if (session.status === "waiting") {
      stageLabel.textContent = "Wacht op het signaal";
      stagePrompt.textContent = "Klik nog niet";
      stage.setAttribute("aria-label", "Wacht op het signaal. Klik nog niet.");
    } else if (session.status === "signal") {
      stageLabel.textContent = "NU!";
      stagePrompt.textContent = "Klik zo snel mogelijk";
      stage.setAttribute("aria-label", "Het signaal is verschenen. Klik nu.");
    } else if (session.status === "ready") {
      stageLabel.textContent = "Klaar voor je eerste poging?";
      stagePrompt.textContent = "Druk op Start om te beginnen.";
      stage.setAttribute("aria-label", "Reactievlak. Start de eerste poging wanneer je klaar bent.");
    } else if (session.status === "complete") {
      stageLabel.textContent = "Sessie afgerond";
      stagePrompt.textContent = "Bekijk hieronder je resultaten.";
      stage.setAttribute("aria-label", "De reactiesessie is afgerond.");
    } else {
      stageLabel.textContent = "Poging geregistreerd";
      stagePrompt.textContent = "Start de volgende poging.";
      stage.setAttribute("aria-label", "Poging geregistreerd. Start de volgende poging.");
    }

    action.hidden = !["ready", "feedback"].includes(session.status);
    action.textContent = session.status === "feedback" ? "Volgende poging" : "Start eerste poging";
    results.hidden = session.status !== "complete";
    if (session.status === "complete") {
      const result = getReactionSessionResults(session);
      resultsSummary.textContent = result.successfulAttempts > 0
        ? `Je voltooide ${result.successfulAttempts} geldige reactie${result.successfulAttempts === 1 ? "" : "s"} en had ${result.falseStarts} valse start${result.falseStarts === 1 ? "" : "s"}.`
        : "Deze sessie had alleen valse starts. Probeer het opnieuw wanneer je er klaar voor bent.";
      resultBest.textContent = formatReactionTime(result.bestReactionMs);
      resultAverage.textContent = formatReactionTime(result.averageReactionMs);
      resultFalseStarts.textContent = String(result.falseStarts);
    }

    savedBest.textContent = records ? formatReactionTime(records.bestReactionMs) : "—";
    savedBestSession.textContent = records
      ? formatReactionTime(records.bestSessionAverageMs)
      : "—";
    savedAverage.textContent = records && records.successfulReactions > 0
      ? formatReactionTime(Math.round(records.totalReactionMs / records.successfulReactions))
      : "—";
    savedSessions.textContent = records ? String(records.sessionsPlayed) : "—";
    notice.textContent = recordsMessage;
    notice.hidden = !recordsMessage;
    feedback.textContent = lastAttemptMessage;
  };

  const persistCompletedSession = () => {
    if (sessionSaveAttempted) return;
    sessionSaveAttempted = true;
    if (!records) {
      recordsMessage = recordsMessage || "De sessie is afgerond, maar je persoonlijke records zijn niet beschikbaar.";
      return;
    }
    try {
      const nextRecords = recordReactionSession(records, session);
      storage.save(nextRecords);
      records = nextRecords;
      recordsMessage = "";
    } catch (error) {
      recordsMessage = error instanceof Error ? error.message : "Je reactieresultaten konden niet worden opgeslagen.";
    }
  };

  const startAttempt = () => {
    if (!["ready", "feedback"].includes(session.status)) return;
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    session = startReactionAttempt(session, getReactionDelayMs());
    lastAttemptMessage = "Kijk naar het vlak en wacht op het signaal.";
    updateView();
    timeoutId = window.setTimeout(() => {
      timeoutId = null;
      session = showReactionSignal(session, performance.now());
      updateView();
      stage.focus();
    }, session.delayMs);
    stage.focus();
  };

  const handleStageClick = () => {
    const previousStatus = session.status;
    if (previousStatus === "waiting" && timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    session = submitReactionClick(session, performance.now());
    if (previousStatus === "waiting") {
      lastAttemptMessage = "Valse start — deze poging is verbruikt. Wacht bij de volgende poging op het signaal.";
    } else if (previousStatus === "signal") {
      lastAttemptMessage = `Reactietijd: ${session.reactionTimes.at(-1)} ms.`;
    }
    if (session.status === "complete") persistCompletedSession();
    updateView();
    (session.status === "complete" ? playAgain : action).focus();
  };

  const startNewSession = () => {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    session = createReactionSession();
    sessionSaveAttempted = false;
    lastAttemptMessage = "Druk op start en wacht tot het vlak groen wordt.";
    updateView();
    action.focus();
  };

  stage.addEventListener("click", handleStageClick);
  action.addEventListener("click", startAttempt);
  playAgain.addEventListener("click", startNewSession);
  updateView();

  return () => {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  };
}
