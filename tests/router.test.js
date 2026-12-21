import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getRouteKey, routes } from "../js/router.js";

test("the route table contains only the four reduced sections", () => {
  assert.deepEqual(Object.keys(routes), ["dashboard", "tasks", "notes", "finances"]);
});

test("valid route hashes resolve and unknown hashes fall back to Dashboard", () => {
  assert.equal(getRouteKey("#/dashboard"), "dashboard");
  assert.equal(getRouteKey("#/tasks"), "tasks");
  assert.equal(getRouteKey("#/notes"), "notes");
  assert.equal(getRouteKey("#/finances"), "finances");
  assert.equal(getRouteKey("#/unknown"), "dashboard");
  assert.equal(getRouteKey(""), "dashboard");
});

test("sidebar links match the four routes and exclude removed sections", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const routeKeys = [...html.matchAll(/data-route="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(routeKeys, ["dashboard", "tasks", "notes", "finances"]);
  assert.doesNotMatch(html, /href="#\/(goals|calendar|statistics|settings)"/);
});
