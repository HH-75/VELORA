import test from "node:test";
import assert from "node:assert/strict";
import { getMonthlyFinance } from "../js/domain/finances.js";
import { getGoalProgress } from "../js/domain/goals.js";

test("monthly finance uses stored integer cents and the selected local month", () => {
  const transactions = [
    { type: "income", amountCents: 10000, date: "2026-12-03" },
    { type: "expense", amountCents: 1250, date: "2026-12-04" },
    { type: "expense", amountCents: 800, date: "2027-01-01" }
  ];
  const result = getMonthlyFinance(transactions, [{ month: "2026-12", amountCents: 9000 }], "2026-12");
  assert.equal(result.incomeCents, 10000);
  assert.equal(result.expenseCents, 1250);
  assert.equal(result.balanceCents, 8750);
  assert.equal(result.remainingCents, 7750);
});

test("goal progress handles zero targets and caps values above target", () => {
  assert.deepEqual(getGoalProgress({ currentValue: 0, targetValue: 0 }), { percentage: null, label: "Niet ingesteld" });
  assert.equal(getGoalProgress({ currentValue: 140, targetValue: 100 }).percentage, 100);
});
