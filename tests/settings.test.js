import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DEFAULT_SETTINGS, normalizeSettings, updateSettings } from "../js/domain/settings.js";
import { createStorage } from "../js/storage.js";

test("settings normalize supported display preferences", () => {
  assert.deepEqual(normalizeSettings({
    firstDayOfWeek: "0",
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    density: "compact"
  }), {
    firstDayOfWeek: 0,
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    density: "compact"
  });
  assert.deepEqual(DEFAULT_SETTINGS, {
    firstDayOfWeek: 1,
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    density: "comfortable"
  });
});

test("settings reject unsupported preference values without mutating application state", () => {
  const state = { settings: { ...DEFAULT_SETTINGS }, tasks: [] };
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, firstDayOfWeek: "2" }), /maandag of zondag/);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, dateFormat: "MM/DD/YYYY" }), /datumnotatie/);
  assert.throws(() => normalizeSettings({ ...DEFAULT_SETTINGS, density: "wide" }), /weergavedichtheid/);
  assert.deepEqual(state.settings, DEFAULT_SETTINGS);
  assert.deepEqual(updateSettings(state, { ...DEFAULT_SETTINGS, density: "compact" }).settings, {
    ...DEFAULT_SETTINGS,
    density: "compact"
  });
});

test("updated preferences persist across storage reload without replacing user records", () => {
  const values = new Map();
  const storage = createStorage({
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  });
  const state = storage.load(new Date(2027, 0, 1));
  const next = updateSettings(state, {
    firstDayOfWeek: "0",
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    density: "compact"
  });

  storage.save(next);

  const restored = storage.load();
  assert.deepEqual(restored.settings, {
    firstDayOfWeek: 0,
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    density: "compact"
  });
  assert.deepEqual(restored.tasks, state.tasks);
  assert.deepEqual(restored.notes, state.notes);
  assert.deepEqual(restored.transactions, state.transactions);
});

test("settings UI exposes approved preferences and guarded local data controls", async () => {
  const source = await readFile(new URL("../js/pages/settings.js", import.meta.url), "utf8");
  const app = await readFile(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(source, /Datumnotatie/);
  assert.match(source, /Eerste dag van de kalenderweek/);
  assert.match(source, /Gegevens exporteren/);
  assert.match(source, /Gegevens importeren/);
  assert.match(source, /form\.noValidate = true/);
  assert.match(source, /Reservekopie gedownload\./);
  assert.match(source, /De reservekopie kon niet worden gedownload/);
  assert.match(source, /settings-field-help/);
  assert.match(source, /requestConfirmation/);
  assert.match(source, /Mini Games-records/);
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
  assert.match(app, /memoryGameStorage\.clear\(\)/);
});
