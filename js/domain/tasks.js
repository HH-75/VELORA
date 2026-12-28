import { addLocalDays, fromLocalDateKey } from "./dates.js";

export function getTaskOccurrences(tasks, startDate, endDate) {
  const start = fromLocalDateKey(startDate);
  const end = fromLocalDateKey(endDate);
  if (!start || !end || start > end) return [];
  const occurrences = [];
  for (const task of tasks) {
    const base = fromLocalDateKey(task.dueDate);
    if (!base) continue;
    const recurrence = task.recurrence ?? "none";
    if (recurrence === "none") {
      if (task.dueDate >= startDate && task.dueDate <= endDate) occurrences.push(makeOccurrence(task, task.dueDate));
      continue;
    }
    const selectedDay = base.getDate();
    for (let cursor = task.dueDate; cursor <= endDate; cursor = addLocalDays(cursor, 1)) {
      const current = fromLocalDateKey(cursor);
      if (recurrence === "daily" && cursor >= startDate) occurrences.push(makeOccurrence(task, cursor));
      if (recurrence === "weekly" && cursor >= startDate && Math.round((current - base) / 86400000) % 7 === 0) occurrences.push(makeOccurrence(task, cursor));
      if (recurrence === "monthly") {
        const lastDay = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
        if (cursor >= startDate && current.getDate() === Math.min(selectedDay, lastDay)) occurrences.push(makeOccurrence(task, cursor));
      }
    }
  }
  return occurrences.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (a.time ?? "").localeCompare(b.time ?? ""));
}

function makeOccurrence(task, dueDate) {
  return { ...task, occurrenceId: getTaskOccurrenceId(task, dueDate), dueDate };
}

export function getTaskOccurrenceId(task, dueDate = task.dueDate) {
  if ((task.recurrence ?? "none") === "none") {
    return task.occurrenceId ?? task.id + "::" + (task.dueDate ?? "unscheduled");
  }
  return task.id + "::" + dueDate;
}

export function normalizeTaskInput(input) {
  const title = String(input.title ?? "").trim();
  const dueDate = String(input.dueDate ?? "").trim() || null;
  const time = String(input.time ?? "").trim() || null;
  const priority = input.priority ?? "normal";
  const recurrence = input.recurrence ?? "none";
  const groupId = input.groupId ?? null;

  if (!title) throw new Error("Geef de taak een titel.");
  if (dueDate && !fromLocalDateKey(dueDate)) throw new Error("Kies een geldige datum.");
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("Kies een geldige tijd.");
  if (!["low", "normal", "high"].includes(priority)) throw new Error("Kies een geldige prioriteit.");
  if (!["none", "daily", "weekly", "monthly"].includes(recurrence)) throw new Error("Kies een geldige herhaling.");
  if (recurrence !== "none" && !dueDate) throw new Error("Kies een datum voor een herhalende taak.");
  if (groupId !== null && (typeof groupId !== "string" || !groupId.trim())) throw new Error("Kies een geldige taakgroep.");

  return { title, dueDate, time, priority, recurrence, groupId };
}

function createRecordId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "task-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function createTask(tasks, input, now = new Date()) {
  const values = normalizeTaskInput(input);
  const id = createRecordId(now);
  const task = {
    id,
    ...values,
    occurrenceId: id + "::once",
    isSample: false
  };
  return [...tasks, task];
}

export function updateTask(tasks, taskId, input) {
  const currentTask = tasks.find((task) => task.id === taskId);
  if (!currentTask) throw new Error("Deze taak kan niet worden gevonden.");
  const values = normalizeTaskInput(input);
  const stableOccurrenceId = currentTask.occurrenceId ?? (
    (currentTask.recurrence ?? "none") === "none"
      ? currentTask.id + "::" + (currentTask.dueDate ?? "unscheduled")
      : undefined
  );
  return tasks.map((task) => task.id === taskId
    ? { ...task, ...values, ...(stableOccurrenceId ? { occurrenceId: stableOccurrenceId } : {}) }
    : task);
}

export function deleteTask(state, taskId) {
  if (!state.tasks.some((item) => item.id === taskId)) throw new Error("Deze taak kan niet worden gevonden.");
  return {
    ...state,
    tasks: state.tasks.filter((item) => item.id !== taskId),
    taskEvents: state.taskEvents
  };
}

export function getOccurrenceState(occurrenceId, events) {
  let latest = null;
  events.forEach((event, index) => {
    if (event.taskOccurrenceId !== occurrenceId) return;
    if (!latest || event.timestamp > latest.event.timestamp || (event.timestamp === latest.event.timestamp && index > latest.index)) latest = { event, index };
  });
  return latest?.event.action === "completed";
}

export function appendOccurrenceEvent(events, occurrenceId, action, now = new Date()) {
  if (!["completed", "reopened"].includes(action)) throw new TypeError("Ongeldige taakactie.");
  if ((action === "completed") === getOccurrenceState(occurrenceId, events)) return events;
  return [...events, {
    id: globalThis.crypto?.randomUUID?.() ?? "event-" + now.getTime() + "-" + events.length,
    taskOccurrenceId: occurrenceId,
    action,
    timestamp: now.toISOString(),
    localDate: now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0")
  }];
}
