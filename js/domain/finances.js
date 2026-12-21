import { addLocalDays } from "./dates.js";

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

export function getFinancialSummary(transactions) {
  const valid = transactions.filter((item) => Number.isSafeInteger(item.amountCents) && item.amountCents > 0);
  const incomeCents = valid.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amountCents, 0);
  const expenseCents = valid.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amountCents, 0);
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}

export function getMonthlyFinance(transactions, budgets, monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const start = year + "-" + String(month).padStart(2, "0") + "-01";
  const end = addLocalDays(start, new Date(year, month, 0).getDate() - 1);
  const monthly = transactions.filter((item) => item.date >= start && item.date <= end);
  const incomeCents = monthly.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amountCents, 0);
  const expenseCents = monthly.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amountCents, 0);
  const budget = budgets.find((item) => item.month === monthKey) ?? null;
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents, budgetCents: budget?.amountCents ?? null,
    remainingCents: budget ? budget.amountCents - expenseCents : null };
}

export function formatEuro(cents) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(cents / 100);
}
