import { createAppointment, deleteAppointment, updateAppointment } from "../domain/appointments.js";
import { getCalendarEvents } from "../domain/calendar.js";
import {
  addLocalDays,
  addLocalMonths,
  formatLocalTime,
  fromLocalDateKey,
  getMonthGrid,
  getWeekRange,
  getWeekdayLabels,
  toLocalDateKey
} from "../domain/dates.js";
import {
  appendOccurrenceEvent
} from "../domain/tasks.js";
import { createEmptyState, requestConfirmation } from "../ui.js";

function element(tagName, className = "", text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function localDateLabel(dateKey, options = { weekday: "long", day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("nl-BE", options).format(fromLocalDateKey(dateKey));
}

function getPeriodRange(dateKey, mode, firstDay) {
  if (mode === "month") {
    const days = getMonthGrid(dateKey, firstDay);
    return { start: days[0], end: days.at(-1), days };
  }
  if (mode === "week") {
    const range = getWeekRange(dateKey, firstDay);
    const days = Array.from({ length: 7 }, (_, index) => addLocalDays(range.start, index));
    return { ...range, days };
  }
  const days = Array.from({ length: 7 }, (_, index) => addLocalDays(dateKey, index));
  return { start: days[0], end: days.at(-1), days };
}

function renderEventChip(event) {
  const priorityClass = event.kind === "task" ? " priority-" + event.priority : "";
  const chip = element("span", "calendar-event-chip " + (event.kind === "task" ? "is-task" : "is-appointment") + priorityClass, event.title);
  if (event.kind === "task" && event.completed) chip.classList.add("is-completed");
  return chip;
}

function renderMonthGrid(state, selectedDate, period, events, onSelectDate) {
  const section = element("section", "calendar-panel calendar-month-panel");
  section.setAttribute("aria-label", "Maandoverzicht");
  const weekdays = element("div", "calendar-weekday-grid");
  for (const label of getWeekdayLabels(state.settings.firstDayOfWeek)) {
    weekdays.append(element("span", "calendar-weekday", label));
  }
  const grid = element("ol", "calendar-month-grid");
  const currentMonth = selectedDate.slice(0, 7);
  const today = toLocalDateKey(new Date());
  for (const dateKey of period.days) {
    const listItem = element("li", "calendar-day-cell");
    const dayEvents = events.get(dateKey) ?? [];
    const select = element("button", "calendar-day-select", String(Number(dateKey.slice(-2))));
    select.type = "button";
    select.setAttribute("aria-label", localDateLabel(dateKey, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + ", " + dayEvents.length + (dayEvents.length === 1 ? " item" : " items"));
    select.classList.toggle("is-selected", dateKey === selectedDate);
    select.classList.toggle("is-today", dateKey === today);
    select.classList.toggle("is-outside-month", dateKey.slice(0, 7) !== currentMonth);
    select.addEventListener("click", () => onSelectDate(dateKey));
    const chips = element("span", "calendar-day-events");
    for (const event of dayEvents.slice(0, 3)) chips.append(renderEventChip(event));
    if (dayEvents.length > 3) chips.append(element("span", "calendar-event-more", "+" + (dayEvents.length - 3)));
    select.append(chips);
    listItem.append(select);
    grid.append(listItem);
  }
  section.append(weekdays, grid);
  return section;
}

function renderWeekGrid(state, selectedDate, period, events, onSelectDate) {
  const section = element("section", "calendar-panel calendar-week-panel");
  section.setAttribute("aria-label", "Weekoverzicht");
  const grid = element("div", "calendar-week-grid");
  const today = toLocalDateKey(new Date());
  for (const dateKey of period.days) {
    const column = element("section", "calendar-week-column");
    column.setAttribute("aria-label", localDateLabel(dateKey));
    const heading = element("button", "calendar-week-heading", localDateLabel(dateKey, { weekday: "short", day: "numeric" }));
    heading.type = "button";
    heading.classList.toggle("is-selected", dateKey === selectedDate);
    heading.classList.toggle("is-today", dateKey === today);
    heading.addEventListener("click", () => onSelectDate(dateKey));
    column.append(heading);
    const list = element("ul", "calendar-week-events");
    for (const event of events.get(dateKey) ?? []) {
      const item = element("li");
      item.append(renderEventChip(event));
      list.append(item);
    }
    if (list.childElementCount === 0) list.append(element("li", "calendar-view-empty", "Geen items"));
    column.append(list);
    grid.append(column);
  }
  section.append(grid);
  return section;
}

function renderAgenda(state, period, events) {
  const section = element("section", "calendar-panel calendar-agenda-panel");
  section.setAttribute("aria-label", "Agenda voor zeven dagen");
  let hasEvents = false;
  for (const dateKey of period.days) {
    const dayEvents = events.get(dateKey) ?? [];
    const day = element("section", "calendar-agenda-day");
    day.append(element("h3", "calendar-agenda-heading", localDateLabel(dateKey)));
    if (dayEvents.length === 0) {
      day.append(element("p", "calendar-view-empty", "Geen taken of afspraken."));
    } else {
      hasEvents = true;
      const list = element("ul", "calendar-agenda-list");
      for (const event of dayEvents) {
        const row = element("li", "calendar-agenda-item");
        row.append(element("time", "calendar-agenda-time", event.time
          ? formatLocalTime(event.time, state.settings.timeFormat)
          : "Hele dag"));
        row.append(renderEventChip(event));
        list.append(row);
      }
      day.append(list);
    }
    section.append(day);
  }
  if (!hasEvents) section.prepend(createEmptyState("Je agenda is de komende zeven dagen leeg.", "calendar-empty-state"));
  return section;
}

function renderAppointmentForm(state, selectedDate, editingId, onSave, onCancel, feedback) {
  const current = state.appointments.find((appointment) => appointment.id === editingId);
  const section = element("section", "calendar-panel calendar-appointment-form-panel");
  section.setAttribute("aria-labelledby", "appointment-form-heading");
  const heading = element("h3", "calendar-panel-title", current ? "Afspraak aanpassen" : "Nieuwe afspraak");
  heading.id = "appointment-form-heading";
  const form = element("form", "calendar-appointment-form");
  form.noValidate = true;
  const fields = [
    ["Titel", "appointment-title-input", "text", current?.title ?? ""],
    ["Datum", "appointment-date-input", "date", current?.date ?? selectedDate],
    ["Tijd", "appointment-time-input", "time", current?.time ?? "09:00"]
  ];
  for (const [labelText, id, type, value] of fields) {
    const field = element("div", "calendar-form-field");
    const label = element("label", "", labelText);
    label.htmlFor = id;
    const input = element("input", "calendar-input");
    input.id = id;
    input.name = id.replace("appointment-", "").replace("-input", "");
    input.type = type;
    input.required = true;
    input.value = value;
    field.append(label, input);
    form.append(field);
  }
  const actions = element("div", "calendar-form-actions");
  const saveButton = element("button", "task-button task-button-primary", current ? "Afspraak bewaren" : "Afspraak toevoegen");
  saveButton.type = "submit";
  const cancelButton = element("button", "task-button task-button-secondary", "Annuleren");
  cancelButton.type = "button";
  cancelButton.addEventListener("click", onCancel);
  actions.append(saveButton, cancelButton);
  form.append(actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = {
      title: form.elements.namedItem("title").value,
      date: form.elements.namedItem("date").value,
      time: form.elements.namedItem("time").value
    };
    try {
      onSave(values);
    } catch (error) {
      feedback.textContent = error.message || "De afspraak kon niet worden opgeslagen.";
      feedback.hidden = false;
    }
  });
  section.append(heading, form);
  return section;
}

function renderSelectedDay(state, selectedDate, events, onTaskChange, onAppointmentEdit, onAppointmentDelete) {
  const section = element("section", "calendar-panel calendar-selected-day");
  section.setAttribute("aria-labelledby", "calendar-selected-heading");
  const heading = element("h2", "calendar-panel-title", localDateLabel(selectedDate));
  heading.id = "calendar-selected-heading";
  section.append(heading);
  const dayEvents = events.get(selectedDate) ?? [];
  if (dayEvents.length === 0) {
    section.append(createEmptyState("Geen taken of afspraken op deze dag.", "calendar-empty-state"));
    return section;
  }
  const list = element("ul", "calendar-selected-list");
  for (const event of dayEvents) {
    const item = element("li", "calendar-selected-item " + (event.kind === "task" ? "is-task" : "is-appointment"));
    if (event.kind === "task") {
      const checkboxLabel = element("label", "calendar-task-check");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = event.completed;
      checkbox.addEventListener("change", () => onTaskChange(event.id, checkbox.checked ? "completed" : "reopened"));
      checkboxLabel.append(checkbox, element("span", "calendar-event-kind", event.completed ? "Voltooid" : "Nog te doen"));
      item.append(checkboxLabel);
      const taskLink = element("a", "calendar-event-title", event.title);
      taskLink.href = "#/tasks?edit=" + encodeURIComponent(event.taskId);
      item.append(taskLink);
    } else {
      item.append(element("span", "calendar-event-kind", "Afspraak"));
      item.append(element("strong", "calendar-event-title", event.title));
      const actions = element("div", "calendar-event-actions");
      const editButton = element("button", "task-button task-button-secondary", "Bewerken");
      editButton.type = "button";
      editButton.addEventListener("click", () => onAppointmentEdit(event.id));
      const deleteButton = element("button", "task-button task-button-danger", "Verwijderen");
      deleteButton.type = "button";
      deleteButton.addEventListener("click", () => onAppointmentDelete(event.id));
      actions.append(editButton, deleteButton);
      item.append(actions);
    }
    const timeLabel = element("time", "calendar-event-time", event.time
      ? formatLocalTime(event.time, state.settings.timeFormat)
      : "Geen tijd ingesteld");
    if (event.time) {
      timeLabel.dateTime = event.time;
    }
    item.append(timeLabel);
    list.append(item);
  }
  section.append(list);
  return section;
}

export function renderCalendar(initialState, saveState, now = new Date()) {
  const content = document.querySelector("#page-content");
  if (!content) return;
  let state = initialState;
  const today = toLocalDateKey(now);
  let selectedDate = today;
  let mode = "month";
  let appointmentEditorOpen = false;
  let editingAppointmentId = null;
  const view = element("div", "calendar-view");
  const feedback = element("p", "calendar-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;

  const render = (nextState = state) => {
    state = nextState;
    const firstDay = state.settings.firstDayOfWeek;
    const period = getPeriodRange(selectedDate, mode, firstDay);
    const events = getCalendarEvents(state, period.start, period.end);
    const page = element("div", "calendar-page");
    const toolbar = element("section", "calendar-toolbar");
    toolbar.setAttribute("aria-label", "Kalenderbediening");
    const periodControls = element("div", "calendar-period-controls");
    const previous = element("button", "task-button task-button-secondary calendar-arrow", "‹");
    previous.type = "button";
    previous.setAttribute("aria-label", "Vorige periode");
    previous.addEventListener("click", () => {
      selectedDate = mode === "month"
        ? addLocalMonths(selectedDate, -1)
        : addLocalDays(selectedDate, -7);
      render();
    });
    const next = element("button", "task-button task-button-secondary calendar-arrow", "›");
    next.type = "button";
    next.setAttribute("aria-label", "Volgende periode");
    next.addEventListener("click", () => {
      selectedDate = mode === "month"
        ? addLocalMonths(selectedDate, 1)
        : addLocalDays(selectedDate, 7);
      render();
    });
    const periodTitle = mode === "month"
      ? localDateLabel(selectedDate, { month: "long", year: "numeric" })
      : mode === "week"
        ? localDateLabel(period.start, { day: "numeric", month: "short" }) + " – " + localDateLabel(period.end, { day: "numeric", month: "short", year: "numeric" })
        : localDateLabel(period.start, { day: "numeric", month: "short" }) + " – " + localDateLabel(period.end, { day: "numeric", month: "short", year: "numeric" });
    periodControls.append(previous, next, element("h2", "calendar-period-title", periodTitle));
    const modeControls = element("div", "calendar-mode-controls");
    for (const [value, label] of [["week", "Week"], ["month", "Maand"], ["agenda", "Agenda"]]) {
      const button = element("button", "task-button task-button-secondary calendar-mode-button" + (mode === value ? " is-active" : ""), label);
      button.type = "button";
      button.setAttribute("aria-pressed", String(mode === value));
      button.addEventListener("click", () => { mode = value; render(); });
      modeControls.append(button);
    }
    const todayButton = element("button", "task-button task-button-secondary", "Vandaag");
    todayButton.type = "button";
    todayButton.addEventListener("click", () => { selectedDate = today; render(); });
    const addButton = element("button", "task-button task-button-primary calendar-add-button", "+ Nieuwe afspraak");
    addButton.type = "button";
    addButton.addEventListener("click", () => {
      editingAppointmentId = null;
      appointmentEditorOpen = true;
      feedback.hidden = true;
      render();
      document.querySelector("#appointment-title-input")?.focus();
    });
    toolbar.append(periodControls, modeControls, todayButton, addButton);

    const layout = element("div", "calendar-layout");
    const main = element("div", "calendar-main");
    if (mode === "month") main.append(renderMonthGrid(state, selectedDate, period, events, (dateKey) => { selectedDate = dateKey; render(); }));
    if (mode === "week") main.append(renderWeekGrid(state, selectedDate, period, events, (dateKey) => { selectedDate = dateKey; render(); }));
    if (mode === "agenda") main.append(renderAgenda(state, period, events));
    const aside = element("aside", "calendar-aside");
    aside.append(renderSelectedDay(state, selectedDate, events, (occurrenceId, action) => {
      try {
        const nextState = {
          ...state,
          taskEvents: appendOccurrenceEvent(state.taskEvents, occurrenceId, action)
        };
        saveState(nextState);
        feedback.hidden = true;
        render(nextState);
      } catch (error) {
        feedback.textContent = error.message || "De taakstatus kon niet worden opgeslagen.";
        feedback.hidden = false;
        render();
      }
    }, (appointmentId) => {
      editingAppointmentId = appointmentId;
      appointmentEditorOpen = true;
      feedback.hidden = true;
      render();
      document.querySelector("#appointment-title-input")?.focus();
    }, async (appointmentId) => {
      const confirmed = await requestConfirmation({
        title: "Afspraak verwijderen?",
        message: "Deze afspraak wordt definitief verwijderd.",
        confirmLabel: "Afspraak verwijderen"
      });
      if (!confirmed) return;
      try {
        const nextState = { ...state, appointments: deleteAppointment(state.appointments, appointmentId) };
        saveState(nextState);
        render(nextState);
      } catch (error) {
        feedback.textContent = error.message || "De afspraak kon niet worden verwijderd.";
        feedback.hidden = false;
        render();
      }
    }));

    if (appointmentEditorOpen) {
      aside.append(renderAppointmentForm(state, selectedDate, editingAppointmentId, (values) => {
        const appointments = editingAppointmentId
          ? updateAppointment(state.appointments, editingAppointmentId, values)
          : createAppointment(state.appointments, values);
        const nextState = { ...state, appointments };
        saveState(nextState);
        selectedDate = values.date;
        appointmentEditorOpen = false;
        editingAppointmentId = null;
        feedback.hidden = true;
        render(nextState);
      }, () => {
        appointmentEditorOpen = false;
        editingAppointmentId = null;
        feedback.hidden = true;
        render();
      }, feedback));
    }
    layout.append(main, aside);
    page.append(toolbar, feedback, layout);
    view.replaceChildren(page);
  };

  render();
  content.replaceChildren(view);
}
