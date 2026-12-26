import { getDashboardData } from "../domain/dashboard.js";
import { appendOccurrenceEvent } from "../domain/tasks.js";
import { formatLocalDate, formatLocalTime } from "../domain/dates.js";
import { formatEuro } from "../domain/finances.js";
import { createEmptyState, createErrorState } from "../ui.js";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function card(title, className = "") {
  const section = element("section", "dashboard-card " + className);
  section.append(element("h2", "dashboard-card-title", title));
  return section;
}

function emptyMessage(message) {
  return createEmptyState(message, "dashboard-empty");
}

function renderTaskList(container, tasks, state, onChange, emptyText) {
  if (tasks.length === 0) {
    container.append(emptyMessage(emptyText));
    return;
  }
  const list = element("ul", "dashboard-task-list");
  for (const task of tasks) {
    const item = element("li", "dashboard-task");
    const label = element("label", "task-toggle");
    const checkbox = element("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", (task.completed ? "Taak opnieuw openen: " : "Taak voltooien: ") + task.title);
    checkbox.addEventListener("change", () => onChange(task.occurrenceId, checkbox.checked ? "completed" : "reopened"));
    label.append(checkbox, element("span", task.completed ? "task-title is-completed" : "task-title", task.title));
    item.append(label);
    if (task.time) item.append(element("time", "task-time", formatLocalTime(task.time, state.settings.timeFormat)));
    list.append(item);
  }
  container.append(list);
}

function renderProductivity(container, productivity) {
  const row = element("div", "metric-line");
  row.append(element("strong", "metric-value", productivity.available ? Math.round(productivity.percentage) + "%" : "Niet beschikbaar"));
  row.append(element("span", "metric-caption", productivity.available ? productivity.completed + " van " + productivity.due + " taken" : "Er waren geen taken gepland."));
  container.append(row);
  if (productivity.available) {
    const track = element("div", "progress-track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Productiviteit deze week");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(Math.round(productivity.percentage)));
    const fill = element("span", "progress-fill");
    fill.style.width = Math.min(100, productivity.percentage) + "%";
    track.append(fill);
    container.append(track);
  }
}

export function renderDashboard(state, saveState, now = new Date()) {
  const content = document.querySelector("#page-content");
  const subtitle = document.querySelector("#page-subtitle");
  if (!content) return;
  const data = getDashboardData(state, now);
  subtitle.textContent = "Welkom terug — " + formatLocalDate(data.today, state.settings.dateFormat);
  const grid = element("div", "dashboard-grid");

  const todayCard = card("Taken voor vandaag", "today-card");
  renderTaskList(todayCard, data.todayOccurrences, state, (occurrenceId, action) => {
    const next = { ...state, taskEvents: appendOccurrenceEvent(state.taskEvents, occurrenceId, action) };
    try { saveState(next); renderDashboard(next, saveState, now); }
    catch { renderDashboard(state, saveState, now); showStorageError(content); }
  }, "Je hebt vandaag geen taken gepland.");
  grid.append(todayCard);

  const overdueCard = card("Achterstallige taken", "overdue-card");
  renderTaskList(overdueCard, data.overdueOccurrences, state, (occurrenceId, action) => {
    const next = { ...state, taskEvents: appendOccurrenceEvent(state.taskEvents, occurrenceId, action) };
    try { saveState(next); renderDashboard(next, saveState, now); }
    catch { renderDashboard(state, saveState, now); showStorageError(content); }
  }, "Geen achterstallige taken. Goed bezig!");
  grid.append(overdueCard);

  const timelineCard = card("Dagplanning", "timeline-card");
  if (data.timeline.length === 0) timelineCard.append(emptyMessage("Er staat vandaag niets in je planning."));
  else {
    const list = element("ol", "timeline-list");
    for (const item of data.timeline) {
      const row = element("li", "timeline-item");
      row.append(element("time", "timeline-time", formatLocalTime(item.time, state.settings.timeFormat)), element("span", "timeline-dot"), element("span", "timeline-title", item.title));
      list.append(row);
    }
    timelineCard.append(list);
  }
  grid.append(timelineCard);

  const upcomingTasksCard = card("Taken komende zeven dagen", "appointments-card");
  if (data.upcomingTasks.length === 0) upcomingTasksCard.append(emptyMessage("Geen taken gepland in de komende zeven dagen."));
  else {
    const list = element("ul", "dashboard-simple-list");
    for (const task of data.upcomingTasks) {
      const item = element("li", "appointment-item");
      item.append(element("time", "appointment-date", formatLocalDate(task.dueDate, state.settings.dateFormat)),
        element("strong", "appointment-title", task.title),
        element("span", "appointment-time", task.time ? formatLocalTime(task.time, state.settings.timeFormat) : "Geen tijd ingesteld"));
      list.append(item);
    }
    upcomingTasksCard.append(list);
  }
  grid.append(upcomingTasksCard);

  const financeCard = card("Financiën deze maand", "finance-card");
  const finance = data.finance;
  const financeList = element("dl", "finance-summary");
  for (const [label, value] of [["Inkomsten", finance.incomeCents], ["Uitgaven", finance.expenseCents], ["Saldo", finance.balanceCents]]) {
    financeList.append(element("dt", "", label), element("dd", "", formatEuro(value)));
  }
  financeCard.append(financeList);
  grid.append(financeCard);

  const goalsCard = card("Doelen", "goals-card");
  if (data.goals.length === 0) goalsCard.append(emptyMessage("Je hebt nog geen doelen toegevoegd."));
  else {
    const list = element("ul", "goal-list");
    for (const goal of data.goals) {
      const item = element("li", "goal-item");
      const heading = element("div", "goal-heading");
      heading.append(element("strong", "", goal.title), element("span", "", goal.progress.label));
      item.append(heading);
      if (goal.progress.percentage !== null) {
        const track = element("div", "progress-track");
        const fill = element("span", "progress-fill");
        fill.style.width = goal.progress.percentage + "%";
        track.append(fill);
        item.append(track);
      }
      list.append(item);
    }
    goalsCard.append(list);
  }
  grid.append(goalsCard);

  const productivityCard = card("Productiviteit deze week", "productivity-card");
  renderProductivity(productivityCard, data.productivity);
  grid.append(productivityCard);

  if (data.hasSampleData) {
    const note = element("p", "sample-data-note", "Je bekijkt voorbeeldgegevens. Je kunt deze later aanpassen of verwijderen.");
    note.setAttribute("role", "note");
    content.replaceChildren(note, grid);
  } else content.replaceChildren(grid);
}

function showStorageError(content) {
  content.prepend(createErrorState("Opslaan is niet gelukt. Je huidige overzicht blijft zichtbaar.", "dashboard-error"));
}
