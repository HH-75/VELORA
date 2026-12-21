import test from "node:test";
import assert from "node:assert/strict";
import {
  createTransaction,
  deleteTransaction,
  getFinancialSummary,
  normalizeTransactionInput,
  parseEuroAmount,
  updateTransaction
} from "../js/domain/finances.js";

const validInput = { description: "Boodschappen", amount: "12,50", type: "expense", category: "Dagelijks", date: "2026-12-21" };

test("euro amount input is converted to positive integer cents", () => {
  assert.equal(parseEuroAmount("12,50"), 1250);
  assert.equal(parseEuroAmount("12.5"), 1250);
  assert.throws(() => parseEuroAmount("0"), /groter zijn dan/);
  assert.throws(() => parseEuroAmount("-1,00"), /geldig bedrag/);
  assert.throws(() => parseEuroAmount("1,234"), /geldig bedrag/);
});

test("transaction validation requires description, category, type, valid date and positive cents", () => {
  assert.deepEqual(normalizeTransactionInput(validInput), {
    description: "Boodschappen", category: "Dagelijks", type: "expense", date: "2026-12-21", amountCents: 1250
  });
  assert.throws(() => normalizeTransactionInput({ ...validInput, description: " " }), /omschrijving/);
  assert.throws(() => normalizeTransactionInput({ ...validInput, category: " " }), /categorie/);
  assert.throws(() => normalizeTransactionInput({ ...validInput, type: "other" }), /Kies inkomsten/);
  assert.throws(() => normalizeTransactionInput({ ...validInput, date: "2026-02-30" }), /geldige datum/);
  assert.throws(() => normalizeTransactionInput({ ...validInput, amountCents: 0 }), /positief bedrag/);
});

test("transactions support immutable create, update and delete operations", () => {
  const created = createTransaction([], validInput, new Date("2026-12-21T10:00:00Z"));
  assert.equal(created[0].amountCents, 1250);
  assert.equal(created[0].isSample, false);
  const updated = updateTransaction(created, created[0].id, { ...validInput, amount: "20", type: "income" });
  assert.equal(updated[0].id, created[0].id);
  assert.equal(updated[0].amountCents, 2000);
  assert.equal(updated[0].type, "income");
  assert.equal(deleteTransaction(updated, created[0].id).length, 0);
  assert.equal(created[0].amountCents, 1250);
  assert.throws(() => updateTransaction([], "missing", validInput), /kan niet worden gevonden/);
  assert.throws(() => deleteTransaction([], "missing"), /kan niet worden gevonden/);
});

test("financial totals use only valid stored integer-cent amounts", () => {
  assert.deepEqual(getFinancialSummary([
    { type: "income", amountCents: 10000 },
    { type: "expense", amountCents: 1250 },
    { type: "expense", amountCents: -400 },
    { type: "income", amountCents: 12.5 },
    { type: "other", amountCents: 900 }
  ]), { incomeCents: 10000, expenseCents: 1250, balanceCents: 8750 });
});
