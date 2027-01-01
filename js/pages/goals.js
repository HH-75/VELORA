import { formatLocalDate } from "../domain/dates.js";
import { formatEuro } from "../domain/finances.js";
import { addGoalSavings, createGoal, deleteGoal, getGoalProgress, getGoalSavingsBalanceCents, GOAL_CATEGORIES, GOAL_ICONS, isEuroSavingsGoal, normalizeGoalSavingsTransactionInput, updateGoal, withdrawGoalSavings } from "../domain/goals.js";
import { requestConfirmation } from "../ui.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const CATEGORY_LABELS = { personal: "Persoonlijk", study: "Studie", financial: "Financieel", health: "Gezondheid" };
const ICON_LABELS = { target: "Doel", finance: "Financiën", health: "Gezondheid", study: "Studie", travel: "Reis", reading: "Lezen" };
const ICON_PATHS = { target: ["M12 21a9 9 0 1 1 9-9", "M12 16a4 4 0 1 1 4-4", "M12 12 21 3", "M16 3h5v5"], finance: ["M4 6h16v14H4z", "M4 10h16", "M8 15h3"], health: ["M3 9h4l2-4 4 10 2-6h6"], study: ["M3 9l9-5 9 5-9 5-9-5Z", "M7 11v5c3 2 7 2 10 0v-5"], travel: ["M3 12h18", "M12 3v18", "m5 5-3 3m5-3 3 3m-6 8-3-3m9 3 3-3"], reading: ["M4 5c3-2 6-1 8 1v14c-2-2-5-3-8-1z", "M20 5c-3-2-6-1-8 1v14c2-2 5-3 8-1z"] };

function el(tag, className = "", text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
function icon(name, className = "") { const svg = document.createElementNS(SVG_NS, "svg"); svg.setAttribute("class", className); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); for (const data of ICON_PATHS[name] ?? ICON_PATHS.target) { const path = document.createElementNS(SVG_NS, "path"); path.setAttribute("d", data); svg.append(path); } return svg; }
function button(label, className, onClick) { const node = el("button", className, label); node.type = "button"; node.addEventListener("click", onClick); return node; }
function formatValue(value, unit) { return `${new Intl.NumberFormat("nl-BE", { maximumFractionDigits: 2 }).format(value)}${unit ? ` ${unit}` : ""}`; }
function goalStatus(goal) { const progress = getGoalProgress(goal); return progress.percentage === 100 ? "completed" : goal.status === "paused" ? "paused" : "active"; }
function statusLabel(status) { return { completed: "Voltooid", active: "In uitvoering", paused: "Gepauzeerd" }[status]; }

function makeSearchToolbar(onSearch) { const toolbar = el("div", "goals-header-toolbar"); const search = el("label", "goals-search"); search.append(icon("target", "goals-search-icon")); const input = el("input", "goals-search-input"); input.type = "search"; input.placeholder = "Zoeken in doelen..."; input.setAttribute("aria-label", "Zoeken in doelen"); input.addEventListener("input", () => onSearch(input.value)); search.append(input); const notification = button("", "goals-header-icon", () => alert("Je doelen zijn up-to-date.")); notification.setAttribute("aria-label", "Meldingen"); notification.append(icon("target")); const profile = el("span", "goals-profile", "L"); profile.setAttribute("aria-label", "Profiel niet ingesteld"); toolbar.append(search, notification, profile); return toolbar; }

function createField(label, id, type, value, options = {}) { const wrap = el("div", "goal-field"); const labelRow = el("div", "goal-field-label"); const labelNode = el("label", "", label); labelNode.htmlFor = id; labelRow.append(labelNode, el("span", "goal-field-optional", options.optional ? "Optioneel" : "Verplicht")); const input = el("input", "goal-input"); input.type = type; input.id = id; input.name = id; input.value = value ?? ""; input.placeholder = options.placeholder ?? ""; if (type === "number") { input.min = "0"; input.step = "any"; input.inputMode = "decimal"; } wrap.append(labelRow, input); if (options.helper) wrap.append(el("small", "goal-field-helper", options.helper)); return { wrap, input }; }
function createChoiceField(label, name, value, options, iconMode = false) { const wrap = el("fieldset", "goal-choice-field"); wrap.append(el("legend", "goal-field-label", label)); const choices = el("div", iconMode ? "goal-choice-grid goal-icon-grid" : "goal-choice-grid"); const inputs = []; for (const [optionValue, optionLabel] of options) { const choice = el("label", `goal-choice ${iconMode ? "goal-icon-choice" : ""}`); const input = el("input"); input.type = "radio"; input.name = name; input.value = optionValue; input.checked = optionValue === value; const content = el("span", "goal-choice-content"); if (iconMode) content.append(icon(optionValue, "goal-choice-svg")); else content.append(el("span", "goal-choice-symbol", optionLabel.slice(0, 1))); content.append(el("span", "goal-choice-label", optionLabel)); choice.append(input, content); choices.append(choice); inputs.push(input); } wrap.append(choices); return { wrap, inputs }; }

function createGoalEditor(goal, onSave) {
  const dialog = el("dialog", "goal-dialog"); dialog.setAttribute("aria-labelledby", "goal-dialog-title"); const form = el("form", "goal-form"); form.noValidate = true;
  form.append(el("h2", "goal-dialog-title", goal ? "Je doel aanpassen" : "Nieuw doel aanmaken"), el("p", "goal-dialog-intro", goal ? "Scherp je plan aan en houd je voortgang dichtbij." : "Een klein, duidelijk doel brengt je elke dag dichter bij wat belangrijk is."));
  const info = el("section", "goal-form-section"); info.append(el("h3", "goal-form-section-title", "Waar wil je naartoe?")); const title = createField("Titel", "goal-title", "text", goal?.title, { placeholder: "Bijvoorbeeld: Een nieuwe laptop sparen" }); const description = createField("Omschrijving", "goal-description", "text", goal?.description, { placeholder: "Wat wil je bereiken en waarom?", helper: "Een korte omschrijving helpt je focus te houden.", optional: true }); info.append(title.wrap, description.wrap); const category = createChoiceField("Categorie", "goal-category", goal?.category ?? "personal", GOAL_CATEGORIES.map((item) => [item, CATEGORY_LABELS[item]])); info.append(category.wrap);
  const progress = el("section", "goal-form-section"); progress.append(el("h3", "goal-form-section-title", "Maak je voortgang meetbaar"), el("p", "goal-section-helper", "Je huidige waarde laat zien waar je nu staat. De streefwaarde is waar je naartoe werkt.")); const valueFields = el("div", "goal-value-fields"); const current = createField("Waar sta je nu?", "goal-current", "number", goal?.currentValue ?? 0, { placeholder: "0", helper: "Je huidige waarde" }); const target = createField("Wat is je doel?", "goal-target", "number", goal?.targetValue ?? 0, { placeholder: "Bijvoorbeeld: 12", helper: "Bij 0 is er nog geen streefwaarde" }); valueFields.append(current.wrap, target.wrap); const unit = createField("Eenheid", "goal-unit", "text", goal?.unit, { placeholder: "bijvoorbeeld boeken, euro of keer", optional: true }); const preview = el("div", "goal-live-preview"); const updatePreview = () => { const currentValue = Number(current.input.value); const targetValue = Number(target.input.value); const percentage = targetValue > 0 && Number.isFinite(currentValue) ? Math.min(100, Math.round(currentValue / targetValue * 100)) : null; preview.textContent = percentage === null ? "Voortgang: nog niet ingesteld" : `Voortgang: ${percentage}%`; }; current.input.addEventListener("input", updatePreview); target.input.addEventListener("input", updatePreview); updatePreview(); progress.append(valueFields, unit.wrap, preview);
  const planning = el("section", "goal-form-section"); planning.append(el("h3", "goal-form-section-title", "Plan je volgende stap")); const date = createField("Deadline", "goal-date", "date", goal?.targetDate, { helper: "Belgische notatie: DD/MM/JJJJ", optional: true }); const status = createChoiceField("Status", "goal-status", goal?.status ?? "active", [["active", "In uitvoering"], ["paused", "Gepauzeerd"]]); planning.append(date.wrap, status.wrap);
  const visual = el("section", "goal-form-section"); visual.append(el("h3", "goal-form-section-title", "Geef je doel een eigen gezicht")); const goalIcon = createChoiceField("Pictogram", "goal-icon", goal?.icon ?? "target", GOAL_ICONS.map((item) => [item, ICON_LABELS[item]]), true); visual.append(goalIcon.wrap); form.append(info, progress, planning, visual);
  const feedback = el("p", "goal-form-feedback"); feedback.setAttribute("role", "alert"); feedback.hidden = true; const actions = el("div", "goal-form-actions"); const closeModal = () => { if (dialog.open) dialog.close(); dialog.remove(); }; const cancel = button("Annuleren", "task-button task-button-secondary", closeModal); cancel.type = "button"; const submit = el("button", "task-button task-button-primary", "Doel bewaren"); submit.type = "submit"; actions.append(cancel, submit); form.append(feedback, actions);
  form.addEventListener("submit", (event) => { event.preventDefault(); feedback.hidden = true; try { onSave({ title: title.input.value, description: description.input.value, category: category.inputs.find((input) => input.checked)?.value, currentValue: current.input.value, targetValue: target.input.value, unit: unit.input.value, targetDate: date.input.value, status: status.inputs.find((input) => input.checked)?.value, icon: goalIcon.inputs.find((input) => input.checked)?.value }); closeModal(); } catch (error) { feedback.textContent = error instanceof Error ? error.message : "Controleer je invoer en probeer opnieuw."; feedback.hidden = false; } });
  dialog.append(form); document.body.append(dialog); if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", ""); title.input.focus();
}

function summaryCard(label, value, tone, symbol) { const card = el("article", `goal-summary-card ${tone}`); const mark = el("span", "goal-summary-mark", symbol); mark.setAttribute("aria-hidden", "true"); card.append(mark, el("div", "goal-summary-copy", label), el("strong", "goal-summary-value", String(value))); return card; }
function createGoalSavingsDialog(goal, type, onSave) {
  const deposit = type === "deposit";
  const balanceCents = getGoalSavingsBalanceCents(goal);
  const dialog = el("dialog", "goal-dialog goal-money-dialog");
  dialog.setAttribute("aria-labelledby", "goal-transaction-title");
  const form = el("form", "goal-transaction-form");
  form.noValidate = true;
  const title = el("h2", "goal-dialog-title", deposit ? "Geld toevoegen" : "Geld opnemen");
  title.id = "goal-transaction-title";
  form.append(title, el("p", "goal-transaction-intro", `${goal.title} · Huidig spaarsaldo: ${formatEuro(balanceCents)}.`));

  const amountWrap = el("div", "goal-field");
  const amountLabel = el("label", "goal-field-label", "Bedrag in euro (€)");
  amountLabel.htmlFor = "goal-transaction-amount";
  const amount = el("input", "goal-input");
  amount.id = "goal-transaction-amount";
  amount.name = "amount";
  amount.type = "text";
  amount.inputMode = "decimal";
  amount.autocomplete = "off";
  amount.required = true;
  amount.placeholder = "Bijvoorbeeld 25,00";
  amountWrap.append(amountLabel, amount);

  const descriptionWrap = el("div", "goal-field");
  const descriptionLabel = el("label", "goal-field-label", "Omschrijving (optioneel)");
  descriptionLabel.htmlFor = "goal-transaction-description";
  const description = el("input", "goal-input");
  description.id = "goal-transaction-description";
  description.name = "description";
  description.type = "text";
  description.maxLength = 200;
  description.placeholder = "Optioneel";
  descriptionWrap.append(descriptionLabel, description);
  form.append(amountWrap, descriptionWrap);

  const feedback = el("p", "goal-form-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;
  const actions = el("div", "goal-transaction-actions");
  const cancel = button("Annuleren", "task-button task-button-secondary", () => dialog.close());
  cancel.type = "button";
  const submit = el("button", "task-button task-button-primary", deposit ? "Bevestig toevoeging" : "Bevestig opname");
  submit.type = "submit";
  actions.append(cancel, submit);
  form.append(feedback, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    feedback.hidden = true;
    try {
      const values = normalizeGoalSavingsTransactionInput({ amount: amount.value, description: description.value });
      if (!deposit && values.amountCents > balanceCents) {
        throw new Error("Je kunt niet meer opnemen dan het huidige spaarsaldo.");
      }
      onSave(values);
      dialog.close();
    } catch (error) {
      feedback.textContent = error instanceof Error ? error.message : "Controleer het bedrag en probeer opnieuw.";
      feedback.hidden = false;
    }
  });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.append(form);
  document.body.append(dialog);
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  amount.focus();
}

function goalSavingsHistory(goal, state) {
  const history = goal.savingsTransactions ?? [];
  const details = el("details", "goal-savings-history");
  details.append(el("summary", "goal-history-summary", `Transactiegeschiedenis (${history.length})`));
  if (!history.length) {
    details.append(el("p", "goal-history-empty", "Nog geen transacties."));
    return details;
  }
  const list = el("ul", "goal-history-list");
  for (const transaction of [...history].reverse()) {
    const deposit = transaction.type === "deposit";
    const item = el("li", `goal-history-item ${deposit ? "is-deposit" : "is-withdrawal"}`);
    const description = el("div", "goal-history-description");
    const typeLabel = el("strong", "goal-history-type", deposit ? "Storting" : "Opname");
    const date = el("time", "goal-history-date", formatLocalDate(transaction.date, state.settings.dateFormat));
    date.dateTime = transaction.date;
    description.append(typeLabel, date);
    if (transaction.description) description.append(el("p", "goal-history-note", transaction.description));
    const amount = el("strong", "goal-history-amount", `${deposit ? "+" : "−"} ${formatEuro(transaction.amountCents)}`);
    item.append(description, amount);
    list.append(item);
  }
  details.append(list);
  return details;
}

function goalCard(goal, state, onEdit, onDelete, onSavingsAction) {
  const progress = getGoalProgress(goal);
  const status = goalStatus(goal);
  const card = el("article", `goal-card goal-card-${status}`);
  const heading = el("div", "goal-card-heading");
  const mark = el("span", "goal-card-icon");
  mark.append(icon(goal.icon ?? "target"));
  heading.append(mark, el("h3", "goal-card-title", goal.title), el("span", "goal-category", CATEGORY_LABELS[goal.category] ?? "Persoonlijk"));
  const menu = el("div", "goal-card-actions");
  menu.append(button("Bewerken", "goal-action-button", () => onEdit(goal)), button("Verwijderen", "goal-action-button is-danger", () => onDelete(goal)));
  heading.append(menu);
  card.append(heading);
  if (goal.description) card.append(el("p", "goal-card-description", goal.description));
  const values = el("div", "goal-values");
  values.append(el("strong", "", formatValue(goal.currentValue, goal.unit)), document.createTextNode(` / ${formatValue(goal.targetValue, goal.unit)}`));
  card.append(values);
  const track = el("div", "goal-progress");
  const fill = el("span", "goal-progress-fill");
  fill.style.width = `${progress.percentage ?? 0}%`;
  track.append(fill);
  const progressRow = el("div", "goal-progress-row");
  progressRow.append(track, el("span", "goal-percent", progress.label));
  card.append(progressRow);

  if (isEuroSavingsGoal(goal)) {
    const savingsActions = el("div", "goal-savings-actions");
    savingsActions.append(
      button("＋ Geld toevoegen", "goal-savings-button", () => onSavingsAction(goal, "deposit")),
      button("− Geld opnemen", "goal-savings-button is-withdrawal", () => onSavingsAction(goal, "withdrawal"))
    );
    card.append(savingsActions, goalSavingsHistory(goal, state));
  }

  const footer = el("div", "goal-card-footer");
  footer.append(
    el("span", "goal-deadline", goal.targetDate ? `Deadline: ${formatLocalDate(goal.targetDate, state.settings.dateFormat)}` : "Geen deadline"),
    el("span", `goal-status goal-status-${status}`, statusLabel(status))
  );
  card.append(footer);
  return card;
}
function renderOverview(goals) { const counts = { completed: 0, active: 0, paused: 0 }; goals.forEach((goal) => counts[goalStatus(goal)]++); const average = goals.length ? Math.round(goals.reduce((sum, goal) => sum + (getGoalProgress(goal).percentage ?? 0), 0) / goals.length) : 0; const section = el("div", "goals-rail"); const overview = el("section", "goal-rail-card"); overview.append(el("h2", "goal-rail-title", "Voortgang overzicht")); const donut = el("div", "goal-donut"); donut.style.setProperty("--goal-average", `${average}%`); donut.append(el("strong", "", `${average}%`)); const legend = el("ul", "goal-legend"); for (const [key, label] of [["completed", "Voltooid"], ["active", "In uitvoering"], ["paused", "Gepauzeerd"]]) { const item = el("li", "", `${label} ${goals.length ? Math.round(counts[key] / goals.length * 100) : 0}%`); item.prepend(el("span", `goal-legend-dot goal-dot-${key}`)); legend.append(item); } const overviewBody = el("div", "goal-overview-body"); overviewBody.append(donut, legend); overview.append(overviewBody); const streak = el("section", "goal-rail-card goal-streak"); streak.append(el("h2", "goal-rail-title", "Huidige reeks (streak)"), el("strong", "goal-streak-value", "0 dagen"), el("p", "", "Werk vandaag een doel bij om je reeks te starten.")); const deadlines = el("section", "goal-rail-card"); deadlines.append(el("h2", "goal-rail-title", "Aankomende deadlines")); const list = el("ul", "goal-deadlines"); goals.filter((goal) => goal.targetDate && goalStatus(goal) !== "completed").sort((a, b) => a.targetDate.localeCompare(b.targetDate)).slice(0, 5).forEach((goal) => { const item = el("li"); item.append(el("span", "goal-deadline-dot"), el("span", "", goal.title), el("time", "", formatLocalDate(goal.targetDate, "DD/MM/YYYY"))); list.append(item); }); if (!list.children.length) list.append(el("li", "goal-no-deadlines", "Geen aankomende deadlines.")); deadlines.append(list); section.append(overview, streak, deadlines); return section; }

export function renderGoals(initialState, saveState) {
  const content = document.querySelector("#page-content");
  if (!content) return;
  let state = initialState;
  let query = "";
  let categoryFilter = "all";
  let notice = "";
  let noticeType = "success";
  const view = el("div", "goals-view");
  const header = document.querySelector(".page-header");
  header?.querySelector(".goals-header-toolbar")?.remove();

  const saveGoals = (goals) => {
    const next = { ...state, goals };
    saveState(next);
    state = next;
  };

  const render = () => {
    const toolbar = makeSearchToolbar((value) => {
      query = value;
      render();
    });
    toolbar.classList.add("goals-header-toolbar");
    header?.querySelector(".goals-header-toolbar")?.remove();
    header?.append(toolbar);
    view.replaceChildren();

    const allGoals = state.goals ?? [];
    const counts = {
      completed: allGoals.filter((goal) => goalStatus(goal) === "completed").length,
      active: allGoals.filter((goal) => goalStatus(goal) === "active").length,
      paused: allGoals.filter((goal) => goalStatus(goal) === "paused").length
    };
    const summary = el("section", "goals-summary");
    summary.append(
      summaryCard("Totaal aantal doelen", allGoals.length, "is-total", "◎"),
      summaryCard("Voltooid", counts.completed, "is-complete", "✓"),
      summaryCard("In uitvoering", counts.active, "is-active", "◯"),
      summaryCard("Gepauzeerd", counts.paused, "is-paused", "Ⅱ")
    );
    const noticeMessage = notice ? el("p", `goal-notice is-${noticeType}`, notice) : null;
    if (noticeMessage) noticeMessage.setAttribute("role", noticeType === "error" ? "alert" : "status");

    const filterBar = el("div", "goals-filter-bar");
    const filteredForCount = (key) => key === "all"
      ? allGoals
      : allGoals.filter((goal) => (goal.category ?? "personal") === key);
    for (const [key, label] of [["all", "Alle doelen"], ...GOAL_CATEGORIES.map((item) => [item, CATEGORY_LABELS[item]])]) {
      filterBar.append(button(`${label} (${filteredForCount(key).length})`, `goal-filter ${categoryFilter === key ? "is-active" : ""}`, () => {
        categoryFilter = key;
        render();
      }));
    }
    filterBar.append(button("＋ Nieuw doel", "goal-new-button", () => createGoalEditor(null, (input) => {
      saveGoals(createGoal(state.goals, input));
      notice = "Je doel is opgeslagen.";
      noticeType = "success";
      render();
    })));

    const layout = el("div", "goals-layout");
    const list = el("section", "goals-list");
    list.setAttribute("aria-label", "Doelen");
    const normalizedQuery = query.trim().toLocaleLowerCase("nl");
    const visible = allGoals.filter((goal) =>
      (categoryFilter === "all" || (goal.category ?? "personal") === categoryFilter) &&
      (!normalizedQuery || `${goal.title} ${goal.description ?? ""}`.toLocaleLowerCase("nl").includes(normalizedQuery))
    );
    if (!visible.length) {
      list.append(el("p", "goal-empty", allGoals.length
        ? "Geen doelen gevonden voor deze selectie."
        : "Je hebt nog geen doelen. Maak je eerste doel aan om je voortgang te volgen."));
    }

    visible.forEach((goal) => list.append(goalCard(
      goal,
      state,
      (current) => createGoalEditor(current, (input) => {
        saveGoals(updateGoal(state.goals, current.id, input));
        notice = "Je doel is bijgewerkt.";
        noticeType = "success";
        render();
      }),
      async (current) => {
        if (!await requestConfirmation({
          title: "Doel verwijderen?",
          message: `Weet je zeker dat je ‘${current.title}’ wilt verwijderen?`,
          confirmLabel: "Verwijderen"
        })) return;
        saveGoals(deleteGoal(state.goals, current.id));
        notice = "Je doel is verwijderd.";
        noticeType = "success";
        render();
      },
      (current, type) => createGoalSavingsDialog(current, type, (input) => {
        const nextGoals = type === "deposit"
          ? addGoalSavings(state.goals, current.id, input)
          : withdrawGoalSavings(state.goals, current.id, input);
        saveGoals(nextGoals);
        notice = type === "deposit" ? "Geld toegevoegd aan je spaardoel." : "Geld opgenomen uit je spaardoel.";
        noticeType = "success";
        render();
      })
    )));
    layout.append(list, renderOverview(visible));
    view.append(summary);
    if (noticeMessage) view.append(noticeMessage);
    view.append(filterBar, layout);
  };

  content.replaceChildren(view);
  render();
}
