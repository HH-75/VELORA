export function toLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

export function fromLocalDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return toLocalDateKey(date) === value ? date : null;
}

export function addLocalDays(dateKey, amount) {
  const date = fromLocalDateKey(dateKey);
  if (!date) return null;
  date.setDate(date.getDate() + amount);
  return toLocalDateKey(date);
}

export function addLocalMonths(dateKey, amount) {
  const date = fromLocalDateKey(dateKey);
  if (!date) return null;
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + amount);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12).getDate();
  date.setDate(Math.min(day, lastDay));
  return toLocalDateKey(date);
}

export function getWeekRange(dateKey, firstDay = 1) {
  const date = fromLocalDateKey(dateKey);
  if (!date) return null;
  const start = addLocalDays(dateKey, -((date.getDay() - firstDay + 7) % 7));
  return { start, end: addLocalDays(start, 6) };
}

export function getMonthGrid(dateKey, firstDay = 1) {
  const date = fromLocalDateKey(dateKey);
  if (!date) return [];
  const monthStart = toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), 1, 12));
  const monthEnd = toLocalDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12));
  const start = getWeekRange(monthStart, firstDay).start;
  const end = getWeekRange(monthEnd, firstDay).end;
  const days = [];
  for (let cursor = start; cursor <= end; cursor = addLocalDays(cursor, 1)) {
    days.push(cursor);
  }
  return days;
}

export function getWeekdayLabels(firstDay = 1) {
  const labels = ["Zo", "Ma", "Di", "Wo", "Do", "Vr", "Za"];
  return Array.from({ length: 7 }, (_, index) => labels[(firstDay + index) % 7]);
}

export function formatLocalDate(dateKey, format = "DD/MM/YYYY") {
  const date = fromLocalDateKey(dateKey);
  if (!date) return "Datum niet beschikbaar";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return format === "YYYY-MM-DD" ? year + "-" + month + "-" + day : day + "/" + month + "/" + year;
}

export function formatLocalTime(time, format = "24h") {
  const match = /^(\d{2}):(\d{2})$/.exec(time ?? "");
  if (!match) return "";
  const hour = Number(match[1]);
  return format === "12h" ? (hour % 12 || 12) + ":" + match[2] + " " + (hour < 12 ? "AM" : "PM") : time;
}
