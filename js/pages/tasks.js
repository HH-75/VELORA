import { formatLocalDate, formatLocalTime } from "../domain/dates.js";
import {
  appendOccurrenceEvent,
  createTask,
  deleteTask,
  getOccurrenceState,
  getTaskOccurrenceId,
  updateTask
} from "../domain/tasks.js";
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

function createTaskForm(state, saveState, currentEditingId, onEditChange, feedback) {
  const section = createElement("section", "task-panel task-editor");
  section.setAttribute("aria-labelledby", "task-form-heading");

  const heading = createElement("h2", "task-panel-title", currentEditingId ? "Taak aanpassen" : "Nieuwe taak");
  heading.id = "task-form-heading";
  const form = createElement("form", "task-form");
  form.noValidate = true;
  const titleField = createElement("div", "task-form-field");
  const titleLabel = createElement("label", "", "Taak");
  titleLabel.htmlFor = "task-title";
  const titleInput = createElement("input", "task-input");
  titleInput.id = "task-title";
  titleInput.name = "title";
  titleInput.type = "text";
  titleInput.required = true;
  titleInput.autocomplete = "off";
  titleInput.value = currentEditingId
    ? state.tasks.find((task) => task.id === currentEditingId)?.title ?? ""
    : "";
  titleField.append(titleLabel, titleInput);

  const dateField = createElement("div", "task-form-field");
  const dateLabel = createElement("label", "", "Datum (optioneel)");
  dateLabel.htmlFor = "task-due-date";
  const dateInput = createElement("input", "task-input");
  dateInput.id = "task-due-date";
  dateInput.name = "dueDate";
  dateInput.type = "date";
  dateInput.value = currentEditingId
    ? state.tasks.find((task) => task.id === currentEditingId)?.dueDate ?? ""
    : "";
  dateField.append(dateLabel, dateInput);

  const timeField = createElement("div", "task-form-field");
  const timeLabel = createElement("label", "", "Tijd (optioneel)");
  timeLabel.htmlFor = "task-time";
  const timeInput = createElement("input", "task-input");
  timeInput.id = "task-time";
  timeInput.name = "time";
  timeInput.type = "time";
  timeInput.value = currentEditingId
    ? state.tasks.find((task) => task.id === currentEditingId)?.time ?? ""
    : "";
  timeField.append(timeLabel, timeInput);

  const priorityField = createElement("div", "task-form-field");
  const priorityLabel = createElement("label", "", "Prioriteit");
  priorityLabel.htmlFor = "task-priority";
  const priorityInput = document.createElement("select");
  priorityInput.className = "task-input";
  priorityInput.id = "task-priority";
  priorityInput.name = "priority";
  for (const [value, label] of [["low", "Laag"], ["normal", "Normaal"], ["high", "Hoog"]]) {
    const option = createElement("option", "", label);
    option.value = value;
    priorityInput.append(option);
  }
  priorityInput.value = currentEditingId
    ? state.tasks.find((task) => task.id === currentEditingId)?.priority ?? "normal"
    : "normal";
  priorityField.append(priorityLabel, priorityInput);

  const recurrenceField = createElement("div", "task-form-field");
  const recurrenceLabel = createElement("label", "", "Herhaling");
  recurrenceLabel.htmlFor = "task-recurrence";
  const recurrenceInput = document.createElement("select");
  recurrenceInput.className = "task-input";
  recurrenceInput.id = "task-recurrence";
  recurrenceInput.name = "recurrence";
  for (const [value, label] of [["none", "Geen"], ["daily", "Dagelijks"], ["weekly", "Wekelijks"], ["monthly", "Maandelijks"]]) {
    const option = createElement("option", "", label);
    option.value = value;
    recurrenceInput.append(option);
  }
  recurrenceInput.value = currentEditingId
    ? state.tasks.find((task) => task.id === currentEditingId)?.recurrence ?? "none"
    : "none";
  recurrenceField.append(recurrenceLabel, recurrenceInput);

  const actions = createElement("div", "task-form-actions");
  const submitButton = createElement("button", "task-button task-button-primary", currentEditingId ? "Bewaren" : "Taak toevoegen");
  submitButton.type = "submit";
  actions.append(submitButton);

  if (currentEditingId) {
    const cancelButton = createElement("button", "task-button task-button-secondary", "Annuleren");
    cancelButton.type = "button";
    cancelButton.addEventListener("click", () => {
      onEditChange(null);
      setFeedback(feedback);
    });
    actions.append(cancelButton);
  }

  form.append(titleField, dateField, timeField, priorityField, recurrenceField, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = {
      title: titleInput.value,
      dueDate: dateInput.value,
      time: timeInput.value,
      priority: priorityInput.value,
      recurrence: recurrenceInput.value
    };

    try {
      const tasks = currentEditingId
        ? updateTask(state.tasks, currentEditingId, values)
        : createTask(state.tasks, values);
      const nextState = { ...state, tasks };
      saveState(nextState);
      onEditChange(null, nextState);
    } catch (error) {
      setFeedback(feedback, error.message || "De taak kon niet worden opgeslagen.");
    }
  });

  section.append(heading, form);
  return section;
}

function createTaskList(state, saveState, onEdit, feedback) {
  const section = createElement("section", "task-panel task-list-panel");
  section.setAttribute("aria-labelledby", "task-list-heading");
  const heading = createElement("h2", "task-panel-title", "Alle taken");
  heading.id = "task-list-heading";
  section.append(heading);

  const priorityOrder = { high: 0, normal: 1, low: 2 };
  const tasks = [...state.tasks].sort((first, second) => {
    const firstDate = first.dueDate || "9999-12-31";
    const secondDate = second.dueDate || "9999-12-31";
    return firstDate.localeCompare(secondDate) ||
      (priorityOrder[first.priority] ?? 1) - (priorityOrder[second.priority] ?? 1) ||
      first.title.localeCompare(second.title, "nl");
  });
  if (tasks.length === 0) {
    section.append(createEmptyState("Je hebt nog geen taken. Voeg hierboven je eerste taak toe.", "task-empty-state"));
    return section;
  }

  const list = createElement("ul", "task-record-list");
  for (const [index, task] of tasks.entries()) {
    const occurrenceId = getTaskOccurrenceId(task);
    const completed = getOccurrenceState(occurrenceId, state.taskEvents);
    const item = createElement("li", "task-record" + (completed ? " is-completed" : ""));
    const main = createElement("div", "task-record-main");
    const checkboxLabel = createElement("label", "task-record-check");
    const checkbox = createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = completed;
    checkbox.addEventListener("change", () => {
      const nextState = {
        ...state,
        taskEvents: appendOccurrenceEvent(
          state.taskEvents,
          occurrenceId,
          checkbox.checked ? "completed" : "reopened"
        )
      };
      try {
        saveState(nextState);
        onEdit(null, nextState);
      } catch (error) {
        onEdit(null, state, error.message || "De wijziging kon niet worden opgeslagen.");
      }
    });
    const taskTitle = createElement("span", "task-record-title", task.title);
    taskTitle.id = "task-record-title-" + index;
    checkboxLabel.append(checkbox, taskTitle);
    main.append(checkboxLabel);

    const details = [];
    if (task.dueDate) details.push(formatLocalDate(task.dueDate, state.settings.dateFormat));
    if (task.time) details.push(formatLocalTime(task.time, state.settings.timeFormat));
    details.push({ high: "Hoge prioriteit", normal: "Normale prioriteit", low: "Lage prioriteit" }[task.priority] ?? "Normale prioriteit");
    if (task.recurrence && task.recurrence !== "none") {
      details.push({ daily: "Dagelijks", weekly: "Wekelijks", monthly: "Maandelijks" }[task.recurrence] ?? "Herhalend");
    }
    if (details.length > 0) main.append(createElement("p", "task-record-details", details.join(" · ")));

    const actions = createElement("div", "task-record-actions");
    const editButton = createElement("button", "task-button task-button-secondary", "Bewerken");
    editButton.type = "button";
    editButton.setAttribute("aria-label", "Taak bewerken");
    editButton.setAttribute("aria-describedby", taskTitle.id);
    editButton.addEventListener("click", () => {
      onEdit(task.id);
      document.querySelector("#task-title")?.focus();
    });
    const deleteButton = createElement("button", "task-button task-button-danger", "Verwijderen");
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", "Taak verwijderen");
    deleteButton.setAttribute("aria-describedby", taskTitle.id);
    deleteButton.addEventListener("click", async () => {
      const confirmed = await requestConfirmation({
        title: "Taak verwijderen?",
        message: "Deze taak wordt verwijderd. De bestaande voltooiingsgeschiedenis blijft bewaard.",
        confirmLabel: "Taak verwijderen"
      });
      if (!confirmed) return;
      try {
        const nextState = deleteTask(state, task.id);
        saveState(nextState);
        onEdit(null, nextState);
      } catch (error) {
        onEdit(null, state, error.message || "De taak kon niet worden verwijderd.");
      }
    });
    actions.append(editButton, deleteButton);
    item.append(main, actions);
    list.append(item);
  }
  section.append(list);
  return section;
}

export function renderTasks(state, saveState, initialEditingId = null) {
  const content = document.querySelector("#page-content");
  if (!content) return;

  let editingId = state.tasks.some((task) => task.id === initialEditingId) ? initialEditingId : null;
  const view = createElement("div", "tasks-view");
  const feedback = createElement("p", "task-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;

  const render = (nextState = state, message = "") => {
    state = nextState;
    const editor = createTaskForm(state, saveState, editingId, (nextEditingId, savedState) => {
      editingId = nextEditingId;
      render(savedState ?? state);
    }, feedback);
    const list = createTaskList(state, saveState, (nextEditingId, savedState, errorMessage) => {
      editingId = nextEditingId;
      render(savedState ?? state, errorMessage ?? "");
    }, feedback);
    view.replaceChildren(feedback, editor, list);
    setFeedback(feedback, message);
  };

  render();
  content.replaceChildren(view);
  if (editingId) document.querySelector("#task-title")?.focus();
}
