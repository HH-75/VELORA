import { updateSettings } from "../domain/settings.js";
import { requestConfirmation } from "../ui.js";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createSelect(id, labelText, value, options) {
  const field = createElement("div", "settings-field");
  const label = createElement("label", "", labelText);
  label.htmlFor = id;
  const select = document.createElement("select");
  select.className = "settings-input";
  select.id = id;
  select.name = id;
  for (const [optionValue, optionLabel] of options) {
    const option = createElement("option", "", optionLabel);
    option.value = optionValue;
    select.append(option);
  }
  select.value = String(value);
  field.append(label, select);
  return { field, select };
}

function setFeedback(feedback, message = "", isError = false) {
  feedback.textContent = message;
  feedback.hidden = !message;
  feedback.classList.toggle("state-error", isError);
  feedback.classList.toggle("state-success", Boolean(message) && !isError);
  feedback.setAttribute("role", isError ? "alert" : "status");
  feedback.setAttribute("aria-live", isError ? "assertive" : "polite");
}

function downloadData(backup) {
  const data = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(data);
  const link = createElement("a");
  link.href = url;
  link.download = "lifytrack-gegevens-" + new Date().toISOString().slice(0, 10) + ".json";
  link.hidden = true;
  try {
    document.body.append(link);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  } finally {
    link.remove();
  }
}

export function renderSettings(initialState, saveState, { parseImport, createBackup, saveImport, clearData }) {
  const content = document.querySelector("#page-content");
  if (!content) return;

  let state = initialState;
  const view = createElement("div", "settings-view");
  const feedback = createElement("p", "settings-feedback");
  feedback.hidden = true;
  feedback.setAttribute("role", "status");

  const render = (nextState = state, message = "", isError = false) => {
    state = nextState;
    const preferences = state.settings;

    const preferencePanel = createElement("section", "settings-panel");
    preferencePanel.setAttribute("aria-labelledby", "settings-preferences-heading");
    const preferenceHeader = createElement("div", "settings-panel-heading");
    const preferenceMark = createElement("span", "settings-panel-mark", "⚙");
    preferenceMark.setAttribute("aria-hidden", "true");
    const preferenceCopy = createElement("div", "settings-panel-copy");
    preferenceCopy.append(
      createElement("p", "eyebrow", "PERSOONLIJK"),
      createElement("h2", "task-panel-title", "Voorkeuren"),
      createElement("p", "settings-panel-description", "Kies hoe datums, tijden en planning in LifyTrack worden weergegeven.")
    );
    preferenceHeader.append(preferenceMark, preferenceCopy);
    const preferenceHeading = preferenceCopy.querySelector("h2");
    preferenceHeading.id = "settings-preferences-heading";
    const form = createElement("form", "settings-form");
    form.noValidate = true;

    const dateFormat = createSelect("settings-date-format", "Datumnotatie", preferences.dateFormat, [
      ["DD/MM/YYYY", "DD/MM/JJJJ"],
      ["YYYY-MM-DD", "JJJJ-MM-DD"]
    ]);
    const timeFormat = createSelect("settings-time-format", "Tijdnotatie", preferences.timeFormat, [
      ["24h", "24-uursnotatie"],
      ["12h", "12-uursnotatie"]
    ]);
    const weekStart = createSelect("settings-week-start", "Eerste dag van de kalenderweek", preferences.firstDayOfWeek, [
      ["1", "Maandag"],
      ["0", "Zondag"]
    ]);
    const density = createSelect("settings-density", "Weergavedichtheid", preferences.density, [
      ["comfortable", "Ruim"],
      ["compact", "Compact"]
    ]);
    weekStart.field.append(createElement("small", "settings-field-help", "Dit beïnvloedt de weekweergave bij Taken & Planning."));
    density.field.append(createElement("small", "settings-field-help", "De compacte stand vermindert de ruimte tussen onderdelen."));
    const actions = createElement("div", "settings-actions");
    const saveButton = createElement("button", "task-button task-button-primary", "Voorkeuren bewaren");
    saveButton.type = "submit";
    actions.append(saveButton);
    form.append(dateFormat.field, timeFormat.field, weekStart.field, density.field, actions);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        const nextState = updateSettings(state, {
          dateFormat: dateFormat.select.value,
          timeFormat: timeFormat.select.value,
          firstDayOfWeek: weekStart.select.value,
          density: density.select.value
        });
        saveState(nextState);
        document.documentElement.dataset.density = nextState.settings.density;
        render(nextState, "Voorkeuren opgeslagen.");
      } catch (error) {
        setFeedback(feedback, error.message || "De voorkeuren konden niet worden opgeslagen.", true);
      }
    });
    preferencePanel.append(preferenceHeader, form);

    const dataPanel = createElement("section", "settings-panel");
    dataPanel.setAttribute("aria-labelledby", "settings-data-heading");
    const dataHeader = createElement("div", "settings-panel-heading");
    const dataMark = createElement("span", "settings-panel-mark settings-panel-mark-data", "↕");
    dataMark.setAttribute("aria-hidden", "true");
    const dataCopy = createElement("div", "settings-panel-copy");
    dataCopy.append(
      createElement("p", "eyebrow", "BACK-UP"),
      createElement("h2", "task-panel-title", "Lokale gegevens"),
      createElement("p", "settings-panel-description", "Je gegevens blijven in deze browser. Een volledige reservekopie bevat je productiviteitsgegevens en de records van Memory Game, Reaction Challenge en Daily Puzzle. Oudere productiviteitsback-ups blijven importeerbaar; daarbij blijven je huidige Mini Games-records ongewijzigd.")
    );
    dataHeader.append(dataMark, dataCopy);
    const dataHeading = dataCopy.querySelector("h2");
    dataHeading.id = "settings-data-heading";
    const dataActions = createElement("div", "settings-data-actions");
    const exportButton = createElement("button", "task-button task-button-secondary", "Gegevens exporteren");
    exportButton.type = "button";
    exportButton.addEventListener("click", () => {
      try {
        if (typeof createBackup !== "function") throw new Error("Back-ups maken is momenteel niet beschikbaar.");
        downloadData(createBackup());
        setFeedback(feedback, "Reservekopie gedownload.");
      } catch (error) {
        setFeedback(feedback, error.message || "De reservekopie kon niet worden gedownload.", true);
      }
    });

    const importField = createElement("div", "settings-import-field");
    const importLabel = createElement("label", "task-button task-button-secondary", "Gegevens importeren");
    const importInput = createElement("input", "settings-file-input");
    importInput.type = "file";
    importInput.id = "settings-import-file";
    importInput.accept = "application/json,.json";
    importInput.setAttribute("aria-label", "Kies een LifyTrack JSON-bestand om te importeren");
    importInput.addEventListener("change", async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      try {
        if (typeof parseImport !== "function") throw new Error("Importeren is momenteel niet beschikbaar.");
        const imported = parseImport(await file.text());
        const confirmed = await requestConfirmation({
          title: "Bestaande gegevens vervangen?",
          message: imported.miniGames
            ? "Deze volledige reservekopie vervangt je productiviteitsgegevens en alle drie je Mini Games-records. Exporteer eerst een reservekopie als je huidige gegevens wilt bewaren."
            : "Deze oudere reservekopie vervangt je productiviteitsgegevens. Je huidige Mini Games-records blijven behouden. Exporteer eerst een reservekopie als je huidige gegevens wilt bewaren.",
          confirmLabel: "Gegevens vervangen"
        });
        if (!confirmed) return;
        if (typeof saveImport !== "function") throw new Error("Importeren is momenteel niet beschikbaar.");
        const importedState = saveImport(imported);
        document.documentElement.dataset.density = importedState.settings.density;
        render(
          importedState,
          imported.miniGames
            ? "Volledige LifyTrack-reservekopie geïmporteerd."
            : "Productiviteitsgegevens geïmporteerd; je Mini Games-records zijn behouden."
        );
      } catch (error) {
        setFeedback(feedback, error.message || "De gegevens konden niet worden geïmporteerd.", true);
      } finally {
        importInput.value = "";
      }
    });
    importLabel.append(importInput);

    const clearButton = createElement("button", "task-button task-button-danger", "Alle gegevens wissen");
    clearButton.type = "button";
    clearButton.addEventListener("click", async () => {
      const confirmed = await requestConfirmation({
        title: "Alle lokale gegevens wissen?",
        message: "Dit verwijdert taken, notities, financiële gegevens, doelen, instellingen en Mini Games-records uit LifyTrack in deze browser. Deze actie kan niet ongedaan worden gemaakt.",
        confirmLabel: "Alles wissen"
      });
      if (!confirmed) return;
      try {
        if (typeof clearData !== "function") throw new Error("Gegevens wissen is momenteel niet beschikbaar.");
        const result = clearData();
        document.documentElement.dataset.density = result.state.settings.density;
        render(
          result.state,
          result.cleanupError?.message || "Alle lokale LifyTrack-gegevens zijn gewist.",
          Boolean(result.cleanupError)
        );
      } catch (error) {
        setFeedback(feedback, error.message || "De gegevens konden niet volledig worden gewist.", true);
      }
    });
    dataActions.append(exportButton, importLabel, clearButton);
    dataPanel.append(dataHeader, dataActions);

    view.replaceChildren(feedback, preferencePanel, dataPanel);
    setFeedback(feedback, message, isError);
  };

  render();
  content.setAttribute("aria-busy", "false");
  content.replaceChildren(view);
}
