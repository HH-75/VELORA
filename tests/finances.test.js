import test from "node:test";
import assert from "node:assert/strict";
import {
  createBudget,
  createTransaction,
  deleteBudget,
  deleteTransaction,
  EXPENSE_CATEGORIES,
  getBudgetSummaries,
  getExpenseCategories,
  getFinanceTrend,
  getFinancialSummary,
  getTransactionCategoryOptions,
  INCOME_CATEGORIES,
  normalizeTransactionInput,
  normalizeBudgetInput,
  parseEuroAmount,
  updateBudget,
  updateTransaction
} from "../js/domain/finances.js";

const validInput = { description: "Boodschappen", amount: "12,50", type: "expense", category: "Dagelijks", date: "2026-12-21" };

test("transaction category choices depend on type and retain existing category labels", () => {
  assert.deepEqual(EXPENSE_CATEGORIES, [
    "Wonen",
    "Dagelijkse uitgaven / Voeding",
    "Vervoer",
    "Vrije tijd & Uitgaan",
    "Shopping / Kleding",
    "Gezondheid",
    "Verzekeringen & Financiën",
    "Telecom & Abonnementen",
    "Geldopnames",
    "Overige / Niet-gecategoriseerd"
  ]);
  assert.deepEqual(INCOME_CATEGORIES, [
    "Salaris",
    "Studentenjob",
    "Uitkering",
    "Terugbetalingen",
    "Andere inkomsten"
  ]);
  assert.deepEqual(getTransactionCategoryOptions("expense", ["Dagelijks", "Wonen"]),
    [...EXPENSE_CATEGORIES, "Dagelijks"]);
  assert.deepEqual(getTransactionCategoryOptions("income", ["Inkomsten"]), [...INCOME_CATEGORIES, "Inkomsten"]);
  assert.equal(normalizeTransactionInput(validInput).category, "Dagelijks");
});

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

test("monthly budgets support validated immutable create, update and delete", () => {
  const created = createBudget([], { month: "2026-12", amount: "250,00", category: "Wonen" },
    new Date("2026-12-01T10:00:00Z"));
  assert.equal(created.length, 1);
  assert.equal(created[0].amountCents, 25000);
  assert.equal(created[0].category, "Wonen");
  assert.equal(created[0].isSample, false);
  assert.throws(() => createBudget(created, { month: "2026-12", amount: "100", category: "Wonen" }), /bestaat al/);

  const updated = updateBudget(created, created[0].id, { month: "2027-01", amountCents: 30000, category: "" });
  assert.equal(updated[0].id, created[0].id);
  assert.equal(updated[0].month, "2027-01");
  assert.equal(updated[0].amountCents, 30000);
  assert.equal(updated[0].category, null);
  assert.equal(created[0].month, "2026-12");
  assert.equal(deleteBudget(updated, created[0].id).length, 0);
  assert.throws(() => normalizeBudgetInput({ month: "2026-13", amount: "1" }), /geldige maand/);
  assert.throws(() => normalizeBudgetInput({ month: "2026-12", amount: "0" }), /groter zijn dan/);
  assert.throws(() => updateBudget([], "missing", { month: "2026-12", amount: "1" }), /kan niet worden gevonden/);
  const second = createBudget(created, { month: "2026-12", amount: "100", category: "Eten" });
  assert.throws(() => updateBudget(second, second[1].id, { month: "2026-12", amount: "100", category: "Wonen" }), /bestaat al/);
  assert.throws(() => deleteBudget([], "missing"), /kan niet worden gevonden/);
});

test("budget progress counts only matching-month expenses and respects category limits", () => {
  const transactions = [
    { type: "expense", category: "Wonen", amountCents: 8000, date: "2026-12-02" },
    { type: "expense", category: "Wonen", amountCents: 3000, date: "2026-12-20" },
    { type: "expense", category: "Dagelijkse uitgaven / Voeding", amountCents: 2000, date: "2026-12-10" },
    { type: "income", category: "Salaris", amountCents: 50000, date: "2026-12-12" },
    { type: "expense", category: "Wonen", amountCents: 9000, date: "2027-01-02" }
  ];
  const budgets = [
    { id: "overall", month: "2026-12", amountCents: 15000 },
    { id: "housing", month: "2026-12", amountCents: 10000, category: "Wonen" },
    { id: "food", month: "2026-12", amountCents: 2000, category: "Dagelijkse uitgaven / Voeding" }
  ];
  const summaries = getBudgetSummaries(transactions, budgets, "2026-12");
  assert.deepEqual(summaries.map(({ id, spentCents, remainingCents, percentage, progressPercentage }) => ({
    id, spentCents, remainingCents, percentage, progressPercentage
  })), [
    { id: "overall", spentCents: 13000, remainingCents: 2000, percentage: 86.67, progressPercentage: 86.67 },
    { id: "food", spentCents: 2000, remainingCents: 0, percentage: 100, progressPercentage: 100 },
    { id: "housing", spentCents: 11000, remainingCents: -1000, percentage: 110, progressPercentage: 100 }
  ]);
  assert.equal(getBudgetSummaries(transactions, budgets, "2027-02").length, 0);
});

test("legacy category labels remain unchanged in expense charts and budget progress", () => {
  const transactions = [
    { type: "expense", category: "Eten", amountCents: 1500, date: "2026-12-02" },
    { type: "expense", category: "Dagelijkse uitgaven / Voeding", amountCents: 500, date: "2026-12-03" }
  ];
  const budgets = [{ id: "legacy-food", month: "2026-12", amountCents: 2000, category: "Eten" }];

  assert.deepEqual(getExpenseCategories(transactions, "2026-12").map(({ category }) => category),
    ["Eten", "Dagelijkse uitgaven / Voeding"]);
  assert.equal(getBudgetSummaries(transactions, budgets, "2026-12")[0].spentCents, 1500);
  assert.equal(getTransactionCategoryOptions("expense", ["Eten"]).at(-1), "Eten");
});

test("expense category totals and six-month trend derive from selected period transactions", () => {
  const transactions = [
    { type: "expense", category: "Dagelijkse uitgaven / Voeding", amountCents: 1000, date: "2026-12-02" },
    { type: "expense", category: "Wonen", amountCents: 3000, date: "2026-12-05" },
    { type: "income", category: "Studentenjob", amountCents: 12000, date: "2026-12-10" },
    { type: "expense", category: "Dagelijkse uitgaven / Voeding", amountCents: 500, date: "2027-01-02" }
  ];
  assert.deepEqual(getExpenseCategories(transactions, "2026-12"), [
    { category: "Wonen", amountCents: 3000, percentage: 75 },
    { category: "Dagelijkse uitgaven / Voeding", amountCents: 1000, percentage: 25 }
  ]);
  const trend = getFinanceTrend(transactions, "2027-01");
  assert.deepEqual(trend.map((item) => item.month), ["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
  assert.equal(trend[4].incomeCents, 12000);
  assert.equal(trend[4].expenseCents, 4000);
  assert.equal(trend[5].expenseCents, 500);
});
