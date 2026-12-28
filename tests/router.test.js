import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getRouteKey, routes } from "../js/router.js";

test("the route table contains all nine approved sections in navigation order", () => {
  assert.deepEqual(Object.keys(routes), ["dashboard", "tasks", "calendar", "notes", "finances", "budgets", "goals", "statistics", "settings"]);
});

test("valid route hashes resolve and unknown hashes fall back to Dashboard", () => {
  for (const routeKey of Object.keys(routes)) {
    assert.equal(getRouteKey("#/" + routeKey), routeKey);
  }
  assert.equal(getRouteKey("#/unknown"), "dashboard");
  assert.equal(getRouteKey(""), "dashboard");
});

test("sidebar links match every approved route and the mobile menu controls the navigation panel", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const routeKeys = [...html.matchAll(/data-route="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(routeKeys, Object.keys(routes));
  assert.match(html, /aria-controls="navigation-panel"/);
  assert.match(html, /id="navigation-panel"/);
  assert.match(html, /class="skip-link" href="#page-content"/);
});

test("Calendar has an interactive renderer and the remaining unfinished destinations retain the safe placeholder", async () => {
  const source = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");
  const router = await readFile(new URL("../js/router.js", import.meta.url), "utf8");
  const calendar = await readFile(new URL("../js/pages/calendar.js", import.meta.url), "utf8");
  const calendarDomain = await readFile(new URL("../js/domain/calendar.js", import.meta.url), "utf8");
  assert.match(source, /Deze sectie is nog niet beschikbaar/);
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
  assert.match(router, /calendar:\s*renderCalendar/);
  assert.match(calendar, /createAppointment/);
  assert.match(calendarDomain, /getTaskOccurrences/);
  assert.doesNotMatch(calendar, /innerHTML/);
});

test("task editing links can preserve the selected task through a route query", () => {
  assert.equal(getRouteKey("#/tasks?edit=task-123"), "tasks");
});

test("the selected brand logo and square app icon are wired without distorting the logo", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../css/styles.css", import.meta.url), "utf8");
  assert.match(html, /href="images\/Velora-app-icon\.png"/);
  assert.match(html, /src="images\/Velora-logo\.png" alt="Velora" width="2172" height="724"/);
  assert.match(css, /\.logo\s*\{[^}]*width:\s*100%;[^}]*height:\s*auto;/s);
  assert.match(css, /\.brand\s*\{[^}]*width:\s*min\(100%,\s*190px\)/s);
  assert.match(css, /\.brand\s*\{\s*width:\s*min\(190px,\s*55vw\)/s);
  assert.doesNotMatch(html, /brand-mark|brand-name/);
});
