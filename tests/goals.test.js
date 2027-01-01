import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  addGoalSavings,
  createGoal,
  deleteGoal,
  getGoalProgress,
  getGoalSavingsBalanceCents,
  isEuroSavingsGoal,
  normalizeGoalInput,
  normalizeGoalSavingsTransactionInput,
  updateGoal,
  withdrawGoalSavings
} from "../js/domain/goals.js";

test("goals support validated create, update and delete operations", () => {
  const created = createGoal([], { title: "Lezen", currentValue: "2", targetValue: "12", unit: "boeken", category: "personal", targetDate: "2027-03-31" }, new Date("2026-12-28T10:00:00"));
  assert.equal(created[0].title, "Lezen");
  const updated = updateGoal(created, created[0].id, { title: "Meer lezen", currentValue: 12, targetValue: 12, unit: "boeken", category: "study", status: "active", icon: "reading" });
  assert.equal(updated[0].currentValue, 12);
  assert.deepEqual(deleteGoal(updated, updated[0].id), []);
});

test("goal progress handles zero targets and caps values above target", () => {
  assert.deepEqual(getGoalProgress({ currentValue: 5, targetValue: 0 }), { percentage: null, label: "Niet ingesteld" });
  assert.equal(getGoalProgress({ currentValue: 20, targetValue: 10 }).percentage, 100);
});

test("savings actions recognize euro units and unitless financial goals only", () => {
  for (const unit of ["€", "EUR", "euro", "euros", "euro's"]) {
    assert.equal(isEuroSavingsGoal({ category: "personal", unit }), true);
  }
  assert.equal(isEuroSavingsGoal({ category: "financial" }), true);
  assert.equal(isEuroSavingsGoal({ category: "financial", unit: " " }), true);
  assert.equal(isEuroSavingsGoal({ category: "financial", unit: "USD" }), false);
  assert.equal(isEuroSavingsGoal({ category: "personal" }), false);
});

test("goal validation rejects negative values, unsupported categories and invalid dates", () => {
  assert.throws(() => normalizeGoalInput({ title: "", currentValue: 0, targetValue: 1 }), /titel/);
  assert.throws(() => normalizeGoalInput({ title: "Doel", currentValue: -1, targetValue: 1 }), /huidige waarde/);
  assert.throws(() => normalizeGoalInput({ title: "Doel", currentValue: 0, targetValue: 1, category: "other" }), /categorie/);
  assert.throws(() => normalizeGoalInput({ title: "Doel", currentValue: 0, targetValue: 1, targetDate: "2027-02-31" }), /deadline/);
});

test("savings deposits use integer cents and update goal progress with transaction history", () => {
  const goal = {
    id: "savings-goal",
    title: "Noodfonds",
    category: "financial",
    currentValue: 12.3,
    targetValue: 50,
    unit: "EUR"
  };
  assert.equal(isEuroSavingsGoal(goal), true);
  const updated = addGoalSavings(
    [goal],
    goal.id,
    { amount: "2,45", description: "Maandelijkse storting" },
    new Date(2027, 0, 1, 13)
  )[0];

  assert.equal(getGoalSavingsBalanceCents(updated), 1475);
  assert.equal(updated.currentValue, 14.75);
  assert.equal(getGoalProgress(updated).percentage, 29.5);
  assert.deepEqual(updated.savingsTransactions, [{
    id: updated.savingsTransactions[0].id,
    type: "deposit",
    amountCents: 245,
    date: "2027-01-01",
    description: "Maandelijkse storting"
  }]);
});

test("withdrawals reject overdrafts, retain history, and reactivate completed goals", () => {
  const goal = {
    id: "savings-goal",
    title: "Laptop",
    category: "personal",
    currentValue: 100,
    targetValue: 100,
    unit: "€",
    status: "paused"
  };
  assert.throws(() => withdrawGoalSavings([goal], goal.id, { amount: "100,01" }), /niet meer opnemen/);
  const updated = withdrawGoalSavings([goal], goal.id, { amount: "0,25" }, new Date(2027, 0, 2, 12))[0];

  assert.equal(updated.currentValue, 99.75);
  assert.equal(updated.status, "active");
  assert.equal(getGoalProgress(updated).percentage, 99.75);
  assert.equal(updated.savingsTransactions[0].type, "withdrawal");
  assert.equal(updated.savingsTransactions[0].amountCents, 25);
});

test("savings transaction amounts reject zero, negative, malformed and unsafe values", () => {
  for (const amount of ["0", "-1", "abc", "1,234", "90071992547409,92"]) {
    assert.throws(() => normalizeGoalSavingsTransactionInput({ amount }));
  }
  assert.throws(() => normalizeGoalSavingsTransactionInput({ amount: "1", description: "x".repeat(201) }), /200 tekens/);
});

test("legacy euro goals without transaction history remain compatible", () => {
  const legacyGoal = { id: "old-goal", title: "Vakantie", currentValue: 25, targetValue: 100, unit: "euro" };
  const updated = addGoalSavings([legacyGoal], legacyGoal.id, { amount: "0,01" })[0];

  assert.equal(updated.currentValue, 25.01);
  assert.equal(updated.savingsTransactions.length, 1);
  assert.equal(updated.savingsTransactions[0].amountCents, 1);
  assert.equal("description" in updated.savingsTransactions[0], false);
  assert.equal(isEuroSavingsGoal({ ...legacyGoal, unit: "boeken" }), false);
});

test("unitless financial goals accept deposits without losing existing history", () => {
  const previousTransaction = {
    id: "old-deposit",
    type: "deposit",
    amountCents: 2000,
    date: "2026-12-31"
  };
  const goal = {
    id: "unitless-savings-goal",
    title: "Noodfonds",
    category: "financial",
    currentValue: 20,
    targetValue: 100,
    savingsTransactions: [previousTransaction]
  };
  const updated = addGoalSavings([goal], goal.id, { amount: "2,50" })[0];

  assert.equal(getGoalSavingsBalanceCents(updated), 2250);
  assert.equal(updated.currentValue, 22.5);
  assert.deepEqual(updated.savingsTransactions[0], previousTransaction);
  assert.equal(updated.savingsTransactions.length, 2);
});

test("goal modal wires submit and cancel actions explicitly", async () => {
  const source = await readFile(new URL("../js/pages/goals.js", import.meta.url), "utf8");
  assert.match(source, /event\.preventDefault\(\)/);
  assert.match(source, /cancel\.type = "button"/);
  assert.match(source, /const closeModal = \(\) =>/);
  assert.match(source, /submit = el\("button"[^;]*Doel bewaren/);
  assert.match(source, /closeModal\(\)/);
});

test("goals search keeps its toolbar mounted outside result rendering", async () => {
  const source = await readFile(new URL("../js/pages/goals.js", import.meta.url), "utf8");
  const renderer = source.slice(source.indexOf("export function renderGoals"));

  assert.equal((renderer.match(/makeSearchToolbar\(/g) ?? []).length, 1);
  assert.equal((renderer.match(/header\?\.append\(toolbar\)/g) ?? []).length, 1);
  assert.match(renderer, /const toolbar = makeSearchToolbar\(\(value\) => \{\s*query = value;\s*render\(\);\s*\}\);/);
});
