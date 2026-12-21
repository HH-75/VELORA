export function calculateProductivity(occurrences, events, startDate, endDate) {
  const due = occurrences.filter((item) => item.dueDate >= startDate && item.dueDate <= endDate);
  if (due.length === 0) return { available: false, percentage: null, completed: 0, due: 0 };
  const dueIds = new Set(due.map((item) => item.occurrenceId));
  const completedIds = new Set(events
    .filter((event) => event.action === "completed" && event.localDate >= startDate && event.localDate <= endDate && dueIds.has(event.taskOccurrenceId))
    .map((event) => event.taskOccurrenceId));
  return { available: true, percentage: (completedIds.size / dueIds.size) * 100, completed: completedIds.size, due: dueIds.size };
}
