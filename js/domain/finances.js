import { addLocalDays, addLocalMonths } from "./dates.js";

export const EXPENSE_CATEGORIES = Object.freeze([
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

export const INCOME_CATEGORIES = Object.freeze([
  "Salaris",
  "Studentenjob",
  "Uitkering",
  "Terugbetalingen",
  "Andere inkomsten"
]);

export function getTransactionCategoryOptions(type, existingCategories = []) {
  const categories = type === "income"
    ? [...INCOME_CATEGORIES]
    : type === "expense"
      ? [...EXPENSE_CATEGORIES]
      : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
  const legacyCategories = [...new Set(existingCategories.filter(Boolean))]
    .filter((category) => !categories.includes(category))
    .sort((first, second) => first.localeCompare(second, "nl"));
  return [...categories, ...legacyCategories];
}

export function parseEuroAmount(value) {
  const amount = String(value ?? "").trim();
  if (!/^\d+(?:[,.]\d{1,2})?$/.test(amount)) {
    throw new Error("Voer een geldig bedrag in, bijvoorbeeld 12,50.");
  }
  const [whole, fraction = ""] = amount.replace(",", ".").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error("Het bedrag moet groter zijn dan € 0,00.");
  }
  return cents;
}

export function normalizeTransactionInput(input) {
  const description = String(input?.description ?? "").trim();
  const category = String(input?.category ?? "").trim();
  const type = input?.type;
  const date = String(input?.date ?? "");
  if (!description) throw new Error("Geef de transactie een omschrijving.");
  if (!category) throw new Error("Geef de transactie een categorie.");
  if (type !== "income" && type !== "expense") throw new Error("Kies inkomsten of uitgaven.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Kies een geldige datum.");
  const parsedDate = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  if (parsedDate.getFullYear() !== Number(date.slice(0, 4)) || parsedDate.getMonth() + 1 !== Number(date.slice(5, 7)) || parsedDate.getDate() !== Number(date.slice(8, 10))) {
    throw new Error("Kies een geldige datum.");
  }
  const amountCents = typeof input.amountCents === "number" ? input.amountCents : parseEuroAmount(input.amount);
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) throw new Error("Het bedrag moet een positief bedrag in eurocenten zijn.");
  return { description, category, type, date, amountCents };
}

function createTransactionId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "transaction-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function createTransaction(transactions, input, now = new Date()) {
  return [...transactions, { id: createTransactionId(now), ...normalizeTransactionInput(input), isSample: false }];
}

export function updateTransaction(transactions, transactionId, input) {
  if (!transactions.some((item) => item.id === transactionId)) throw new Error("Deze transactie kan niet worden gevonden.");
  const values = normalizeTransactionInput(input);
  return transactions.map((item) => item.id === transactionId ? { ...item, ...values } : item);
}

export function deleteTransaction(transactions, transactionId) {
  if (!transactions.some((item) => item.id === transactionId)) throw new Error("Deze transactie kan niet worden gevonden.");
  return transactions.filter((item) => item.id !== transactionId);
}

function createBudgetId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "budget-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function normalizeBudgetInput(input) {
  const month = String(input?.month ?? "");
  const categoryValue = input?.category;
  const category = categoryValue === undefined || categoryValue === null ? "" : String(categoryValue).trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Kies een geldige maand voor het budget.");
  if (categoryValue !== undefined && categoryValue !== null && typeof categoryValue !== "string") {
    throw new Error("De budgetcategorie moet tekst zijn.");
  }
  const amountCents = typeof input.amountCents === "number" ? input.amountCents : parseEuroAmount(input.amount);
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) throw new Error("Het budget moet een positief bedrag in eurocenten zijn.");
  return { month, amountCents, category: category || null };
}

export function createBudget(budgets, input, now = new Date()) {
  const values = normalizeBudgetInput(input);
  if (budgets.some((budget) => budget.month === values.month && (budget.category ?? null) === values.category)) {
    throw new Error("Voor deze maand en scope bestaat al een budget.");
  }
  return [...budgets, { id: createBudgetId(now), ...values, isSample: false }];
}

export function updateBudget(budgets, budgetId, input) {
  const current = budgets.find((item) => item.id === budgetId);
  if (!current) throw new Error("Dit budget kan niet worden gevonden.");
  const values = normalizeBudgetInput(input);
  const scopeChanged = current.month !== values.month || (current.category ?? null) !== values.category;
  if (scopeChanged && budgets.some((budget) => budget.id !== budgetId && budget.month === values.month &&
    (budget.category ?? null) === values.category)) {
    throw new Error("Voor deze maand en scope bestaat al een budget.");
  }
  return budgets.map((item) => item.id === budgetId ? { ...item, ...values } : item);
}

export function deleteBudget(budgets, budgetId) {
  if (!budgets.some((item) => item.id === budgetId)) throw new Error("Dit budget kan niet worden gevonden.");
  return budgets.filter((item) => item.id !== budgetId);
}

export function getFinancialSummary(transactions) {
  const valid = transactions.filter((item) => Number.isSafeInteger(item.amountCents) && item.amountCents > 0);
  const incomeCents = valid.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amountCents, 0);
  const expenseCents = valid.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amountCents, 0);
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}

export function getExpenseCategories(transactions, monthKey) {
  const totals = new Map();
  for (const transaction of transactions) {
    if (transaction.type !== "expense" || transaction.date.slice(0, 7) !== monthKey) continue;
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amountCents);
  }
  const totalCents = [...totals.values()].reduce((sum, amount) => sum + amount, 0);
  return [...totals]
    .map(([category, amountCents]) => ({
      category,
      amountCents,
      percentage: totalCents === 0 ? 0 : amountCents / totalCents * 100
    }))
    .sort((first, second) => second.amountCents - first.amountCents || first.category.localeCompare(second.category, "nl"));
}

export function getBudgetSummaries(transactions, budgets, monthKey) {
  const monthlyExpenses = transactions.filter((item) => item.type === "expense" && item.date.slice(0, 7) === monthKey);
  return budgets
    .filter((budget) => budget.month === monthKey)
    .map((budget) => {
      const spentCents = monthlyExpenses
        .filter((transaction) => !budget.category || transaction.category === budget.category)
        .reduce((sum, transaction) => sum + transaction.amountCents, 0);
      const percentage = Math.round(spentCents / budget.amountCents * 10000) / 100;
      return {
        ...budget,
        spentCents,
        remainingCents: budget.amountCents - spentCents,
        percentage,
        progressPercentage: Math.min(100, percentage)
      };
    })
    .sort((first, second) => {
      if (!first.category && second.category) return -1;
      if (first.category && !second.category) return 1;
      return (first.category ?? "").localeCompare(second.category ?? "", "nl");
    });
}

export function getFinanceTrend(transactions, monthKey) {
  const startMonth = addLocalMonths(monthKey + "-01", -5).slice(0, 7);
  return Array.from({ length: 6 }, (_, index) => {
    const month = addLocalMonths(startMonth + "-01", index).slice(0, 7);
    const monthly = transactions.filter((item) => item.date.slice(0, 7) === month);
    return {
      month,
      incomeCents: monthly.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amountCents, 0),
      expenseCents: monthly.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amountCents, 0)
    };
  });
}

export function getMonthlyFinance(transactions, budgets, monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const start = year + "-" + String(month).padStart(2, "0") + "-01";
  const end = addLocalDays(start, new Date(year, month, 0).getDate() - 1);
  const monthly = transactions.filter((item) => item.date >= start && item.date <= end);
  const incomeCents = monthly.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amountCents, 0);
  const expenseCents = monthly.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amountCents, 0);
  const budget = budgets.find((item) => item.month === monthKey && !item.category) ?? null;
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents, budgetCents: budget?.amountCents ?? null,
    remainingCents: budget ? budget.amountCents - expenseCents : null };
}

export function formatEuro(cents) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(cents / 100);
}
