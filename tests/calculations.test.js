import test from "node:test";
import assert from "node:assert/strict";
import { getMonthlyFinance } from "../js/domain/finances.js";
import { getGoalProgress } from "../js/domain/goals.js";
import { addLocalMonths, getMonthGrid, getWeekdayLabels } from "../js/domain/dates.js";

test("monthly finance uses stored integer cents and the selected local month", () => {
  const transactions = [
    { type: "income", amountCents: 10000, date: "2026-12-03" },
    { type: "expense", amountCents: 1250, date: "2026-12-04" },
    { type: "expense", amountCents: 800, date: "2027-01-01" }
  ];
  const result = getMonthlyFinance(transactions, [
    { month: "2026-12", amountCents: 1000, category: "Boodschappen" },
    { month: "2026-12", amountCents: 9000 }
  ], "2026-12");
  assert.equal(result.incomeCents, 10000);
  assert.equal(result.expenseCents, 1250);
  assert.equal(result.balanceCents, 8750);
  assert.equal(result.remainingCents, 7750);
});

test("goal progress handles zero targets and caps values above target", () => {
  assert.deepEqual(getGoalProgress({ currentValue: 0, targetValue: 0 }), { percentage: null, label: "Niet ingesteld" });
  assert.equal(getGoalProgress({ currentValue: 140, targetValue: 100 }).percentage, 100);
});

test("calendar month navigation clamps to the last day and honors its configured week start", () => {
  assert.equal(addLocalMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addLocalMonths("2028-01-31", 1), "2028-02-29");
  assert.deepEqual(getWeekdayLabels(1), ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"]);
  assert.deepEqual(getWeekdayLabels(0), ["Zo", "Ma", "Di", "Wo", "Do", "Vr", "Za"]);
  const mondayGrid = getMonthGrid("2026-12-15", 1);
  const sundayGrid = getMonthGrid("2026-12-15", 0);
  assert.equal(mondayGrid[0], "2026-11-30");
  assert.equal(mondayGrid.at(-1), "2027-01-03");
  assert.equal(sundayGrid[0], "2026-11-29");
  assert.equal(sundayGrid.at(-1), "2027-01-02");
});
