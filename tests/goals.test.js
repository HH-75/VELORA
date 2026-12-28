import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createGoal, deleteGoal, getGoalProgress, normalizeGoalInput, updateGoal } from "../js/domain/goals.js";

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

test("goal validation rejects negative values, unsupported categories and invalid dates", () => {
  assert.throws(() => normalizeGoalInput({ title: "", currentValue: 0, targetValue: 1 }), /titel/);
  assert.throws(() => normalizeGoalInput({ title: "Doel", currentValue: -1, targetValue: 1 }), /huidige waarde/);
  assert.throws(() => normalizeGoalInput({ title: "Doel", currentValue: 0, targetValue: 1, category: "other" }), /categorie/);
  assert.throws(() => normalizeGoalInput({ title: "Doel", currentValue: 0, targetValue: 1, targetDate: "2027-02-31" }), /deadline/);
});

test("goal modal wires submit and cancel actions explicitly", async () => {
  const source = await readFile(new URL("../js/pages/goals.js", import.meta.url), "utf8");
  assert.match(source, /event\.preventDefault\(\)/);
  assert.match(source, /cancel\.type = "button"/);
  assert.match(source, /const closeModal = \(\) =>/);
  assert.match(source, /submit = el\("button"[^;]*Doel bewaren/);
  assert.match(source, /closeModal\(\)/);
});
