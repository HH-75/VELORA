import {
  addLocalDays,
  addLocalMonths,
  formatLocalDate,
  formatLocalTime,
  fromLocalDateKey,
  getMonthGrid,
  getWeekRange,
  getWeekdayLabels,
  toLocalDateKey
} from "../domain/dates.js";
import { getCalendarEvents } from "../domain/calendar.js";
import { calculateProductivity } from "../domain/statistics.js";
import {
  createAppointment,
  deleteAppointment,
  updateAppointment
} from "../domain/appointments.js";
import {
  appendOccurrenceEvent,
  createTask,
  deleteTask,
  getOccurrenceState,
  getTaskOccurrenceId,
  getTaskOccurrences,
  updateTask
} from "../domain/tasks.js";
import {
  createTaskGroup,
  deleteTaskGroup,
  DEFAULT_TASK_GROUPS,
  getTaskGroups,
  UNGROUPED_TASK_GROUP,
  updateTaskGroup
} from "../domain/taskGroups.js";
import { createEmptyState, requestConfirmation } from "../ui.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const ICON_PATHS = {
  search: ["M20 20l-4.5-4.5", "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"],
  bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
  tasks: ["M9 11l2 2 4-4", "M9 18l2 2 4-4", "M4 5h16", "M4 12h2", "M4 19h2"],
  dumbbell: ["M6 5v14", "M18 5v14", "M3 8v8", "M21 8v8", "M6 12h12", "M3 10h3", "M18 10h3", "M3 14h3", "M18 14h3"],
  study: ["M3 9l9-5 9 5-9 5-9-5Z", "M7 11v5c3 2 7 2 10 0v-5", "M21 9v6"],
  work: ["M3 7h18v13H3z", "M8 7V4h8v3", "M3 12h18", "M10 12v2h4v-2"],
  private: ["M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11Z"],
  finances: ["M3 7h18v13H3z", "M3 10h18", "M7 15h4", "M17 15h1", "M7 4h10"],
  ungrouped: ["M4 5h16", "M4 12h16", "M4 19h16"],
  user: ["M20 21a8 8 0 0 0-16 0", "M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  plus: ["M12 5v14", "M5 12h14"],
  edit: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"],
  trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6", "M10 11v5", "M14 11v5"],
  arrowLeft: ["M19 12H5", "M12 19l-7-7 7-7"],
  arrowRight: ["M5 12h14", "M12 5l7 7-7 7"],
  calendar: ["M4 5h16v16H4z", "M8 3v4", "M16 3v4", "M4 10h16"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 6v6l4 2"],
  check: ["M5 12l4 4L19 6"]
};

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createIcon(name, className = "") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const data of ICON_PATHS[name] ?? []) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", data);
    svg.append(path);
  }
  return svg;
}

function setFeedback(feedback, message = "") {
  feedback.textContent = message;
  feedback.hidden = !message;
}

function getToday() {
  return toLocalDateKey(new Date());
}

function getPersistentGroups(state) {
  return state.taskGroups ?? [...DEFAULT_TASK_GROUPS];
}

function getGroupTasks(state, groupId) {
  if (groupId === UNGROUPED_TASK_GROUP.id) return state.tasks.filter((task) => !task.groupId);
  return state.tasks.filter((task) => task.groupId === groupId);
}

function getGroupIconName(groupId) {
  return {
    "default-gym": "dumbbell",
    "default-study": "study",
    "default-work": "work",
    "default-private": "private",
    "default-finances": "finances",
    ungrouped: "ungrouped"
  }[groupId] ?? "tasks";
}

function getDisplayOccurrence(task, today) {
  if ((task.recurrence ?? "none") !== "none") {
    return getTaskOccurrences([task], today, addLocalDays(today, 31))[0] ?? {
      ...task,
      occurrenceId: getTaskOccurrenceId(task),
      dueDate: task.dueDate
    };
  }
  return { ...task, occurrenceId: getTaskOccurrenceId(task), dueDate: task.dueDate };
}

function getTaskDetails(task, state) {
  const details = [];
  if (task.dueDate) details.push(formatLocalDate(task.dueDate, state.settings.dateFormat));
  else details.push("Geen datum");
  if (task.time) details.push(formatLocalTime(task.time, state.settings.timeFormat));
  details.push({ high: "Hoge prioriteit", normal: "Normale prioriteit", low: "Lage prioriteit" }[task.priority] ?? "Normale prioriteit");
  if (task.recurrence && task.recurrence !== "none") {
    details.push({ daily: "Dagelijks", weekly: "Wekelijks", monthly: "Maandelijks" }[task.recurrence] ?? "Herhalend");
  }
  return details.join(" · ");
}

function createTaskRow(occurrence, state, { onToggle, onEdit, onDelete, compact = false } = {}) {
  const task = state.tasks.find((item) => item.id === (occurrence.taskId ?? occurrence.id)) ??
    state.tasks.find((item) => item.id === occurrence.id);
  if (!task) return createElement("li", "task-empty-state", "Deze taak is niet meer beschikbaar.");

  const occurrenceId = occurrence.occurrenceId ?? occurrence.id ?? getTaskOccurrenceId(task, occurrence.dueDate);
  const completed = getOccurrenceState(occurrenceId, state.taskEvents);
  const item = createElement("li", "tasks-record" + (completed ? " is-completed" : "") + (compact ? " is-compact" : ""));
  const main = createElement("div", "tasks-record-main");
  const checkLabel = createElement("label", "tasks-record-check");
  const checkbox = createElement("input", "tasks-record-checkbox");
  checkbox.type = "checkbox";
  checkbox.checked = completed;
  checkbox.setAttribute("aria-label", completed ? `Heropen: ${task.title}` : `Voltooien: ${task.title}`);
  checkbox.addEventListener("change", () => onToggle?.(occurrenceId, checkbox.checked));
  const title = createElement("span", "tasks-record-title", task.title);
  checkLabel.append(checkbox, title);
  main.append(checkLabel);

  const details = createElement("p", "tasks-record-details", getTaskDetails({ ...task, dueDate: occurrence.dueDate ?? task.dueDate }, state));
  main.append(details);
  const actions = createElement("div", "tasks-record-actions");
  const editButton = createElement("button", "tasks-icon-button", "");
  editButton.type = "button";
  editButton.setAttribute("aria-label", `Taak bewerken: ${task.title}`);
  editButton.append(createIcon("edit"));
  editButton.addEventListener("click", () => onEdit?.(task.id));
  const deleteButton = createElement("button", "tasks-icon-button is-danger", "");
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Taak verwijderen: ${task.title}`);
  deleteButton.append(createIcon("trash"));
  deleteButton.addEventListener("click", () => onDelete?.(task.id));
  actions.append(editButton, deleteButton);
  item.append(main, actions);
  return item;
}

function createTaskEditor(state, groups, currentEditingId, initialGroupId, onSubmit, onClose) {
  const dialog = createElement("dialog", "task-editor-dialog");
  dialog.setAttribute("aria-labelledby", "task-editor-heading");
  const panel = createElement("section", "task-panel task-editor");
  const heading = createElement("h2", "task-panel-title", currentEditingId ? "Taak aanpassen" : "Nieuwe taak");
  heading.id = "task-editor-heading";
  const form = createElement("form", "task-form");
  form.noValidate = true;

  const task = currentEditingId ? state.tasks.find((item) => item.id === currentEditingId) : null;
  const field = (labelText, id, type, value, options = null) => {
    const wrap = createElement("div", "task-form-field");
    const label = createElement("label", "", labelText);
    label.htmlFor = id;
    let input;
    if (options) {
      input = document.createElement("select");
      for (const [optionValue, optionLabel] of options) {
        const option = createElement("option", "", optionLabel);
        option.value = optionValue;
        input.append(option);
      }
    } else {
      input = document.createElement("input");
      input.type = type;
    }
    input.className = "task-input";
    input.id = id;
    input.name = id;
    input.value = value ?? "";
    wrap.append(label, input);
    return { wrap, input };
  };

  const title = field("Taak", "task-title", "text", task?.title ?? "");
  title.input.required = true;
  title.input.autocomplete = "off";
  const dueDate = field("Datum", "task-due-date", "date", task?.dueDate ?? "");
  const time = field("Tijd", "task-time", "time", task?.time ?? "");
  const priority = field("Prioriteit", "task-priority", "select", task?.priority ?? "normal", [
    ["low", "Laag"], ["normal", "Normaal"], ["high", "Hoog"]
  ]);
  const recurrence = field("Herhaling", "task-recurrence", "select", task?.recurrence ?? "none", [
    ["none", "Geen"], ["daily", "Dagelijks"], ["weekly", "Wekelijks"], ["monthly", "Maandelijks"]
  ]);
  const groupOptions = [["ungrouped", "Niet ingedeeld"], ...groups.map((group) => [group.id, group.name])];
  const initialTaskGroupId = task
    ? task.groupId ?? UNGROUPED_TASK_GROUP.id
    : initialGroupId ?? UNGROUPED_TASK_GROUP.id;
  const group = field("Taakgroep", "task-group", "select", initialTaskGroupId, groupOptions);
  form.append(title.wrap, dueDate.wrap, time.wrap, priority.wrap, recurrence.wrap, group.wrap);

  const actions = createElement("div", "task-form-actions");
  const submit = createElement("button", "task-button task-button-primary", currentEditingId ? "Bewaren" : "Taak toevoegen");
  submit.type = "submit";
  const cancel = createElement("button", "task-button task-button-secondary", "Annuleren");
  cancel.type = "button";
  cancel.addEventListener("click", onClose);
  actions.append(submit, cancel);
  form.append(actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    onSubmit({
      title: title.input.value,
      dueDate: dueDate.input.value,
      time: time.input.value,
      priority: priority.input.value,
      recurrence: recurrence.input.value,
      groupId: group.input.value === UNGROUPED_TASK_GROUP.id ? null : group.input.value
    });
  });
  panel.append(heading, form);
  dialog.append(panel);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    onClose();
  });
  return dialog;
}

function createAppointmentEditor(state, currentEditingId, initialDate, errorMessage, onSubmit, onClose) {
  const dialog = createElement("dialog", "task-editor-dialog");
  dialog.setAttribute("aria-labelledby", "appointment-editor-heading");
  const panel = createElement("section", "task-panel task-editor");
  const heading = createElement("h2", "task-panel-title", currentEditingId ? "Afspraak aanpassen" : "Nieuwe afspraak");
  heading.id = "appointment-editor-heading";
  const form = createElement("form", "task-form");
  form.noValidate = true;
  const appointment = currentEditingId
    ? state.appointments.find((item) => item.id === currentEditingId)
    : null;
  const field = (labelText, id, type, value) => {
    const wrap = createElement("div", "task-form-field");
    const label = createElement("label", "", labelText);
    label.htmlFor = id;
    const input = document.createElement("input");
    input.className = "task-input";
    input.id = id;
    input.name = id;
    input.type = type;
    input.value = value ?? "";
    wrap.append(label, input);
    return { wrap, input };
  };
  const title = field("Afspraak", "appointment-title", "text", appointment?.title ?? "");
  title.input.required = true;
  title.input.autocomplete = "off";
  const date = field("Datum", "appointment-date", "date", appointment?.date ?? initialDate);
  date.input.required = true;
  const time = field("Tijd", "appointment-time", "time", appointment?.time ?? "");
  time.input.required = true;
  const feedback = createElement("p", "task-feedback appointment-form-feedback", errorMessage);
  feedback.setAttribute("role", "alert");
  feedback.hidden = !errorMessage;
  form.append(title.wrap, date.wrap, time.wrap, feedback);

  const actions = createElement("div", "task-form-actions");
  const submit = createElement("button", "task-button task-button-primary", currentEditingId ? "Bewaren" : "Afspraak toevoegen");
  submit.type = "submit";
  const cancel = createElement("button", "task-button task-button-secondary", "Annuleren");
  cancel.type = "button";
  cancel.addEventListener("click", onClose);
  actions.append(submit, cancel);
  form.append(actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    onSubmit({ title: title.input.value, date: date.input.value, time: time.input.value });
  });
  panel.append(heading, form);
  dialog.append(panel);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    onClose();
  });
  return dialog;
}

function createHeaderControls(state, actions) {
  const controls = createElement("div", "tasks-header-controls");
  const searchWrap = createElement("div", "tasks-search-wrap");
  const search = document.createElement("input");
  search.className = "tasks-search-input";
  search.type = "search";
  search.placeholder = "Zoeken in je taken...";
  search.setAttribute("aria-label", "Zoeken in je taken");
  search.autocomplete = "off";
  const searchIcon = createIcon("search", "tasks-search-icon");
  const results = createElement("div", "tasks-search-results");
  results.hidden = true;
  searchWrap.append(search, searchIcon, results);

  const notificationWrap = createElement("div", "tasks-notification-wrap");
  const notifications = createElement("button", "tasks-header-icon-button", "");
  notifications.type = "button";
  notifications.setAttribute("aria-label", "Meldingen");
  notifications.setAttribute("aria-expanded", "false");
  notifications.append(createIcon("bell"));
  const notificationPanel = createElement("div", "tasks-notification-panel");
  notificationPanel.hidden = true;
  notificationPanel.setAttribute("role", "status");
  notificationWrap.append(notifications, notificationPanel);

  const profile = createElement("div", "tasks-profile-fallback");
  profile.setAttribute("role", "img");
  profile.setAttribute("aria-label", "Profiel niet ingesteld");
  profile.append(createIcon("user"));
  controls.append(searchWrap, notificationWrap, profile);

  function renderSearchResults() {
    const query = search.value.trim().toLocaleLowerCase("nl");
    results.replaceChildren();
    if (!query) {
      results.hidden = true;
      return;
    }
    const matches = state.tasks.filter((task) => task.title.toLocaleLowerCase("nl").includes(query)).slice(0, 6);
    results.hidden = false;
    if (!matches.length) {
      results.append(createElement("p", "tasks-search-empty", "Geen taken gevonden."));
      return;
    }
    for (const task of matches) {
      const result = createElement("button", "tasks-search-result", task.title);
      result.type = "button";
      result.addEventListener("click", () => actions.edit(task.id));
      results.append(result);
    }
  }

  function renderNotifications() {
    const today = getToday();
    const todayTasks = getTaskOccurrences(state.tasks, today, today)
      .filter((task) => !getOccurrenceState(task.occurrenceId, state.taskEvents));
    const overdueTasks = state.tasks.filter((task) =>
      (task.recurrence ?? "none") === "none" &&
      task.dueDate && task.dueDate < today &&
      !getOccurrenceState(getTaskOccurrenceId(task), state.taskEvents)
    );
    const messages = [
      ...overdueTasks.map((task) => ({ task, label: "Achterstallig" })),
      ...todayTasks.map((task) => ({ task, label: "Vandaag" }))
    ];
    notificationPanel.replaceChildren();
    notificationPanel.append(createElement("h2", "tasks-notification-title", "Taakmeldingen"));
    if (!messages.length) {
      notificationPanel.append(createElement("p", "tasks-search-empty", "Geen openstaande taakmeldingen."));
    } else {
      const list = createElement("ul", "tasks-notification-list");
      for (const { task, label } of messages) {
        const item = createElement("li", "tasks-notification-item");
        const button = createElement("button", "tasks-notification-link", task.title);
        button.type = "button";
        button.addEventListener("click", () => actions.edit(task.id));
        item.append(createElement("span", "tasks-notification-label", label), button);
        list.append(item);
      }
      notificationPanel.append(list);
    }
  }

  search.addEventListener("input", renderSearchResults);
  notifications.addEventListener("click", () => {
    const isOpen = notificationPanel.hidden;
    notificationPanel.hidden = !isOpen;
    notifications.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) renderNotifications();
  });
  return controls;
}

function createTabs(activeTab, onSelect) {
  const tabs = createElement("div", "tasks-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Taken en planning");
  const entries = [
    ["tasks", "Taken"],
    ["day", "Planning (Dag)"],
    ["week", "Planning (Week)"],
    ["month", "Planning (Maand)"]
  ];
  for (const [id, label] of entries) {
    const tab = createElement("button", "tasks-tab" + (activeTab === id ? " is-active" : ""), label);
    tab.type = "button";
    tab.id = `tasks-tab-${id}`;
    tab.dataset.tab = id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(activeTab === id));
    tab.setAttribute("aria-controls", "tasks-tab-panel");
    tab.tabIndex = activeTab === id ? 0 : -1;
    tab.addEventListener("click", () => onSelect(id));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextId = entries[(entries.findIndex(([entryId]) => entryId === id) + direction + entries.length) % entries.length][0];
      onSelect(nextId);
    });
    tabs.append(tab);
  }
  return tabs;
}

function createTaskGroupsPanel(state, selectedGroupId, onSelect, onNewGroup, groupFormMode, onSaveGroup, onCancelGroup) {
  const panel = createElement("section", "task-panel tasks-groups-panel");
  panel.setAttribute("aria-labelledby", "task-groups-heading");
  const title = createElement("h2", "tasks-panel-title", "Taakgroepen");
  title.id = "task-groups-heading";
  const groups = getTaskGroups(state);
  const list = createElement("ul", "tasks-group-list");
  for (const [index, group] of groups.entries()) {
    const item = createElement("li", "tasks-group-item");
    const button = createElement("button", "tasks-group-option" + (group.id === selectedGroupId ? " is-selected" : ""));
    button.type = "button";
    button.setAttribute("aria-pressed", String(group.id === selectedGroupId));
    const iconName = getGroupIconName(group.id);
    const count = getGroupTasks(state, group.id).length;
    const copy = createElement("span", "tasks-group-copy");
    copy.append(createElement("span", "tasks-group-name", group.name));
    copy.append(createElement("span", "tasks-group-count", `${count} ${count === 1 ? "taak" : "taken"}`));
    button.append(createIcon(iconName, "tasks-group-icon"), copy);
    button.addEventListener("click", () => onSelect(group.id));
    item.append(button);
    list.append(item);
  }
  panel.append(title, list);

  if (groupFormMode) {
    const form = createElement("form", "tasks-group-form");
    form.noValidate = true;
    const input = document.createElement("input");
    input.className = "task-input";
    input.type = "text";
    input.maxLength = 40;
    input.required = true;
    input.autocomplete = "off";
    input.value = groupFormMode.type === "edit"
      ? groups.find((group) => group.id === groupFormMode.groupId)?.name ?? ""
      : "";
    input.setAttribute("aria-label", "Naam van de taakgroep");
    const actions = createElement("div", "task-form-actions");
    const save = createElement("button", "task-button task-button-primary", "Bewaren");
    save.type = "submit";
    const cancel = createElement("button", "task-button task-button-secondary", "Annuleren");
    cancel.type = "button";
    cancel.addEventListener("click", onCancelGroup);
    actions.append(save, cancel);
    form.append(input, actions);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      onSaveGroup(input.value);
    });
    panel.append(form);
    queueMicrotask(() => input.focus());
  } else {
    const add = createElement("button", "tasks-new-group-button", "Nieuwe groep");
    add.type = "button";
    add.prepend(createIcon("plus"));
    add.addEventListener("click", onNewGroup);
    panel.append(add);
  }
  return panel;
}

function createGroupDetailPanel(state, group, onAddTask, onRename, onDelete, onToggle, onEdit, onDeleteTask) {
  const panel = createElement("section", "task-panel tasks-group-detail");
  panel.setAttribute("aria-labelledby", "selected-group-heading");
  const groupTasks = getGroupTasks(state, group.id);
  const header = createElement("div", "tasks-group-detail-header");
  const heading = createElement("div", "tasks-group-detail-copy");
  const groupIcon = createIcon(getGroupIconName(group.id), "tasks-selected-group-icon");
  const title = createElement("h2", "tasks-group-detail-title", group.name);
  title.id = "selected-group-heading";
  const subtitle = createElement("p", "tasks-group-detail-subtitle", `${groupTasks.length} ${groupTasks.length === 1 ? "taak" : "taken"} in deze groep`);
  heading.append(groupIcon, createElement("div", "tasks-group-heading-copy"));
  heading.lastChild.append(title, subtitle);
  const actions = createElement("div", "tasks-group-actions");
  if (group.id !== UNGROUPED_TASK_GROUP.id) {
    const rename = createElement("button", "tasks-icon-button", "");
    rename.type = "button";
    rename.setAttribute("aria-label", `Groep bewerken: ${group.name}`);
    rename.append(createIcon("edit"));
    rename.addEventListener("click", onRename);
    const remove = createElement("button", "tasks-icon-button is-danger", "");
    remove.type = "button";
    remove.setAttribute("aria-label", `Groep verwijderen: ${group.name}`);
    remove.append(createIcon("trash"));
    remove.addEventListener("click", onDelete);
    actions.append(rename, remove);
  }
  const addTask = createElement("button", "task-button task-button-primary tasks-add-task-button", "Taak toevoegen");
  addTask.type = "button";
  addTask.prepend(createIcon("plus"));
  addTask.addEventListener("click", onAddTask);
  actions.append(addTask);
  header.append(heading, actions);

  const today = getToday();
  const week = getWeekRange(today, 1);
  const weeklyOccurrences = week
    ? getTaskOccurrences(groupTasks, week.start, week.end)
    : [];
  const productivity = week
    ? calculateProductivity(weeklyOccurrences, state.taskEvents, week.start, week.end)
    : { available: false, percentage: null, completed: 0, due: 0 };
  const nextRepeating = getTaskOccurrences(
    groupTasks.filter((task) => task.recurrence && task.recurrence !== "none"),
    today,
    addLocalDays(today, 31)
  )[0];
  const metrics = createElement("div", "tasks-group-metrics");
  const progressCard = createElement("div", "tasks-group-metric-card");
  const progressHeader = createElement("div", "tasks-metric-heading");
  progressHeader.append(createElement("span", "tasks-metric-label", "Voortgang deze week"));
  progressHeader.append(createElement("span", "tasks-metric-value", productivity.available
    ? `${productivity.completed}/${productivity.due}`
    : "—"));
  const progress = document.createElement("progress");
  progress.className = "tasks-progress";
  progress.max = 100;
  progress.value = productivity.available ? productivity.percentage : 0;
  progress.setAttribute("aria-label", productivity.available
    ? `${productivity.completed} van ${productivity.due} taken deze week voltooid`
    : "Geen taken gepland deze week");
  const progressDetail = createElement("p", "tasks-metric-detail", productivity.available
    ? `${Math.round(productivity.percentage)}% voltooid`
    : "Geen taken gepland deze week");
  progressCard.append(progressHeader, progress, progressDetail);

  const nextCard = createElement("div", "tasks-group-metric-card tasks-next-task");
  nextCard.append(createElement("span", "tasks-metric-label", "Eerstvolgende herhaling"));
  nextCard.append(createElement("strong", "tasks-next-task-title", nextRepeating?.title ?? "Geen herhaling gepland"));
  nextCard.append(createElement("span", "tasks-metric-detail", nextRepeating
    ? `${formatLocalDate(nextRepeating.dueDate, state.settings.dateFormat)}${nextRepeating.time ? " · " + formatLocalTime(nextRepeating.time, state.settings.timeFormat) : ""}`
    : "Voeg een herhalende taak toe."));
  metrics.append(progressCard, nextCard);

  const taskSectionHeader = createElement("div", "tasks-group-list-heading");
  taskSectionHeader.append(createElement("h3", "tasks-subheading", "Taken in deze groep"));
  const recurringCount = groupTasks.filter((task) => task.recurrence && task.recurrence !== "none").length;
  taskSectionHeader.append(createElement("span", "tasks-group-recurring-count", `${recurringCount} herhalend`));
  const list = createElement("ul", "tasks-group-task-list");
  if (!groupTasks.length) {
    list.append(createElement("li", "task-empty-state", "Nog geen taken in deze groep."));
  } else {
    for (const task of groupTasks) {
      list.append(createTaskRow(getDisplayOccurrence(task, today), state, {
        onToggle,
        onEdit,
        onDeleteTask,
        compact: true
      }));
    }
  }
  panel.append(header, metrics, taskSectionHeader, list);
  return panel;
}

function createTodayTasksPanel(state, date, actions) {
  const panel = createElement("section", "task-panel tasks-today-panel");
  panel.setAttribute("aria-labelledby", "tasks-today-heading");
  const header = createElement("div", "tasks-panel-heading-row");
  const title = createElement("h2", "tasks-panel-title", date === getToday()
    ? "Alle taken (vandaag)"
    : `Taken op ${formatLocalDate(date, state.settings.dateFormat)}`);
  title.id = "tasks-today-heading";
  header.append(title);
  const add = createElement("button", "tasks-small-add-button", "Taak");
  add.type = "button";
  add.addEventListener("click", actions.add);
  header.append(add);
  panel.append(header);
  const occurrences = getTaskOccurrences(state.tasks, date, date);
  const list = createElement("ul", "tasks-daily-list");
  if (!occurrences.length) {
    list.append(createElement("li", "task-empty-state", "Geen taken gepland voor deze dag."));
  } else {
    for (const occurrence of occurrences) list.append(createTaskRow(occurrence, state, actions));
  }
  panel.append(list);
  return panel;
}

function createTimelinePanel(state, date, actions, titleText = "Dagplanning") {
  const panel = createElement("section", "task-panel tasks-timeline-panel");
  panel.setAttribute("aria-labelledby", "tasks-timeline-heading");
  const title = createElement("h2", "tasks-panel-title", titleText);
  title.id = "tasks-timeline-heading";
  const heading = createElement("div", "tasks-timeline-heading");
  const addAppointment = createElement("button", "tasks-small-add-button", "Afspraak toevoegen");
  addAppointment.type = "button";
  addAppointment.addEventListener("click", () => actions.addAppointment(date));
  heading.append(title, addAppointment);
  panel.append(heading);
  const events = getCalendarEvents(state, date, date).get(date) ?? [];
  const list = createElement("ol", "tasks-timeline-list");
  if (!events.length) {
    list.append(createElement("li", "task-empty-state", "Geen taken of afspraken gepland."));
  } else {
    for (const event of events) {
      const item = createElement("li", "tasks-timeline-item" + (event.kind === "appointment" ? " is-appointment" : ""));
      const time = createElement("time", "tasks-timeline-time", event.time
        ? formatLocalTime(event.time, state.settings.timeFormat)
        : "—");
      if (event.time) time.dateTime = event.time;
      const marker = createElement("span", "tasks-timeline-marker");
      const copy = createElement("div", "tasks-timeline-copy");
      copy.append(createElement("span", "tasks-timeline-kind", event.kind === "task" ? "Taak" : "Afspraak"));
      if (event.kind === "task") {
        const occurrence = {
          id: event.taskId,
          taskId: event.taskId,
          occurrenceId: event.id,
          dueDate: date
        };
        copy.append(createElement("span", "tasks-timeline-title", event.title));
        const checkbox = createElement("input", "tasks-timeline-checkbox");
        checkbox.type = "checkbox";
        checkbox.checked = event.completed;
        checkbox.setAttribute("aria-label", event.completed ? `Heropen: ${event.title}` : `Voltooien: ${event.title}`);
        checkbox.addEventListener("change", () => actions.toggle(occurrence.occurrenceId, checkbox.checked));
        const edit = createElement("button", "tasks-timeline-edit", "Bewerken");
        edit.type = "button";
        edit.addEventListener("click", () => actions.edit(event.taskId));
        item.append(time, marker, copy, checkbox, edit);
      } else {
        copy.append(createElement("span", "tasks-timeline-title", event.title));
        const appointmentActions = createElement("div", "tasks-appointment-actions");
        const edit = createElement("button", "tasks-icon-button", "");
        edit.type = "button";
        edit.setAttribute("aria-label", `Afspraak bewerken: ${event.title}`);
        edit.append(createIcon("edit"));
        edit.addEventListener("click", () => actions.editAppointment(event.id));
        const remove = createElement("button", "tasks-icon-button is-danger", "");
        remove.type = "button";
        remove.setAttribute("aria-label", `Afspraak verwijderen: ${event.title}`);
        remove.append(createIcon("trash"));
        remove.addEventListener("click", () => actions.deleteAppointment(event.id));
        appointmentActions.append(edit, remove);
        item.append(time, marker, copy, appointmentActions);
      }
      list.append(item);
    }
  }
  panel.append(list);
  return panel;
}

function createDateControls(title, date, onPrevious, onNext, onToday, onAddTask, onAddAppointment = null) {
  const header = createElement("div", "tasks-planning-heading");
  const copy = createElement("div", "tasks-planning-copy");
  copy.append(createElement("h2", "tasks-panel-title", title));
  copy.append(createElement("p", "tasks-planning-date", date));
  const controls = createElement("div", "tasks-date-controls");
  const previous = createElement("button", "tasks-icon-button", "");
  previous.type = "button";
  previous.setAttribute("aria-label", "Vorige periode");
  previous.append(createIcon("arrowLeft"));
  previous.addEventListener("click", onPrevious);
  const today = createElement("button", "task-button task-button-secondary", "Vandaag");
  today.type = "button";
  today.addEventListener("click", onToday);
  const next = createElement("button", "tasks-icon-button", "");
  next.type = "button";
  next.setAttribute("aria-label", "Volgende periode");
  next.append(createIcon("arrowRight"));
  next.addEventListener("click", onNext);
  const add = createElement("button", "task-button task-button-primary tasks-add-task-button", "Taak toevoegen");
  add.type = "button";
  add.prepend(createIcon("plus"));
  add.addEventListener("click", onAddTask);
  controls.append(previous, today, next, add);
  if (onAddAppointment) {
    const addAppointment = createElement("button", "task-button task-button-secondary tasks-add-appointment-button", "Afspraak toevoegen");
    addAppointment.type = "button";
    addAppointment.addEventListener("click", onAddAppointment);
    controls.append(addAppointment);
  }
  header.append(copy, controls);
  return header;
}

function createDayPlanning(state, selectedDate, actions) {
  const panel = createElement("div", "tasks-planning-view");
  const label = new Intl.DateTimeFormat("nl-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    .format(fromLocalDateKey(selectedDate));
  panel.append(createDateControls(
    "Dagplanning",
    label.charAt(0).toLocaleUpperCase("nl") + label.slice(1),
    () => actions.setDate(addLocalDays(selectedDate, -1), "day"),
    () => actions.setDate(addLocalDays(selectedDate, 1), "day"),
    actions.goToday,
    actions.add
  ));
  const row = createElement("div", "tasks-planning-row");
  row.append(createTodayTasksPanel(state, selectedDate, actions));
  row.append(createTimelinePanel(state, selectedDate, actions, "Tijdlijn van de dag"));
  panel.append(row);
  return panel;
}

function createWeekPlanning(state, selectedDate, actions) {
  const panel = createElement("div", "tasks-planning-view");
  const range = getWeekRange(selectedDate, state.settings.firstDayOfWeek);
  const rangeLabel = `${formatLocalDate(range.start, state.settings.dateFormat)} – ${formatLocalDate(range.end, state.settings.dateFormat)}`;
  panel.append(createDateControls(
    "Weekplanning",
    rangeLabel,
    () => actions.setDate(addLocalDays(selectedDate, -7), "week"),
    () => actions.setDate(addLocalDays(selectedDate, 7), "week"),
    actions.goToday,
    actions.add,
    () => actions.addAppointment(selectedDate)
  ));
  const events = getCalendarEvents(state, range.start, range.end);
  const grid = createElement("div", "tasks-week-grid");
  const dates = Array.from({ length: 7 }, (_, index) => addLocalDays(range.start, index));
  for (const [index, date] of dates.entries()) {
    const day = createElement("section", "tasks-week-day" + (date === getToday() ? " is-today" : ""));
    day.setAttribute("aria-label", formatLocalDate(date, state.settings.dateFormat));
    const openDay = createElement("button", "tasks-week-day-select");
    openDay.type = "button";
    openDay.setAttribute("aria-label", `Bekijk ${formatLocalDate(date, state.settings.dateFormat)}`);
    openDay.append(createElement("span", "tasks-week-day-name", getWeekdayLabels(state.settings.firstDayOfWeek)[index]));
    openDay.append(createElement("span", "tasks-week-day-date", String(fromLocalDateKey(date).getDate())));
    openDay.addEventListener("click", () => actions.setDate(date, "day"));
    day.append(openDay);
    const list = createElement("ul", "tasks-week-events");
    for (const event of events.get(date) ?? []) {
      const item = createElement("li", "tasks-week-event" + (event.kind === "appointment" ? " is-appointment" : ""));
      if (event.kind === "task") {
        const taskButton = createElement("button", "tasks-week-event-title", event.title);
        taskButton.type = "button";
        taskButton.addEventListener("click", () => actions.edit(event.taskId));
        item.append(taskButton);
      } else {
        const appointmentButton = createElement("button", "tasks-week-event-title", event.title);
        appointmentButton.type = "button";
        appointmentButton.addEventListener("click", () => actions.editAppointment(event.id));
        item.append(appointmentButton);
      }
      if (event.time) item.append(createElement("span", "tasks-week-event-time", formatLocalTime(event.time, state.settings.timeFormat)));
      list.append(item);
    }
    if (!list.children.length) list.append(createElement("li", "tasks-week-empty", "Geen items"));
    day.append(list);
    grid.append(day);
  }
  panel.append(grid);
  return panel;
}

function createMonthPlanning(state, selectedDate, actions) {
  const panel = createElement("div", "tasks-planning-view");
  const monthDate = fromLocalDateKey(selectedDate);
  const monthLabel = new Intl.DateTimeFormat("nl-BE", { month: "long", year: "numeric" }).format(monthDate);
  const monthTitle = monthLabel.charAt(0).toLocaleUpperCase("nl") + monthLabel.slice(1);
  panel.append(createDateControls(
    "Maandplanning",
    monthTitle,
    () => actions.setDate(addLocalMonths(selectedDate, -1), "month"),
    () => actions.setDate(addLocalMonths(selectedDate, 1), "month"),
    actions.goToday,
    actions.add,
    () => actions.addAppointment(selectedDate)
  ));
  const labels = createElement("div", "tasks-month-weekdays");
  for (const label of getWeekdayLabels(state.settings.firstDayOfWeek)) labels.append(createElement("span", "", label));
  const grid = createElement("div", "tasks-month-grid");
  const dates = getMonthGrid(selectedDate, state.settings.firstDayOfWeek);
  const events = dates.length ? getCalendarEvents(state, dates[0], dates.at(-1)) : new Map();
  for (const date of dates) {
    const dayDate = fromLocalDateKey(date);
    const button = createElement("button", "tasks-month-day" +
      (dayDate.getMonth() === monthDate.getMonth() ? "" : " is-outside") +
      (date === selectedDate ? " is-selected" : "") +
      (date === getToday() ? " is-today" : ""));
    button.type = "button";
    button.setAttribute("aria-label", formatLocalDate(date, state.settings.dateFormat));
    button.append(createElement("span", "tasks-month-day-number", String(dayDate.getDate())));
    const count = events.get(date)?.length ?? 0;
    if (count) button.append(createElement("span", "tasks-month-count", `${count} ${count === 1 ? "item" : "items"}`));
    button.addEventListener("click", () => actions.setDate(date, "day"));
    grid.append(button);
  }
  panel.append(labels, grid);
  return panel;
}

export function renderTasks(initialState, saveState, initialEditingId = null) {
  const content = document.querySelector("#page-content");
  if (!content) return;

  let state = initialState;
  let activeTab = "tasks";
  let selectedDate = getToday();
  let selectedGroupId = getTaskGroups(state)[0]?.id ?? UNGROUPED_TASK_GROUP.id;
  let editingId = state.tasks.some((task) => task.id === initialEditingId) ? initialEditingId : null;
  let editingAppointmentId = null;
  let addingTask = false;
  let addingAppointment = false;
  let appointmentError = "";
  let appointmentInitialDate = selectedDate;
  let groupFormMode = null;
  const view = createElement("div", "tasks-view");
  const feedback = createElement("p", "task-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;

  const setTaskCompletion = (occurrenceId, completed) => {
    try {
      const nextState = {
        ...state,
        taskEvents: appendOccurrenceEvent(state.taskEvents, occurrenceId, completed ? "completed" : "reopened")
      };
      saveState(nextState);
      render(nextState);
    } catch (error) {
      render(state, error.message || "De taakstatus kon niet worden opgeslagen.");
    }
  };

  const editTask = (taskId) => {
    editingId = taskId;
    addingTask = false;
    addingAppointment = false;
    editingAppointmentId = null;
    appointmentError = "";
    render();
    document.querySelector("#task-title")?.focus();
  };

  const removeTask = async (taskId) => {
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task) return;
    const confirmed = await requestConfirmation({
      title: "Taak verwijderen?",
      message: "Deze taak wordt verwijderd. De bestaande voltooiingsgeschiedenis blijft bewaard.",
      confirmLabel: "Taak verwijderen"
    });
    if (!confirmed) return;
    try {
      const nextState = deleteTask(state, taskId);
      saveState(nextState);
      render(nextState);
    } catch (error) {
      render(state, error.message || "De taak kon niet worden verwijderd.");
    }
  };

  const editAppointment = (appointmentId) => {
    editingAppointmentId = appointmentId;
    addingAppointment = false;
    addingTask = false;
    editingId = null;
    render();
    document.querySelector("#appointment-title")?.focus();
  };

  const removeAppointment = async (appointmentId) => {
    const appointment = state.appointments.find((item) => item.id === appointmentId);
    if (!appointment) return;
    const confirmed = await requestConfirmation({
      title: "Afspraak verwijderen?",
      message: "Deze afspraak wordt uit je planning verwijderd.",
      confirmLabel: "Afspraak verwijderen"
    });
    if (!confirmed) return;
    try {
      const nextState = { ...state, appointments: deleteAppointment(state.appointments, appointmentId) };
      saveState(nextState);
      render(nextState);
    } catch (error) {
      render(state, error.message || "De afspraak kon niet worden verwijderd.");
    }
  };

  function render(nextState = state, message = "", focusActiveTab = false) {
    state = nextState;
    const title = document.querySelector(".page-header h1");
    if (title) {
      title.replaceChildren(createIcon("tasks", "tasks-title-icon"), document.createTextNode("Taken & Planning"));
    }
    const subtitle = document.querySelector(".page-header .page-subtitle");
    if (subtitle) subtitle.textContent = "Plan je taken, volg je voortgang en houd overzicht op je dag.";

    const groups = getTaskGroups(state);
    if (!groups.some((group) => group.id === selectedGroupId)) selectedGroupId = groups[0]?.id ?? UNGROUPED_TASK_GROUP.id;
    const controls = createHeaderControls(state, { edit: editTask });
    const tabs = createTabs(activeTab, (nextTab) => {
      activeTab = nextTab;
      render(state, "", true);
    });
    const workspace = createElement("div", "tasks-tab-panel");
    workspace.id = "tasks-tab-panel";
    workspace.setAttribute("role", "tabpanel");
    workspace.setAttribute("aria-labelledby", `tasks-tab-${activeTab}`);
    const actions = {
      add: () => {
        editingId = null;
        addingTask = true;
        addingAppointment = false;
        editingAppointmentId = null;
        appointmentError = "";
        render();
      },
      addAppointment: (date) => {
        editingId = null;
        addingTask = false;
        editingAppointmentId = null;
        addingAppointment = true;
        appointmentError = "";
        appointmentInitialDate = date ?? selectedDate;
        render();
      },
      editAppointment,
      deleteAppointment: removeAppointment,
      edit: editTask,
      delete: removeTask,
      toggle: setTaskCompletion,
      setDate: (date, tab) => {
        selectedDate = date;
        activeTab = tab;
        render();
      },
      goToday: () => {
        selectedDate = getToday();
        render();
      }
    };

    if (activeTab === "tasks") {
      const top = createElement("div", "tasks-top-grid");
      const groupsPanel = createTaskGroupsPanel(
        state,
        selectedGroupId,
        (groupId) => {
          selectedGroupId = groupId;
          groupFormMode = null;
          render();
        },
        () => {
          groupFormMode = { type: "new" };
          render();
        },
        groupFormMode,
        (name) => {
          try {
            const baseGroups = getPersistentGroups(state);
            const taskGroups = groupFormMode.type === "edit"
              ? updateTaskGroup(baseGroups, groupFormMode.groupId, name)
              : createTaskGroup(baseGroups, name);
            const nextState = { ...state, taskGroups };
            saveState(nextState);
            groupFormMode = null;
            render(nextState);
          } catch (error) {
            render(state, error.message || "De taakgroep kon niet worden opgeslagen.");
          }
        },
        () => {
          groupFormMode = null;
          render();
        }
      );
      const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? UNGROUPED_TASK_GROUP;
      const detail = createGroupDetailPanel(
        state,
        selectedGroup,
        actions.add,
        () => {
          groupFormMode = { type: "edit", groupId: selectedGroup.id };
          render();
        },
        async () => {
          const confirmed = await requestConfirmation({
            title: "Taakgroep verwijderen?",
            message: "De taken blijven bewaard en worden onder Niet ingedeeld geplaatst.",
            confirmLabel: "Groep verwijderen"
          });
          if (!confirmed) return;
          try {
            const nextState = deleteTaskGroup({ ...state, taskGroups: getPersistentGroups(state) }, selectedGroup.id);
            saveState(nextState);
            selectedGroupId = getTaskGroups(nextState)[0]?.id ?? UNGROUPED_TASK_GROUP.id;
            render(nextState);
          } catch (error) {
            render(state, error.message || "De taakgroep kon niet worden verwijderd.");
          }
        },
        actions.toggle,
        actions.edit,
        actions.delete
      );
      top.append(groupsPanel, detail);

      const bottom = createElement("div", "tasks-bottom-grid");
      bottom.append(createTodayTasksPanel(state, getToday(), actions));
      bottom.append(createTimelinePanel(state, getToday(), actions));
      workspace.append(top, bottom);
    } else if (activeTab === "day") {
      workspace.append(createDayPlanning(state, selectedDate, actions));
    } else if (activeTab === "week") {
      workspace.append(createWeekPlanning(state, selectedDate, actions));
    } else {
      workspace.append(createMonthPlanning(state, selectedDate, actions));
    }

    const dialog = createTaskEditor(
      state,
      getPersistentGroups(state),
      editingId,
      selectedGroupId,
      (values) => {
        try {
          const tasks = editingId
            ? updateTask(state.tasks, editingId, values)
            : createTask(state.tasks, values);
          const nextState = {
            ...state,
            taskGroups: state.taskGroups ?? getPersistentGroups(state),
            tasks
          };
          saveState(nextState);
          editingId = null;
          addingTask = false;
          render(nextState);
        } catch (error) {
          render(state, error.message || "De taak kon niet worden opgeslagen.");
        }
      },
      () => {
        editingId = null;
        addingTask = false;
        render();
        document.querySelector(".tasks-add-task-button, .tasks-small-add-button")?.focus();
      },
    );
    const appointmentDialog = createAppointmentEditor(
      state,
      editingAppointmentId,
      appointmentInitialDate,
      appointmentError,
      (values) => {
        try {
          const appointments = editingAppointmentId
            ? updateAppointment(state.appointments, editingAppointmentId, values)
            : createAppointment(state.appointments, values);
          const nextState = { ...state, appointments };
          saveState(nextState);
          editingAppointmentId = null;
          addingAppointment = false;
          appointmentError = "";
          render(nextState);
        } catch (error) {
          appointmentError = error.message || "De afspraak kon niet worden opgeslagen.";
          render(state);
        }
      },
      () => {
        editingAppointmentId = null;
        addingAppointment = false;
        appointmentError = "";
        render();
        document.querySelector(".tasks-add-appointment-button, .tasks-small-add-button")?.focus();
      }
    );
    view.replaceChildren(controls, tabs, feedback, workspace, dialog, appointmentDialog);
    setFeedback(feedback, message);
    if (editingId || addingTask) {
      dialog.showModal();
      if (!message) dialog.querySelector("#task-title")?.focus();
    }
    if (editingAppointmentId || addingAppointment) {
      appointmentDialog.showModal();
      if (!message) appointmentDialog.querySelector("#appointment-title")?.focus();
    }
    if (focusActiveTab) view.querySelector(`[data-tab="${activeTab}"]`)?.focus();
  }

  content.replaceChildren(view);
  render();
  if (editingId) document.querySelector("#task-title")?.focus();
}
