import { formatLocalDate, toLocalDateKey } from "../domain/dates.js";
import {
  createTransaction,
  deleteTransaction,
  formatEuro,
  getFinancialSummary,
  updateTransaction
} from "../domain/finances.js";
import { createEmptyState, requestConfirmation } from "../ui.js";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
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
  input.required = true;
  if (options.inputMode) input.inputMode = options.inputMode;
  field.append(label, input);
  return { field, input };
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
  const amount = createField("Bedrag in euro (€)", "transaction-amount", "text", current ? (current.amountCents / 100).toFixed(2).replace(".", ",") : "", { name: "amount", inputMode: "decimal" });
  const typeField = createElement("div", "finance-form-field");
  const typeLabel = createElement("label", "", "Type");
  typeLabel.htmlFor = "transaction-type";
  const type = document.createElement("select");
  type.className = "finance-input";
  type.id = "transaction-type";
  type.name = "type";
  for (const [value, labelText] of [["income", "Inkomsten"], ["expense", "Uitgaven"]]) {
    const option = createElement("option", "", labelText);
    option.value = value;
    type.append(option);
  }
  type.value = current?.type ?? "expense";
  typeField.append(typeLabel, type);
  const category = createField("Categorie", "transaction-category", "text", current?.category ?? "", { name: "category" });
  category.input.autocomplete = "off";
  const date = createField("Datum", "transaction-date", "date", current?.date ?? toLocalDateKey(new Date()), { name: "date" });

  const actions = createElement("div", "finance-form-actions");
  const submit = createElement("button", "task-button task-button-primary", current ? "Bewaren" : "Transactie toevoegen");
  submit.type = "submit";
  actions.append(submit);
  if (current) {
    const cancel = createElement("button", "task-button task-button-secondary", "Annuleren");
    cancel.type = "button";
    cancel.addEventListener("click", () => { onChange(null); setFeedback(feedback); });
    actions.append(cancel);
  }
  form.append(description.field, amount.field, typeField, category.field, date.field, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const values = { description: description.input.value, amount: amount.input.value, type: type.value, category: category.input.value, date: date.input.value };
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

function createSummary(state) {
  const summary = getFinancialSummary(state.transactions);
  const section = createElement("section", "finance-summary-cards");
  section.setAttribute("aria-label", "Financieel overzicht");
  for (const [label, cents, className] of [
    ["Totale inkomsten", summary.incomeCents, "income"],
    ["Totale uitgaven", summary.expenseCents, "expense"],
    ["Huidig saldo", summary.balanceCents, "balance"]
  ]) {
    const card = createElement("article", "finance-summary-card finance-summary-" + className);
    card.append(createElement("h2", "finance-summary-label", label), createElement("p", "finance-summary-value", formatEuro(cents)));
    section.append(card);
  }
  return section;
}

function createTransactionList(state, saveState, onChange) {
  const section = createElement("section", "finance-panel finance-list-panel");
  section.setAttribute("aria-labelledby", "finance-list-heading");
  const heading = createElement("h2", "task-panel-title", "Alle transacties");
  heading.id = "finance-list-heading";
  section.append(heading);
  const transactions = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || a.description.localeCompare(b.description, "nl"));
  if (!transactions.length) {
    section.append(createEmptyState("Je hebt nog geen transacties. Voeg hierboven je eerste transactie toe.", "transaction-empty-state"));
    return section;
  }
  const list = createElement("ul", "transaction-list");
  for (const transaction of transactions) {
    const item = createElement("li", "transaction-record");
    const details = createElement("div", "transaction-details");
    details.append(createElement("h3", "transaction-description", transaction.description || "Zonder omschrijving"));
    details.append(createElement("p", "transaction-meta", [transaction.category, formatLocalDate(transaction.date, state.settings.dateFormat)].join(" · ")));
    const value = (transaction.type === "income" ? "+ " : "− ") + formatEuro(transaction.amountCents);
    details.append(createElement("p", "transaction-amount " + transaction.type, value));
    const actions = createElement("div", "transaction-actions");
    const edit = createElement("button", "task-button task-button-secondary", "Bewerken");
    edit.type = "button";
    edit.setAttribute("aria-label", "Transactie bewerken: " + (transaction.description || "zonder omschrijving"));
    edit.addEventListener("click", () => { onChange(transaction.id); document.querySelector("#transaction-description")?.focus(); });
    const remove = createElement("button", "task-button task-button-danger", "Verwijderen");
    remove.type = "button";
    remove.setAttribute("aria-label", "Transactie verwijderen: " + (transaction.description || "zonder omschrijving"));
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
    list.append(item);
  }
  section.append(list);
  return section;
}

export function renderFinances(state, saveState) {
  const content = document.querySelector("#page-content");
  if (!content) return;
  let editingId = null;
  const view = createElement("div", "finances-view");
  const feedback = createElement("p", "finance-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;
  const render = (nextState = state, message = "") => {
    state = nextState;
    view.replaceChildren(feedback, createSummary(state), createTransactionForm(state, saveState, editingId, (nextId, savedState) => { editingId = nextId; render(savedState ?? state); }, feedback), createTransactionList(state, saveState, (nextId, savedState, errorMessage) => { editingId = nextId; render(savedState ?? state, errorMessage ?? ""); }));
    setFeedback(feedback, message);
  };
  render();
  content.replaceChildren(view);
}
