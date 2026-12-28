import test from "node:test";
import assert from "node:assert/strict";
import { getCalendarEvents } from "../js/domain/calendar.js";

test("calendar combines derived task occurrences with separate appointments in chronological order", () => {
  const state = {
    tasks: [
      { id: "weekly-task", title: "Studeren", dueDate: "2026-12-14", time: "09:00", recurrence: "weekly", priority: "high" },
      { id: "outside-task", title: "Later", dueDate: "2027-01-05", recurrence: "none" }
    ],
    taskEvents: [{
      id: "completion",
      taskOccurrenceId: "weekly-task::2026-12-21",
      action: "completed",
      timestamp: "2026-12-21T09:30:00.000Z",
      localDate: "2026-12-21"
    }],
    appointments: [
      { id: "appointment-1", title: "Afspraak", date: "2026-12-21", time: "10:00" },
      { id: "appointment-outside", title: "Buiten periode", date: "2027-01-01", time: "10:00" }
    ]
  };
  const events = getCalendarEvents(state, "2026-12-20", "2026-12-27");
  assert.deepEqual(events.get("2026-12-21").map((item) => [item.kind, item.title, item.time]), [
    ["task", "Studeren", "09:00"],
    ["appointment", "Afspraak", "10:00"]
  ]);
  assert.equal(events.get("2026-12-21")[0].id, "weekly-task::2026-12-21");
  assert.equal(events.get("2026-12-21")[0].completed, true);
  assert.equal(events.has("2027-01-01"), false);
});
