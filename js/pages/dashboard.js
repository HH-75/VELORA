import { getDashboardData, getDashboardEventsForDate, searchDashboardItems } from "../domain/dashboard.js";
import { appendOccurrenceEvent } from "../domain/tasks.js";
import {
  addLocalMonths,
  formatLocalDate,
  formatLocalTime,
  fromLocalDateKey,
  getMonthGrid,
  getWeekdayLabels
} from "../domain/dates.js";
import { createEmptyState, createErrorState } from "../ui.js";

const iconPaths = {
  tasks: ["M5 4h14v16H5z", "m8 12 2.5 2.5L16 9"],
  budget: ["M4 7h16v13H4z", "M4 7V5a2 2 0 0 1 2-2h12", "M15 13h5"],
  goal: ["M12 20a8 8 0 1 1 8-8", "M12 12 21 3", "M16 3h5v5"],
  productivity: ["M4 17 10 11l4 3 6-8", "M15 6h5v5"],
  calendar: ["M4 5h16v16H4z", "M8 3v4m8-4v4M4 10h16"],
  planning: ["M4 5h16v16H4z", "M8 3v4m8-4v4M4 10h16", "m8 15 2 2 5-5"],
  expenses: ["M4 6h16M7 12h10M10 18h4"],
  search: ["m20 20-4.5-4.5", "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z"],
  bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
  person: ["M20 21a8 8 0 0 0-16 0", "M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"],
  chevronLeft: ["m15 18-6-6 6-6"],
  chevronRight: ["m9 18 6-6-6-6"]
};

function element(tagName, className = "", text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name, className = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  for (const pathData of iconPaths[name] ?? []) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    svg.append(path);
  }
  return svg;
}

function button(className, label, iconName) {
  const control = element("button", className);
  control.type = "button";
  control.setAttribute("aria-label", label);
  if (iconName) control.append(icon(iconName));
  return control;
}

function card(title, className, iconName) {
  const section = element("section", "dashboard-card " + className);
  const heading = element("h2", "dashboard-card-title");
  if (iconName) heading.append(icon(iconName, "dashboard-card-icon"));
  heading.append(element("span", "", title));
  section.append(heading);
  return section;
}

function emptyMessage(message) {
  return createEmptyState(message, "dashboard-empty");
}

function formatGoalValue(value, unit) {
  if (unit === "€") return formatDashboardCurrency(value);
  const formatted = new Intl.NumberFormat("nl-BE", { maximumFractionDigits: 2 }).format(value);
  return unit ? formatted + " " + unit : formatted;
}

function formatDashboardCurrency(value) {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(value);
}

function formatDashboardEuro(amountCents) {
  return formatDashboardCurrency(amountCents / 100);
}

function progressTrack(label, percentage, className = "") {
  const value = Math.max(0, Math.min(100, percentage));
  const track = element("div", "dashboard-progress " + className);
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", label);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(Math.round(value)));
  const fill = element("span", "dashboard-progress-fill");
  fill.style.width = value + "%";
  track.append(fill);
  return track;
}

function metricTile(title, iconName, className, value, detail, percentage, progressLabel, showPercent = true) {
  const tile = element("section", "dashboard-summary-tile " + className);
  const heading = element("h2", "dashboard-summary-heading");
  heading.append(icon(iconName, "dashboard-summary-icon"), element("span", "", title));
  const main = element("div", "dashboard-summary-main");
  main.append(element("strong", "dashboard-summary-value", value));
  if (percentage !== null && showPercent) {
    const percent = element("span", "dashboard-summary-percent", Math.round(percentage) + "%");
    main.append(percent);
  }
  tile.append(heading, main, element("p", "dashboard-summary-detail", detail));
  if (percentage !== null) tile.append(progressTrack(progressLabel, percentage));
  return tile;
}

function renderSummaryTiles(data) {
  const summary = element("div", "dashboard-summary-grid");
  const task = data.taskSummary;
  summary.append(metricTile(
    "Taken vandaag",
    "tasks",
    "is-task",
    task.completed + " van " + task.total,
    task.total === 0 ? "Geen taken gepland" : task.remaining + " te gaan",
    task.percentage,
    "Voortgang taken vandaag"
  ));

  const finance = data.finance;
  const budgetDetail = finance.budgetCents === null
    ? formatDashboardEuro(finance.expenseCents) + " uitgegeven · geen budget ingesteld"
    : finance.remainingCents < 0
      ? formatDashboardEuro(Math.abs(finance.remainingCents)) + " boven budget"
      : formatDashboardEuro(finance.remainingCents) + " resterend";
  const budgetPercentage = finance.budgetCents === null
    ? null
    : finance.expenseCents / finance.budgetCents * 100;
  summary.append(metricTile(
    "Budget deze maand",
    "budget",
    "is-budget",
    finance.budgetCents === null
      ? "Geen budget"
      : formatDashboardEuro(finance.expenseCents) + " / " + formatDashboardEuro(finance.budgetCents),
    budgetDetail,
    budgetPercentage,
    "Gebruikt maandbudget"
  ));

  const savings = data.savingsSummary;
  let savingsValue = "Geen doelen";
  let savingsDetail = "Doelbeheer is nog niet beschikbaar.";
  if (savings.goal) {
    savingsValue = formatGoalValue(savings.goal.currentValue, savings.goal.unit) +
      " / " + formatGoalValue(savings.goal.targetValue, savings.goal.unit);
    savingsDetail = savings.goal.title;
  } else if (savings.percentage !== null) {
    savingsValue = Math.round(savings.percentage) + "%";
    savingsDetail = "Gemiddeld over " + savings.count + (savings.count === 1 ? " doel" : " doelen");
  } else if (data.goals.length > 0) {
    savingsValue = "Niet ingesteld";
    savingsDetail = "Geen doel heeft een streefwaarde.";
  }
  summary.append(metricTile(
    "Spaardoelen",
    "goal",
    "is-savings",
    savingsValue,
    savingsDetail,
    savings.percentage,
    "Voortgang spaardoelen"
  ));

  const productivity = data.productivity;
  summary.append(metricTile(
    "Productiviteit",
    "productivity",
    "is-productivity",
    productivity.available ? Math.round(productivity.percentage) + "%" : "Niet beschikbaar",
    productivity.available
      ? productivity.completed + " van " + productivity.due + " taken deze week"
      : "Geen taken gepland deze week",
    productivity.available ? productivity.percentage : null,
    "Productiviteit deze week",
    false
  ));
  return summary;
}

function renderTaskList(container, tasks, state, onChange, emptyText) {
  if (tasks.length === 0) {
    container.append(emptyMessage(emptyText));
    return;
  }
  const list = element("ul", "dashboard-task-list");
  for (const task of tasks) {
    const item = element("li", "dashboard-task");
    const label = element("label", "dashboard-task-label");
    const checkbox = element("input", "dashboard-task-checkbox");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => onChange(task.occurrenceId, checkbox.checked ? "completed" : "reopened"));
    const priority = element("span", "dashboard-task-priority priority-" + (task.priority ?? "normal"));
    priority.setAttribute("aria-hidden", "true");
    label.append(checkbox, priority, element("span", task.completed ? "dashboard-task-title is-completed" : "dashboard-task-title", task.title));
    item.append(label);
    if (task.time) item.append(element("time", "dashboard-task-time", formatLocalTime(task.time, state.settings.timeFormat)));
    list.append(item);
  }
  container.append(list);
}

function renderTimeline(container, events, state) {
  if (events.length === 0) {
    container.append(emptyMessage("Er staan op deze dag geen taken of afspraken gepland."));
    return;
  }
  const list = element("ol", "dashboard-timeline");
  for (const event of events) {
    const rowClasses = ["dashboard-timeline-item", "is-" + event.kind];
    if (event.kind === "task") rowClasses.push("priority-" + (event.priority ?? "normal"));
    if (event.completed) rowClasses.push("is-completed");
    const row = element("li", rowClasses.join(" "));
    const time = event.time
      ? formatLocalTime(event.time, state.settings.timeFormat)
      : "Hele dag";
    const eventCard = element("div", "dashboard-timeline-event");
    if (event.kind === "task") eventCard.classList.add("priority-" + (event.priority ?? "normal"));
    if (event.completed) eventCard.classList.add("is-completed");
    const title = element("span", event.completed ? "dashboard-timeline-title is-completed" : "dashboard-timeline-title", event.title);
    eventCard.append(icon(event.kind === "task" ? "tasks" : "calendar", "dashboard-timeline-icon"), title);
    row.setAttribute(
      "aria-label",
      (event.kind === "task" ? "Taak: " : "Afspraak: ") + event.title + ", " + time
    );
    row.append(
      element("time", "dashboard-timeline-time", time),
      element("span", "dashboard-timeline-mark"),
      eventCard
    );
    list.append(row);
  }
  container.append(list);
}

function renderScheduleCard(state, date, today) {
  const title = date === today ? "Planning van vandaag" : `Planning van ${formatAccessibleDate(date)}`;
  const section = card(title, "dashboard-schedule-card", "planning");
  renderTimeline(section, getDashboardEventsForDate(state, date), state);
  return section;
}

function renderUpcomingTasks(container, tasks, today, settings) {
  const upcoming = tasks.filter((task) => task.dueDate > today);
  if (upcoming.length === 0) {
    container.append(emptyMessage("Geen aankomende taken in de komende dagen."));
    return;
  }
  const list = element("ul", "dashboard-upcoming-list");
  for (const task of upcoming) {
    const item = element("li", "dashboard-upcoming-item");
    const details = element("div", "dashboard-upcoming-details");
    details.append(
      element("time", "dashboard-upcoming-date", formatLocalDate(task.dueDate, settings.dateFormat)),
      element("strong", "dashboard-upcoming-title", task.title)
    );
    const meta = element("div", "dashboard-upcoming-meta");
    meta.append(
      element("span", "dashboard-upcoming-time", task.time ? formatLocalTime(task.time, settings.timeFormat) : "Geen tijd"),
      element("span", "dashboard-priority", { high: "Hoog", normal: "Normaal", low: "Laag" }[task.priority] ?? "Normaal")
    );
    item.append(details, meta);
    list.append(item);
  }
  container.append(list);
}

function formatMonth(monthKey) {
  return new Intl.DateTimeFormat("nl-BE", { month: "long", year: "numeric" })
    .format(fromLocalDateKey(monthKey));
}

function formatAccessibleDate(dateKey) {
  return new Intl.DateTimeFormat("nl-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(fromLocalDateKey(dateKey));
}

function renderMiniCalendar(data, viewState, onStateChange) {
  const section = element("section", "dashboard-card dashboard-calendar-card");
  section.setAttribute("aria-label", "Mini kalender");
  const header = element("div", "dashboard-calendar-heading");
  header.append(element("h2", "dashboard-card-title", formatMonth(viewState.displayedMonth)));
  const controls = element("div", "dashboard-calendar-controls");
  for (const [direction, label, iconName] of [
    [-1, "Vorige maand", "chevronLeft"],
    [1, "Volgende maand", "chevronRight"]
  ]) {
    const control = button("dashboard-calendar-arrow", label, iconName);
    control.addEventListener("click", () => {
      viewState.displayedMonth = addLocalMonths(viewState.displayedMonth, direction);
      viewState.selectedDate = viewState.displayedMonth;
      onStateChange();
    });
    controls.append(control);
  }
  header.append(controls);

  const weekdays = element("div", "dashboard-calendar-weekdays");
  weekdays.setAttribute("aria-hidden", "true");
  for (const label of getWeekdayLabels(1)) weekdays.append(element("span", "", label));

  const grid = element("ol", "dashboard-calendar-days");
  grid.setAttribute("aria-label", formatMonth(viewState.displayedMonth));
  const monthDates = getMonthGrid(viewState.displayedMonth, 1)
    .filter((dateKey) => dateKey.slice(0, 7) === viewState.displayedMonth.slice(0, 7));
  const firstDay = fromLocalDateKey(viewState.displayedMonth);
  const leadingBlankDays = (firstDay.getDay() + 6) % 7;
  for (let index = 0; index < leadingBlankDays; index += 1) {
    const blank = element("li", "dashboard-calendar-day");
    blank.setAttribute("aria-hidden", "true");
    grid.append(blank);
  }
  for (const dateKey of monthDates) {
    const cell = element("li", "dashboard-calendar-day");
    const isToday = dateKey === data.today;
    const isSelected = dateKey === viewState.selectedDate;
    const day = button("dashboard-calendar-date", formatAccessibleDate(dateKey));
    day.append(document.createTextNode(String(Number(dateKey.slice(-2)))));
    day.setAttribute("aria-pressed", String(isSelected));
    if (isToday) day.setAttribute("aria-current", "date");
    day.classList.toggle("is-today", isToday);
    day.classList.toggle("is-selected", isSelected);
    day.addEventListener("click", () => {
      viewState.selectedDate = dateKey;
      onStateChange();
    });
    cell.append(day);
    grid.append(cell);
  }
  section.append(header, weekdays, grid);
  return section;
}

function renderExpensePanel(data) {
  const section = card("Uitgaven deze maand", "dashboard-expense-card", "expenses");
  const totalCents = data.expenseCategories.reduce((sum, item) => sum + item.amountCents, 0);
  if (totalCents === 0) {
    section.append(emptyMessage("Deze maand zijn er nog geen uitgaven geregistreerd."));
    return section;
  }

  const chart = element("div", "dashboard-expense-chart");
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", "Uitgaven per categorie. Totaal " + formatDashboardEuro(totalCents));
  const segments = [];
  let offset = 0;
  for (const [index, category] of data.expenseCategories.entries()) {
    const nextOffset = offset + category.percentage;
    segments.push(expenseColors[index % expenseColors.length] + " " + offset + "% " + nextOffset + "%");
    offset = nextOffset;
  }
  chart.style.background = "conic-gradient(" + segments.join(", ") + ")";
  const center = element("div", "dashboard-expense-center");
  center.append(element("strong", "", formatDashboardEuro(totalCents)), element("span", "", "Totaal"));
  chart.append(center);

  const content = element("div", "dashboard-expense-content");
  content.append(chart);
  const legend = element("ul", "dashboard-expense-legend");
  for (const [index, category] of data.expenseCategories.entries()) {
    const item = element("li", "dashboard-expense-category");
    item.setAttribute(
      "aria-label",
      category.category + ", " + Math.round(category.percentage) + "%, " + formatDashboardEuro(category.amountCents)
    );
    const label = element("span", "dashboard-expense-label");
    const swatch = element("span", "dashboard-expense-swatch");
    swatch.style.backgroundColor = expenseColors[index % expenseColors.length];
    swatch.setAttribute("aria-hidden", "true");
    label.append(swatch, element("span", "", category.category));
    item.append(
      label,
      element("span", "dashboard-expense-percent", Math.round(category.percentage) + "%")
    );
    legend.append(item);
  }
  content.append(legend);
  section.append(content);
  return section;
}

const expenseColors = ["#9a4dff", "#10d88a", "#28a9ff", "#f4b51c", "#9185d8", "#f06b9e"];

function renderGoalsPanel(data, goalElements) {
  const section = card("Spaardoelen", "dashboard-goals-card", "goal");
  if (data.goals.length === 0) {
    section.append(emptyMessage("Er zijn nog geen doelen beschikbaar."));
    return section;
  }
  const list = element("ul", "dashboard-goal-list");
  for (const goal of data.goals) {
    const item = element("li", "dashboard-goal-item");
    item.tabIndex = -1;
    const visual = element("span", "dashboard-goal-visual");
    visual.setAttribute("aria-hidden", "true");
    visual.append(icon("goal", "dashboard-goal-visual-icon"));
    const details = element("div", "dashboard-goal-details");
    const heading = element("div", "dashboard-goal-heading");
    heading.append(
      element("strong", "dashboard-goal-title", goal.title),
      element("span", "dashboard-goal-percent", goal.progress.label)
    );
    const values = element("p", "dashboard-goal-values");
    values.append(
      element("strong", "", formatGoalValue(goal.currentValue, goal.unit)),
      document.createTextNode(" / " + formatGoalValue(goal.targetValue, goal.unit))
    );
    details.append(heading, values);
    if (goal.progress.percentage !== null) {
      details.append(progressTrack("Voortgang: " + goal.title, goal.progress.percentage));
    }
    item.append(visual, details);
    list.append(item);
    goalElements.set(goal.id, item);
  }
  section.append(list);
  return section;
}

function renderSearchResults(results, items, state, goalElements, closeSearch) {
  results.replaceChildren();
  const matches = searchDashboardItems(state, items.value).slice(0, 8);
  if (matches.length === 0) {
    results.append(element("li", "dashboard-search-empty", "Geen resultaten gevonden."));
  } else {
    for (const match of matches) {
      const item = element("li", "dashboard-search-item");
      const result = element("button", "dashboard-search-result");
      result.type = "button";
      result.append(
        element("strong", "", match.title),
        element("span", "", { task: "Taak", note: "Notitie", goal: "Doel" }[match.kind])
      );
      result.addEventListener("click", () => {
        closeSearch();
        if (match.kind === "task") {
          window.location.hash = "#/tasks?edit=" + encodeURIComponent(match.id);
        } else if (match.kind === "note") {
          window.location.hash = "#/notes";
        } else {
          const goal = goalElements.get(match.id);
          goal?.scrollIntoView({ behavior: "smooth", block: "center" });
          goal?.focus();
        }
      });
      item.append(result);
      results.append(item);
    }
  }
  results.hidden = false;
  items.setAttribute("aria-expanded", "true");
}

function renderHeaderControls(state, data, view, goalElements, onTaskChange) {
  const controls = element("div", "dashboard-header-controls");
  const search = element("div", "dashboard-search");
  const input = element("input", "dashboard-search-input");
  input.type = "search";
  input.placeholder = "Zoeken in LifyTrack...";
  input.setAttribute("aria-label", "Zoeken in taken, notities en doelen");
  input.setAttribute("aria-controls", "dashboard-search-results");
  input.setAttribute("aria-expanded", "false");
  const results = element("ul", "dashboard-search-results");
  results.id = "dashboard-search-results";
  results.setAttribute("aria-label", "Zoekresultaten");
  results.setAttribute("aria-live", "polite");
  results.hidden = true;
  const closeSearch = () => {
    results.hidden = true;
    input.setAttribute("aria-expanded", "false");
  };
  input.addEventListener("input", () => {
    if (!input.value.trim()) {
      closeSearch();
      return;
    }
    renderSearchResults(results, input, state, goalElements, closeSearch);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSearch();
  });
  search.append(icon("search", "dashboard-search-icon"), input, results);

  const notification = element("div", "dashboard-notifications");
  const notificationButton = button(
    "dashboard-notification-button",
    data.notifications.length
      ? "Meldingen, " + data.notifications.length + " openstaande taken"
      : "Meldingen, geen openstaande taken",
    "bell"
  );
  notificationButton.setAttribute("aria-controls", "dashboard-notification-list");
  notificationButton.setAttribute("aria-expanded", "false");
  if (data.notifications.length > 0) {
    notificationButton.append(element("span", "dashboard-notification-count", String(data.notifications.length)));
  }
  const notificationPanel = element("section", "dashboard-notification-panel");
  notificationPanel.id = "dashboard-notification-list";
  notificationPanel.setAttribute("aria-label", "Meldingen");
  notificationPanel.hidden = true;
  notificationPanel.append(element("h2", "dashboard-notification-heading", "Meldingen"));
  if (data.notifications.length === 0) {
    notificationPanel.append(emptyMessage("Geen openstaande taakmeldingen."));
  } else {
    const list = element("ul", "dashboard-notification-items");
    for (const task of data.notifications) {
      const item = element("li", "dashboard-notification-item");
      const row = element("div", "dashboard-notification-row");
      const label = element("label", "dashboard-notification-check");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = false;
      checkbox.addEventListener("change", () => onTaskChange(task.occurrenceId, "completed"));
      label.append(
        checkbox,
        element("strong", "", task.title),
        element("span", "", task.notificationKind === "overdue" ? "Achterstallig" : "Vandaag")
      );
      const open = button("dashboard-notification-open", "Taak openen", null);
      open.append(icon("chevronRight"));
      open.addEventListener("click", () => {
        window.location.hash = "#/tasks?edit=" + encodeURIComponent(task.id);
      });
      row.append(label, open);
      item.append(row);
      list.append(item);
    }
    notificationPanel.append(list);
  }
  notificationButton.addEventListener("click", () => {
    const expanded = notificationButton.getAttribute("aria-expanded") !== "true";
    notificationButton.setAttribute("aria-expanded", String(expanded));
    notificationPanel.hidden = !expanded;
    closeSearch();
  });
  notification.append(notificationButton, notificationPanel);

  const profile = element("span", "dashboard-profile-fallback", "L");
  profile.setAttribute("role", "img");
  profile.setAttribute("aria-label", "Profiel niet ingesteld");
  controls.append(search, notification, profile);
  view.append(controls);
}

function greetingForHour(hour) {
  if (hour < 12) return "Goedemorgen";
  if (hour < 18) return "Goedemiddag";
  return "Goedenavond";
}

function showStorageError(content, error) {
  const message = error instanceof Error
    ? error.message
    : "Opslaan is niet gelukt. Je huidige overzicht blijft zichtbaar.";
  content.prepend(createErrorState(message, "dashboard-error"));
}

export function renderDashboard(state, saveState, now = new Date(), viewState = null) {
  const content = document.querySelector("#page-content");
  const title = document.querySelector("#page-title");
  const subtitle = document.querySelector("#page-subtitle");
  if (!content || !title || !subtitle) return;
  if (!(now instanceof Date)) now = new Date();

  const data = getDashboardData(state, now);
  const calendarState = viewState ?? {
    displayedMonth: data.today.slice(0, 7) + "-01",
    selectedDate: data.today
  };
  title.textContent = greetingForHour(now.getHours()) + "! 👋";
  subtitle.textContent = "Welkom terug bij LifyTrack. Dit is jouw overzicht voor vandaag.";

  const view = element("div", "dashboard-view");
  const dateChip = element("div", "dashboard-date-chip");
  const formattedDate = formatAccessibleDate(data.today);
  const dateLabel = formattedDate.charAt(0).toLocaleUpperCase("nl-BE") + formattedDate.slice(1);
  dateChip.append(icon("calendar"), element("time", "", dateLabel));
  dateChip.querySelector("time").dateTime = data.today;
  dateChip.setAttribute("aria-label", "Vandaag: " + dateLabel);
  view.append(dateChip);

  const goalElements = new Map();
  const summary = renderSummaryTiles(data);
  const onTaskChange = (occurrenceId, action) => {
    const next = {
      ...state,
      taskEvents: appendOccurrenceEvent(state.taskEvents, occurrenceId, action)
    };
    try {
      saveState(next);
      renderDashboard(next, saveState, now, calendarState);
    } catch (error) {
      renderDashboard(state, saveState, now, calendarState);
      showStorageError(content, error);
    }
  };
  const todayCard = card("Vandaag te doen", "dashboard-today-card", "tasks");
  const taskHeader = todayCard.querySelector(".dashboard-card-title");
  const addTask = element("a", "dashboard-add-link", "+ Taak toevoegen");
  addTask.href = "#/tasks";
  taskHeader.append(addTask);
  renderTaskList(todayCard, data.todayOccurrences, state, onTaskChange, "Je hebt vandaag geen taken gepland.");

  const primary = element("div", "dashboard-primary");
  primary.append(summary);
  const activities = element("div", "dashboard-activities");
  let scheduleCard;
  activities.append(todayCard);
  primary.append(activities);

  const rail = element("aside", "dashboard-rail", "");
  let miniCalendar;
  const refreshCalendar = () => {
    const next = renderMiniCalendar(data, calendarState, refreshCalendar);
    if (miniCalendar) miniCalendar.replaceWith(next);
    miniCalendar = next;
    const nextScheduleCard = renderScheduleCard(state, calendarState.selectedDate, data.today);
    if (scheduleCard) scheduleCard.replaceWith(nextScheduleCard);
    scheduleCard = nextScheduleCard;
  };
  refreshCalendar();
  activities.append(scheduleCard);
  const upcomingCard = card("Aankomende taken", "dashboard-upcoming-card", "tasks");
  renderUpcomingTasks(upcomingCard, data.upcomingTasks, data.today, state.settings);
  const upcomingLink = element("a", "dashboard-view-all", "Alles bekijken →");
  upcomingLink.href = "#/tasks";
  upcomingCard.append(upcomingLink);
  rail.append(miniCalendar, upcomingCard);

  const bottom = element("div", "dashboard-bottom");
  bottom.append(renderExpensePanel(data), renderGoalsPanel(data, goalElements));

  const dashboardLayout = element("div", "dashboard-layout");
  dashboardLayout.append(primary, rail, bottom);
  renderHeaderControls(state, data, view, goalElements, onTaskChange);
  view.append(dashboardLayout);
  content.replaceChildren(view);
}
