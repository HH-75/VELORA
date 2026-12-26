export const DEFAULT_SETTINGS = Object.freeze({
  firstDayOfWeek: 1,
  dateFormat: "DD/MM/YYYY",
  timeFormat: "24h",
  density: "comfortable"
});

export function normalizeSettings(input) {
  const firstDayOfWeek = Number(input?.firstDayOfWeek);
  const dateFormat = input?.dateFormat;
  const timeFormat = input?.timeFormat;
  const density = input?.density;

  if (![0, 1].includes(firstDayOfWeek)) throw new Error("Kies maandag of zondag als eerste dag van de kalenderweek.");
  if (!["DD/MM/YYYY", "YYYY-MM-DD"].includes(dateFormat)) throw new Error("Kies een geldige datumnotatie.");
  if (!["24h", "12h"].includes(timeFormat)) throw new Error("Kies een geldige tijdnotatie.");
  if (!["comfortable", "compact"].includes(density)) throw new Error("Kies een geldige weergavedichtheid.");

  return { firstDayOfWeek, dateFormat, timeFormat, density };
}

export function updateSettings(state, input) {
  return { ...state, settings: normalizeSettings(input) };
}
