import { formatLocalDate, toLocalDateKey } from "../domain/dates.js";
import {
  createBudget,
  createTransaction,
  deleteBudget,
  deleteTransaction,
  EXPENSE_CATEGORIES,
  formatEuro,
  getBudgetSummaries,
  getExpenseCategories,
  getFinanceTrend,
  getFinancialSummary,
  getMonthlyFinance,
  getTransactionCategoryOptions,
  INCOME_CATEGORIES,
  updateBudget,
  updateTransaction
} from "../domain/finances.js";
import { createEmptyState, requestConfirmation } from "../ui.js";

const chartColors = ["#b87aff", "#f06bd5", "#6f8cff", "#55d6c2", "#f0ac62", "#7c83a8"];
const iconPaths = {
  overview: ["M4 19V5m0 14h16M8 15v-4m4 4V7m4 8V9m4 6V5"],
  transactions: ["M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"],
  budgets: ["M12 3a9 9 0 1 0 9 9h-9z", "M13 3.06A9 9 0 0 1 20.94 11H13z"],
  income: ["M12 19V5m-7 7 7-7 7 7"],
  expense: ["M12 5v14m7-7-7 7-7-7"],
  balance: ["M12 3v18M5 7h14M5 7l-3 6h6zM19 7l-3 6h6zM8 21h8"],
  budgetCard: ["M12 3a9 9 0 1 0 9 9h-9z", "M13 3.06A9 9 0 0 1 20.94 11H13z"]
};

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createIcon(name, className = "") {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("class", className);
  for (const pathData of iconPaths[name]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    icon.append(path);
  }
  return icon;
}

function setFeedback(feedback, message = "") {
  feedback.textContent = message;
  feedback.hidden = !message;
}

function createField(labelText, id, type, value, options = {}) {
  const field = createElement("div", "finance-form-field");
  const label = createElement("label", "", labelText);
  label.htmlFor = id;
  const input = document.createElement(options.multiline ? "textarea" : "input");
  input.className = "finance-input";
  input.id = id;
  input.name = options.name;
  if (!options.multiline) input.type = type;
  input.value = value;
  input.required = options.required !== false;
  if (options.inputMode) input.inputMode = options.inputMode;
  field.append(label, input);
  return { field, input };
}

function createSelectField(labelText, id, name, options, selectedValue) {
  const field = createElement("div", "finance-form-field");
  const label = createElement("label", "", labelText);
  label.htmlFor = id;
  const select = document.createElement("select");
  select.className = "finance-input";
  select.id = id;
  select.name = name;
  for (const [value, text] of options) {
    const option = createElement("option", "", text);
    option.value = value;
    select.append(option);
  }
  select.value = selectedValue;
  field.append(label, select);
  return { field, input: select };
}

function categorySelectOptions(type, existingCategories = []) {
  const standardCategories = type === "income" ? INCOME_CATEGORIES : type === "expense"
    ? EXPENSE_CATEGORIES
    : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
  return getTransactionCategoryOptions(type, existingCategories).map((category) => [
    category,
    standardCategories.includes(category) ? category : category + " (bestaande categorie)"
  ]);
}

function replaceSelectOptions(select, options, selectedValue) {
  select.replaceChildren();
  for (const [value, text] of options) {
    const option = createElement("option", "", text);
    option.value = value;
    select.append(option);
  }
  select.value = selectedValue;
}

function createActionsButton(label, className, action) {
  const button = createElement("button", className, label);
  button.type = "button";
  button.dataset.action = action;
  return button;
}

function createTabs(activeTab, onSelect) {
  const tabs = createElement("div", "finance-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Financieel overzicht");
  for (const [key, label] of [["overview", "Overzicht"], ["transactions", "Transacties"], ["budgets", "Budgetten"]]) {
    const button = createElement("button", "finance-tab");
    button.type = "button";
    button.setAttribute("role", "tab");
    button.id = "finance-tab-" + key;
    button.setAttribute("aria-controls", "finance-tab-panel");
    button.setAttribute("aria-selected", String(activeTab === key));
    button.tabIndex = activeTab === key ? 0 : -1;
    button.append(createIcon(key, "finance-tab-icon"), document.createTextNode(label));
    button.addEventListener("click", () => onSelect(key));
    tabs.append(button);
  }
  return tabs;
}

function createToolbar(month, onMonthChange, onNewTransaction) {
  const toolbar = createElement("div", "finance-toolbar");
  const monthField = createElement("label", "finance-month-field", "Maandoverzicht");
  monthField.htmlFor = "finance-month";
  const monthInput = document.createElement("input");
  monthInput.className = "finance-input finance-month-input";
  monthInput.type = "month";
  monthInput.id = "finance-month";
  monthInput.value = month;
  monthInput.addEventListener("change", () => {
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(monthInput.value)) onMonthChange(monthInput.value);
  });
  monthField.append(monthInput);
  const addButton = createActionsButton("＋ Nieuwe transactie", "task-button task-button-primary", "new-transaction");
  addButton.addEventListener("click", onNewTransaction);
  toolbar.append(monthField, addButton);
  return toolbar;
}

function createSummaryCards(state, month) {
  const totals = getMonthlyFinance(state.transactions, state.budgets, month);
  const section = createElement("section", "finance-summary-cards");
  section.setAttribute("aria-label", "Financieel overzicht voor " + month);
  const budgetText = totals.budgetCents === null
    ? "Geen totaalbudget ingesteld"
    : totals.budgetCents === 0 ? "Geen totaalbudget ingesteld" : Math.round(totals.expenseCents / totals.budgetCents * 100) + "% gebruikt";
  const budgetValue = totals.budgetCents === null ? "—" : budgetText;
  for (const [label, value, className, iconName] of [
    ["Inkomsten", formatEuro(totals.incomeCents), "income", "income"],
    ["Uitgaven", formatEuro(totals.expenseCents), "expense", "expense"],
    ["Saldo", formatEuro(totals.balanceCents), "balance", "balance"],
    ["Maandbudget gebruikt", budgetValue, "budget", "budgetCard"]
  ]) {
    const card = createElement("article", "finance-summary-card finance-summary-" + className);
    const labelElement = createElement("h2", "finance-summary-label", label);
    const labelRow = createElement("div", "finance-summary-heading");
    const icon = createElement("span", "finance-summary-icon finance-summary-icon-" + className);
    icon.append(createIcon(iconName));
    labelRow.append(icon, labelElement);
    card.append(labelRow, createElement("p", "finance-summary-value", value));
    if (className === "budget" && totals.budgetCents !== null) {
      card.append(createElement("p", "finance-summary-detail", budgetText === "Geen totaalbudget ingesteld" ? "" :
        formatEuro(Math.abs(totals.remainingCents)) + (totals.remainingCents < 0 ? " boven budget" : " resterend")));
    }
    section.append(card);
  }
  return section;
}

function createExpenseChart(transactions, month) {
  const panel = createElement("section", "finance-panel finance-chart-panel");
  panel.setAttribute("aria-labelledby", "finance-expense-chart-title");
  panel.append(createElement("h2", "task-panel-title", "Uitgaven per categorie"));
  panel.lastChild.id = "finance-expense-chart-title";
  const categories = getExpenseCategories(transactions, month);
  if (!categories.length) {
    panel.append(createEmptyState("Nog geen uitgaven geregistreerd voor deze maand.", "finance-empty-state"));
    return panel;
  }

  const chartContent = createElement("div", "finance-donut-layout");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 180 180");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Uitgaven per categorie, totaal " + formatEuro(categories.reduce((sum, item) => sum + item.amountCents, 0)));
  const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
  title.textContent = "Uitgaven per categorie";
  svg.append(title);
  const circumference = 2 * Math.PI * 62;
  let offset = 0;
  for (const [index, category] of categories.entries()) {
    const segment = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    segment.setAttribute("cx", "90");
    segment.setAttribute("cy", "90");
    segment.setAttribute("r", "62");
    segment.setAttribute("fill", "none");
    segment.setAttribute("stroke", chartColors[index % chartColors.length]);
    segment.setAttribute("stroke-width", "25");
    segment.setAttribute("stroke-dasharray", `${circumference * category.percentage / 100} ${circumference}`);
    segment.setAttribute("stroke-dashoffset", String(-offset));
    segment.setAttribute("transform", "rotate(-90 90 90)");
    svg.append(segment);
    offset += circumference * category.percentage / 100;
  }
  const total = categories.reduce((sum, item) => sum + item.amountCents, 0);
  const centerTotal = document.createElementNS("http://www.w3.org/2000/svg", "text");
  centerTotal.setAttribute("x", "90");
  centerTotal.setAttribute("y", "87");
  centerTotal.setAttribute("text-anchor", "middle");
  centerTotal.setAttribute("class", "finance-donut-total");
  centerTotal.textContent = formatEuro(total);
  const centerCaption = document.createElementNS("http://www.w3.org/2000/svg", "text");
  centerCaption.setAttribute("x", "90");
  centerCaption.setAttribute("y", "105");
  centerCaption.setAttribute("text-anchor", "middle");
  centerCaption.setAttribute("class", "finance-donut-caption");
  centerCaption.textContent = "deze maand";
  svg.append(centerTotal, centerCaption);
  const legend = createElement("ul", "finance-category-legend");
  for (const [index, category] of categories.entries()) {
    const item = createElement("li", "finance-category-item");
    const swatch = createElement("span", "finance-category-swatch");
    swatch.style.backgroundColor = chartColors[index % chartColors.length];
    swatch.setAttribute("aria-hidden", "true");
    item.append(swatch, createElement("span", "finance-category-name", category.category),
      createElement("span", "finance-category-percentage", Math.round(category.percentage) + "%"),
      createElement("span", "finance-category-value", formatEuro(category.amountCents)));
    legend.append(item);
  }
  chartContent.append(svg, legend);
  panel.append(chartContent);
  return panel;
}

function createBudgetRecord(summary, state, saveState, onEdit, onChange, feedback) {
  const item = createElement("li", "finance-budget-record");
  const title = summary.category || "Totaalbudget";
  const details = createElement("div", "finance-budget-details");
  const heading = createElement("h3", "finance-budget-name", title);
  const usage = summary.percentage > 100 ? " " + Math.round(summary.percentage) + "% gebruikt · boven limiet" : " " + Math.round(summary.percentage) + "% gebruikt";
  details.append(heading, createElement("p", "finance-budget-meta",
    formatEuro(summary.spentCents) + " van " + formatEuro(summary.amountCents) + usage));
  const meter = createElement("div", "finance-budget-meter");
  meter.setAttribute("role", "meter");
  meter.setAttribute("aria-label", title + " gebruikt");
  meter.setAttribute("aria-valuemin", "0");
  meter.setAttribute("aria-valuemax", "100");
  meter.setAttribute("aria-valuenow", String(Math.round(summary.progressPercentage)));
  const fill = createElement("span", "finance-budget-meter-fill" + (summary.percentage > 100 ? " is-over-limit" : ""));
  fill.style.width = summary.progressPercentage + "%";
  meter.append(fill);
  const value = createElement("p", "finance-budget-remaining",
    summary.remainingCents < 0
      ? formatEuro(Math.abs(summary.remainingCents)) + " boven limiet"
      : formatEuro(summary.remainingCents) + " resterend");
  const actions = createElement("div", "finance-budget-actions");
  const edit = createActionsButton("Bewerken", "task-button task-button-secondary", "edit-budget");
  edit.setAttribute("aria-label", "Budget bewerken: " + title);
  edit.addEventListener("click", () => onEdit(summary.id));
  const remove = createActionsButton("Verwijderen", "task-button task-button-danger", "delete-budget");
  remove.setAttribute("aria-label", "Budget verwijderen: " + title);
  remove.addEventListener("click", async () => {
    const confirmed = await requestConfirmation({
      title: "Budget verwijderen?",
      message: "Het budget wordt verwijderd. De bijbehorende transacties blijven behouden.",
      confirmLabel: "Budget verwijderen"
    });
    if (!confirmed) return;
    try {
      const nextState = { ...state, budgets: deleteBudget(state.budgets, summary.id) };
      saveState(nextState);
      onChange(nextState);
    } catch (error) {
      setFeedback(feedback, error.message || "Het budget kon niet worden verwijderd.");
    }
  });
  actions.append(edit, remove);
  item.append(details, meter, value, actions);
  return item;
}

function createBudgetList(state, month, saveState, onEdit, onChange, feedback, compact = false) {
  const section = createElement("section", "finance-panel finance-budget-panel" + (compact ? " is-compact" : ""));
  section.setAttribute("aria-labelledby", compact ? "finance-overview-budget-title" : "finance-budget-list-title");
  const heading = createElement("h2", "task-panel-title", "Budgetvoortgang");
  heading.id = compact ? "finance-overview-budget-title" : "finance-budget-list-title";
  section.append(heading);
  const summaries = getBudgetSummaries(state.transactions, state.budgets, month);
  if (!summaries.length) {
    section.append(createEmptyState("Voor deze maand zijn nog geen budgetten ingesteld.", "finance-empty-state"));
    return section;
  }
  const list = createElement("ul", "finance-budget-list");
  for (const summary of summaries) list.append(createBudgetRecord(summary, state, saveState, onEdit, onChange, feedback));
  section.append(list);
  return section;
}

function createTrendChart(transactions, month) {
  const panel = createElement("section", "finance-panel finance-trend-panel");
  panel.setAttribute("aria-labelledby", "finance-trend-title");
  const panelHeading = createElement("div", "finance-panel-heading");
  const heading = createElement("h2", "task-panel-title", "Maandelijks overzicht");
  heading.id = "finance-trend-title";
  panelHeading.append(heading);
  const legend = createElement("div", "finance-trend-legend");
  for (const [label, color] of [["Inkomsten", "#a84ef3"], ["Uitgaven", "#39aef2"]]) {
    const item = createElement("span", "finance-trend-legend-item");
    const swatch = createElement("span", "finance-category-swatch");
    swatch.style.backgroundColor = color;
    swatch.setAttribute("aria-hidden", "true");
    item.append(swatch, document.createTextNode(label));
    legend.append(item);
  }
  panelHeading.append(legend);
  panel.append(panelHeading);
  const trend = getFinanceTrend(transactions, month);
  const maxAmount = Math.max(50000, ...trend.flatMap((item) => [item.incomeCents, item.expenseCents]));
  const scaleMax = Math.ceil(maxAmount / 50000) * 50000;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 620 180");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Inkomsten en uitgaven van de afgelopen zes maanden");
  const chartTitle = document.createElementNS("http://www.w3.org/2000/svg", "title");
  chartTitle.textContent = "Inkomsten en uitgaven van de afgelopen zes maanden";
  svg.append(chartTitle);
  for (let tick = 0; tick <= 4; tick += 1) {
    const y = 140 - tick * 28;
    const gridLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    gridLine.setAttribute("x1", "58");
    gridLine.setAttribute("x2", "610");
    gridLine.setAttribute("y1", String(y));
    gridLine.setAttribute("y2", String(y));
    gridLine.setAttribute("class", "finance-chart-gridline");
    const value = document.createElementNS("http://www.w3.org/2000/svg", "text");
    value.setAttribute("x", "50");
    value.setAttribute("y", String(y + 3));
    value.setAttribute("text-anchor", "end");
    value.setAttribute("class", "finance-chart-value");
    value.textContent = formatEuro(scaleMax * tick / 4);
    svg.append(gridLine, value);
  }
  for (const [index, item] of trend.entries()) {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const x = 64 + index * 90;
    const incomeHeight = item.incomeCents / scaleMax * 112;
    const expenseHeight = item.expenseCents / scaleMax * 112;
    for (const [value, barX, color, label] of [
      [item.incomeCents, x, "#a84ef3", "Inkomsten"],
      [item.expenseCents, x + 24, "#39aef2", "Uitgaven"]
    ]) {
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      const height = label === "Inkomsten" ? incomeHeight : expenseHeight;
      rect.setAttribute("x", String(barX));
      rect.setAttribute("y", String(140 - height));
      rect.setAttribute("width", "17");
      rect.setAttribute("height", String(value === 0 ? 0 : Math.max(2, height)));
      rect.setAttribute("rx", "5");
      rect.setAttribute("fill", color);
      rect.setAttribute("aria-label", label + " " + formatEuro(value));
      group.append(rect);
    }
    const monthLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    monthLabel.setAttribute("x", String(x + 21));
    monthLabel.setAttribute("y", "164");
    monthLabel.setAttribute("text-anchor", "middle");
    monthLabel.setAttribute("class", "finance-chart-month");
    const [year, monthNumber] = item.month.split("-").map(Number);
    monthLabel.textContent = new Intl.DateTimeFormat("nl-BE", { month: "short" }).format(new Date(year, monthNumber - 1, 1, 12));
    group.append(monthLabel);
    svg.append(group);
  }
  panel.append(svg);
  return panel;
}

function createTransactionRow(transaction, state, saveState, onChange, feedback) {
  const item = createElement("li", "transaction-record");
  const details = createElement("div", "transaction-details");
  details.append(createElement("h3", "transaction-description", transaction.description));
  details.append(createElement("p", "transaction-meta",
    [transaction.category, formatLocalDate(transaction.date, state.settings.dateFormat)].join(" · ")));
  const value = (transaction.type === "income" ? "+ " : "− ") + formatEuro(transaction.amountCents);
  details.append(createElement("p", "transaction-amount " + transaction.type, value));
  const actions = createElement("div", "transaction-actions");
  const edit = createActionsButton("Bewerken", "task-button task-button-secondary", "edit-transaction");
  edit.setAttribute("aria-label", "Transactie bewerken: " + transaction.description);
  edit.addEventListener("click", () => onChange(transaction.id));
  const remove = createActionsButton("Verwijderen", "task-button task-button-danger", "delete-transaction");
  remove.setAttribute("aria-label", "Transactie verwijderen: " + transaction.description);
  remove.addEventListener("click", async () => {
    const confirmed = await requestConfirmation({
      title: "Transactie verwijderen?",
      message: "Deze financiële transactie wordt definitief verwijderd.",
      confirmLabel: "Transactie verwijderen"
    });
    if (!confirmed) return;
    try {
      const nextState = { ...state, transactions: deleteTransaction(state.transactions, transaction.id) };
      saveState(nextState);
      onChange(null, nextState);
    } catch (error) {
      onChange(null, state, error.message || "De transactie kon niet worden verwijderd.");
    }
  });
  actions.append(edit, remove);
  item.append(details, actions);
  return item;
}

function createTransactionForm(state, saveState, editingId, onChange, feedback) {
  const section = createElement("section", "finance-panel");
  section.setAttribute("aria-labelledby", "finance-form-heading");
  const current = state.transactions.find((item) => item.id === editingId);
  const heading = createElement("h2", "task-panel-title", current ? "Transactie aanpassen" : "Nieuwe transactie");
  heading.id = "finance-form-heading";
  const form = createElement("form", "finance-form");
  form.noValidate = true;
  const description = createField("Omschrijving", "transaction-description", "text", current?.description ?? "", { name: "description" });
  description.input.autocomplete = "off";
  const amount = createField("Bedrag in euro (€)", "transaction-amount", "text",
    current ? (current.amountCents / 100).toFixed(2).replace(".", ",") : "", { name: "amount", inputMode: "decimal" });
  const type = createSelectField("Type", "transaction-type", "type",
    [["expense", "Uitgaven"], ["income", "Inkomsten"]], current?.type ?? "expense");
  const initialType = type.input.value;
  const initialCategoryOptions = categorySelectOptions(initialType, current?.category ? [current.category] : []);
  const initialCategory = current?.category ?? getTransactionCategoryOptions(initialType)[0];
  const category = createSelectField("Categorie", "transaction-category", "category",
    initialCategoryOptions, initialCategory);
  type.input.addEventListener("change", () => {
    const options = categorySelectOptions(type.input.value);
    replaceSelectOptions(category.input, options, options[0][0]);
  });
  const date = createField("Datum", "transaction-date", "date", current?.date ?? toLocalDateKey(new Date()), { name: "date" });
  const actions = createElement("div", "finance-form-actions");
  const submit = createElement("button", "task-button task-button-primary", current ? "Bewaren" : "Transactie toevoegen");
  submit.type = "submit";
  actions.append(submit);
  if (current) {
    const cancel = createActionsButton("Annuleren", "task-button task-button-secondary", "cancel-transaction-edit");
    cancel.addEventListener("click", () => { onChange(null); setFeedback(feedback); });
    actions.append(cancel);
  }
  form.append(description.field, amount.field, type.field, category.field, date.field, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const values = { description: description.input.value, amount: amount.input.value, type: type.input.value,
        category: category.input.value, date: date.input.value };
      const transactions = current
        ? updateTransaction(state.transactions, editingId, values)
        : createTransaction(state.transactions, values);
      const nextState = { ...state, transactions };
      saveState(nextState);
      onChange(null, nextState);
    } catch (error) {
      setFeedback(feedback, error.message || "De transactie kon niet worden opgeslagen.");
    }
  });
  section.append(heading, form);
  return section;
}

function createTransactionView(state, month, editingId, filterMonthValue, filterTypeValue, filterCategoryValue, saveState, onChange, onFiltersChange, feedback) {
  const view = createElement("div", "finance-transaction-view");
  view.setAttribute("role", "tabpanel");
  view.id = "finance-tab-panel";
  view.setAttribute("aria-labelledby", "finance-tab-transactions");
  const form = createTransactionForm(state, saveState, editingId, onChange, feedback);
  const listPanel = createElement("section", "finance-panel finance-list-panel");
  listPanel.setAttribute("aria-labelledby", "finance-list-heading");
  const heading = createElement("h2", "task-panel-title", "Alle transacties");
  heading.id = "finance-list-heading";
  const filters = createElement("div", "finance-filters");
  const monthFilter = createSelectField("Periode", "transaction-month-filter", "month", [["selected", "Geselecteerde maand"], ["all", "Alle maanden"]], filterMonthValue);
  const typeFilter = createSelectField("Type", "transaction-type-filter", "type",
    [["all", "Alle types"], ["income", "Inkomsten"], ["expense", "Uitgaven"]], filterTypeValue);
  const matchingTypes = filterTypeValue === "all" ? ["income", "expense"] : [filterTypeValue];
  const existingCategories = state.transactions
    .filter((item) => matchingTypes.includes(item.type))
    .map((item) => item.category);
  const categoryOptions = [["all", "Alle categorieën"], ...categorySelectOptions(filterTypeValue, existingCategories)];
  const selectedCategory = categoryOptions.some(([value]) => value === filterCategoryValue) ? filterCategoryValue : "all";
  const categoryFilter = createSelectField("Categorie", "transaction-category-filter", "category", categoryOptions, selectedCategory);
  filters.append(monthFilter.field, typeFilter.field, categoryFilter.field);
  const transactions = [...state.transactions]
    .filter((item) => (monthFilter.input.value !== "selected" || item.date.slice(0, 7) === month) &&
      (typeFilter.input.value === "all" || item.type === typeFilter.input.value) &&
      (categoryFilter.input.value === "all" || item.category === categoryFilter.input.value))
    .sort((a, b) => b.date.localeCompare(a.date) || a.description.localeCompare(b.description, "nl"));
  const list = createElement("ul", "transaction-list");
  if (!transactions.length) {
    listPanel.append(heading, filters,
      createEmptyState("Geen transacties gevonden voor de gekozen filters.", "transaction-empty-state"));
  } else {
    for (const transaction of transactions) list.append(createTransactionRow(transaction, state, saveState, onChange, feedback));
    listPanel.append(heading, filters, list);
  }
  for (const filter of [monthFilter.input, typeFilter.input, categoryFilter.input]) {
    filter.addEventListener("change", () => onFiltersChange(filter.id, monthFilter.input.value, typeFilter.input.value, categoryFilter.input.value));
  }
  view.prepend(createAllTimeSummary(state));
  view.append(form, listPanel);
  return view;
}

function createAllTimeSummary(state) {
  const summary = createElement("section", "finance-summary-cards finance-all-time-summary");
  summary.setAttribute("aria-label", "Totalen over alle transacties");
  const totals = getFinancialSummary(state.transactions);
  for (const [label, cents, className] of [
    ["Alle inkomsten", totals.incomeCents, "income"],
    ["Alle uitgaven", totals.expenseCents, "expense"],
    ["Totaal saldo", totals.balanceCents, "balance"]
  ]) {
    const card = createElement("article", "finance-summary-card finance-summary-" + className);
    card.append(createElement("h2", "finance-summary-label", label), createElement("p", "finance-summary-value", formatEuro(cents)));
    summary.append(card);
  }
  return summary;
}

function createBudgetForm(state, month, editingId, saveState, onChange, feedback) {
  const section = createElement("section", "finance-panel");
  section.setAttribute("aria-labelledby", "finance-budget-form-heading");
  const current = state.budgets.find((item) => item.id === editingId);
  const heading = createElement("h2", "task-panel-title", current ? "Budget aanpassen" : "Budget instellen");
  heading.id = "finance-budget-form-heading";
  const form = createElement("form", "finance-form");
  form.noValidate = true;
  const budgetMonth = createField("Maand", "budget-month", "month", current?.month ?? month, { name: "month" });
  const amount = createField("Limiet in euro (€)", "budget-amount", "text",
    current ? (current.amountCents / 100).toFixed(2).replace(".", ",") : "", { name: "amount", inputMode: "decimal" });
  const existingExpenseCategories = state.transactions
    .filter((item) => item.type === "expense")
    .map((item) => item.category);
  const existingBudgetCategories = state.budgets.map((item) => item.category).filter(Boolean);
  const categoryOptions = [["", "Totaalbudget (alle uitgaven)"],
    ...categorySelectOptions("expense", [...existingExpenseCategories, ...existingBudgetCategories])];
  const selectedBudgetCategory = current?.category ?? "";
  const category = createSelectField("Categorie (optioneel)", "budget-category", "category",
    categoryOptions, selectedBudgetCategory);
  const helper = createElement("p", "finance-form-hint", "Laat leeg voor een totaalbudget voor alle uitgaven.");
  category.field.append(helper);
  const actions = createElement("div", "finance-form-actions");
  const submit = createElement("button", "task-button task-button-primary", current ? "Budget bewaren" : "Budget toevoegen");
  submit.type = "submit";
  actions.append(submit);
  if (current) {
    const cancel = createActionsButton("Annuleren", "task-button task-button-secondary", "cancel-budget-edit");
    cancel.addEventListener("click", () => { onChange(null); setFeedback(feedback); });
    actions.append(cancel);
  }
  form.append(budgetMonth.field, amount.field, category.field, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const values = { month: budgetMonth.input.value, amount: amount.input.value, category: category.input.value };
      const budgets = current
        ? updateBudget(state.budgets, editingId, values)
        : createBudget(state.budgets, values);
      const nextState = { ...state, budgets };
      saveState(nextState);
      onChange(null, nextState, budgetMonth.input.value);
    } catch (error) {
      setFeedback(feedback, error.message || "Het budget kon niet worden opgeslagen.");
    }
  });
  section.append(heading, form);
  return section;
}

function createOverview(state, month, saveState, onTab, onEditBudget, onChange, feedback) {
  const view = createElement("div", "finance-overview");
  view.setAttribute("role", "tabpanel");
  view.id = "finance-tab-panel";
  view.setAttribute("aria-labelledby", "finance-tab-overview");
  const summary = createSummaryCards(state, month);
  const chart = createExpenseChart(state.transactions, month);
  const budget = createBudgetList(state, month, saveState, onEditBudget, onChange, feedback, true);
  const recent = createElement("section", "finance-panel finance-recent-panel");
  recent.setAttribute("aria-labelledby", "finance-recent-title");
  const recentHeader = createElement("div", "finance-panel-heading");
  const recentTitle = createElement("h2", "task-panel-title", "Recente transacties");
  recentTitle.id = "finance-recent-title";
  const showAll = createActionsButton("Alle transacties", "finance-text-button", "show-transactions");
  showAll.addEventListener("click", () => onTab("transactions"));
  recentHeader.append(recentTitle, showAll);
  const recentTransactions = state.transactions
    .filter((item) => item.date.slice(0, 7) === month)
    .sort((a, b) => b.date.localeCompare(a.date) || a.description.localeCompare(b.description, "nl"))
    .slice(0, 5);
  recent.append(recentHeader);
  if (!recentTransactions.length) recent.append(createEmptyState("Nog geen transacties voor deze maand.", "finance-empty-state"));
  else {
    const list = createElement("ul", "finance-recent-list");
    for (const transaction of recentTransactions) {
      const item = createElement("li", "finance-recent-item");
      const details = createElement("div", "transaction-details");
      details.append(createElement("h3", "transaction-description", transaction.description),
        createElement("p", "transaction-meta", transaction.category + " · " + formatLocalDate(transaction.date, state.settings.dateFormat)));
      item.append(details, createElement("p", "transaction-amount " + transaction.type,
        (transaction.type === "income" ? "+ " : "− ") + formatEuro(transaction.amountCents)));
      list.append(item);
    }
    recent.append(list);
  }
  view.append(summary, chart, budget, recent, createTrendChart(state.transactions, month));
  return view;
}

function createBudgetsView(state, month, editingId, saveState, onFormChange, onEdit, onDelete, feedback) {
  const view = createElement("div", "finance-budgets-view");
  view.setAttribute("role", "tabpanel");
  view.id = "finance-tab-panel";
  view.setAttribute("aria-labelledby", "finance-tab-budgets");
  view.append(createBudgetForm(state, month, editingId, saveState, onFormChange, feedback),
    createBudgetList(state, month, saveState, onEdit, onDelete, feedback));
  return view;
}

export function renderFinances(initialState, saveState) {
  const content = document.querySelector("#page-content");
  if (!content) return;
  let state = initialState;
  let month = toLocalDateKey(new Date()).slice(0, 7);
  let activeTab = "overview";
  let editingTransactionId = null;
  let editingBudgetId = null;
  let filterMonth = "selected";
  let filterType = "all";
  let filterCategory = "all";
  const view = createElement("div", "finances-view");
  const feedback = createElement("p", "finance-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;

  const render = (nextState = state, message = "") => {
    state = nextState;
    const header = document.querySelector(".page-header");
    header?.querySelector(".finance-header-toolbar")?.remove();
    const toolbar = createToolbar(month, (value) => { month = value; render(); }, () => {
      activeTab = "transactions";
      editingTransactionId = null;
      render();
      document.querySelector("#transaction-description")?.focus();
    });
    toolbar.classList.add("finance-header-toolbar");
    header?.append(toolbar);
    const tabs = createTabs(activeTab, (tab) => { activeTab = tab; render(); });
    let panel;
    if (activeTab === "transactions") {
      panel = createTransactionView(state, month, editingTransactionId, filterMonth, filterType, filterCategory, saveState, (nextId, savedState, error) => {
        editingTransactionId = nextId;
        render(savedState ?? state, error ?? "");
        if (nextId) document.querySelector("#transaction-description")?.focus();
      }, (filterId, monthValue, typeValue, categoryValue) => {
        filterMonth = monthValue;
        filterType = typeValue;
        filterCategory = categoryValue;
        render();
        document.querySelector("#" + filterId)?.focus();
      }, feedback);
    } else if (activeTab === "budgets") {
      panel = createBudgetsView(state, month, editingBudgetId, saveState, (nextId, savedState, monthValue) => {
        editingBudgetId = nextId;
        if (monthValue) month = monthValue;
        render(savedState ?? state);
        if (nextId) document.querySelector("#budget-amount")?.focus();
      }, (budgetId) => {
        editingBudgetId = budgetId;
        render();
        document.querySelector("#budget-amount")?.focus();
      }, (savedState, monthValue) => {
        if (monthValue) month = monthValue;
        render(savedState);
      }, feedback);
    } else {
      panel = createOverview(state, month, saveState, (tab) => { activeTab = tab; render(); },
        (budgetId) => {
          editingBudgetId = budgetId;
          activeTab = "budgets";
          render();
          document.querySelector("#budget-amount")?.focus();
        },
        (savedState) => render(savedState), feedback);
    }
    view.replaceChildren(feedback, tabs, panel);
    setFeedback(feedback, message);
  };
  render();
  content.replaceChildren(view);
}
