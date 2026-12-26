import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DEFAULT_SETTINGS, normalizeSettings, updateSettings } from "../js/domain/settings.js";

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

test("settings UI exposes approved preferences and guarded local data controls", async () => {
  const source = await readFile(new URL("../js/pages/settings.js", import.meta.url), "utf8");
  assert.match(source, /Datumnotatie/);
  assert.match(source, /Eerste dag van de kalenderweek/);
  assert.match(source, /Gegevens exporteren/);
  assert.match(source, /Gegevens importeren/);
  assert.match(source, /requestConfirmation/);
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
});
