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

test("unimplemented destinations use the shared safe placeholder", async () => {
  const source = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");
  assert.match(source, /Deze sectie is nog niet beschikbaar/);
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
});
