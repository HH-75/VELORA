import test from "node:test";
import assert from "node:assert/strict";
import { calculateProductivity } from "../js/domain/statistics.js";

test("productivity counts distinct due occurrences with a completion in the period", () => {
  const occurrences = [
    { occurrenceId: "a", dueDate: "2026-12-14" },
    { occurrenceId: "b", dueDate: "2026-12-15" }
  ];
  const events = [
    { taskOccurrenceId: "a", action: "completed", localDate: "2026-12-14" },
    { taskOccurrenceId: "a", action: "reopened", localDate: "2026-12-15" },
    { taskOccurrenceId: "a", action: "completed", localDate: "2026-12-15" },
    { taskOccurrenceId: "b", action: "completed", localDate: "2026-12-13" }
  ];
  const result = calculateProductivity(occurrences, events, "2026-12-14", "2026-12-20");
  assert.equal(result.due, 2);
  assert.equal(result.completed, 1);
  assert.equal(result.percentage, 50);
});

test("productivity is unavailable when no occurrences were due", () => {
  assert.deepEqual(calculateProductivity([], [], "2026-12-14", "2026-12-20"), { available: false, percentage: null, completed: 0, due: 0 });
});
