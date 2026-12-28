import { getOccurrenceState, getTaskOccurrences } from "./tasks.js";

export function getCalendarEvents(state, startDate, endDate) {
  const events = new Map();
  for (const task of getTaskOccurrences(state.tasks, startDate, endDate)) {
    const dayEvents = events.get(task.dueDate) ?? [];
    dayEvents.push({
      kind: "task",
      id: task.occurrenceId,
      taskId: task.id,
      title: task.title,
      time: task.time ?? "",
      priority: task.priority ?? "normal",
      completed: getOccurrenceState(task.occurrenceId, state.taskEvents)
    });
    events.set(task.dueDate, dayEvents);
  }
  for (const appointment of state.appointments) {
    if (appointment.date < startDate || appointment.date > endDate) continue;
    const dayEvents = events.get(appointment.date) ?? [];
    dayEvents.push({
      kind: "appointment",
      id: appointment.id,
      title: appointment.title,
      time: appointment.time,
      appointment
    });
    events.set(appointment.date, dayEvents);
  }
  for (const dayEvents of events.values()) {
    dayEvents.sort((first, second) => first.time.localeCompare(second.time) || first.title.localeCompare(second.title, "nl"));
  }
  return events;
}
