import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getRouteKey, routes } from "../js/router.js";

test("the route table contains seven destinations with budgets integrated into Finances", () => {
  assert.deepEqual(Object.keys(routes), ["dashboard", "tasks", "notes", "finances", "goals", "mini-games", "settings"]);
});

test("valid route hashes resolve and unknown hashes fall back to Dashboard", () => {
  for (const routeKey of Object.keys(routes)) {
    assert.equal(getRouteKey("#/" + routeKey), routeKey);
  }
  assert.equal(getRouteKey("#/unknown"), "dashboard");
  assert.equal(getRouteKey("#/calendar"), "dashboard");
  assert.equal(getRouteKey("#/statistics"), "dashboard");
  assert.equal(getRouteKey("#/budgets"), "dashboard");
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

test("standalone Calendar and Statistics pages are removed while shared calendar logic remains", async () => {
  const source = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");
  const router = await readFile(new URL("../js/router.js", import.meta.url), "utf8");
  const calendarDomain = await readFile(new URL("../js/domain/calendar.js", import.meta.url), "utf8");
  const dashboardDomain = await readFile(new URL("../js/domain/dashboard.js", import.meta.url), "utf8");
  const dashboard = await readFile(new URL("../js/pages/dashboard.js", import.meta.url), "utf8");
  const tasks = await readFile(new URL("../js/pages/tasks.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../css/styles.css", import.meta.url), "utf8");
  assert.match(source, /Deze sectie is nog niet beschikbaar/);
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
  assert.doesNotMatch(router, /renderCalendar|calendar:|statistics:/);
  assert.doesNotMatch(html, /data-route="calendar"|data-route="statistics"|icon-calendar|icon-statistics/);
  assert.doesNotMatch(css, /\.calendar-(?:view|page|toolbar|layout|panel)\b/);
  assert.match(calendarDomain, /getTaskOccurrences/);
  assert.match(dashboard, /getDashboardData/);
  assert.match(dashboardDomain, /getCalendarEvents/);
  assert.match(tasks, /getCalendarEvents/);
  assert.match(css, /\.dashboard-calendar-card\s*\{/);
});

test("Goals use a page renderer while budget management remains in Finances", async () => {
  const source = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");
  const financePage = await readFile(new URL("../js/pages/finances.js", import.meta.url), "utf8");
  const router = await readFile(new URL("../js/router.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
  assert.match(router, /goals: renderGoals/);
  assert.match(financePage, /createBudgetForm/);
  assert.doesNotMatch(html, /data-route="budgets"|href="#\/budgets"/);
});

test("Mini Games has its own route, page renderer, stylesheet, and accessible navigation link", async () => {
  const router = await readFile(new URL("../js/router.js", import.meta.url), "utf8");
  const page = await readFile(new URL("../js/pages/miniGames.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(getRouteKey("#/mini-games"), "mini-games");
  assert.match(router, /"mini-games":\s*renderMiniGames/);
  assert.match(html, /data-route="mini-games"[^>]*>[\s\S]*?<span>Mini Games<\/span>/);
  assert.match(html, /href="css\/mini-games\.css"/);
  assert.match(page, /textContent/);
  assert.doesNotMatch(page, /innerHTML/);
});

test("Mini Games overview offers all three playable cards and data-backed statistics", async () => {
  const page = await readFile(new URL("../js/pages/miniGames.js", import.meta.url), "utf8");
  const memory = await readFile(new URL("../js/pages/memoryGame.js", import.meta.url), "utf8");
  const reaction = await readFile(new URL("../js/pages/reactionChallenge.js", import.meta.url), "utf8");
  const puzzle = await readFile(new URL("../js/pages/dailyPuzzle.js", import.meta.url), "utf8");
  for (const gameId of ["memory", "reaction", "dailyPuzzle"]) {
    assert.match(page, new RegExp(`id: "${gameId}"`));
  }
  assert.match(page, /"Speel nu"/);
  assert.match(page, /"Beschikbaar"/);
  assert.match(page, /memoryRecords\.gamesPlayed/);
  assert.match(page, /reactionRecords\?\.bestReactionMs/);
  assert.match(page, /dailyStats\.currentStreak/);
  for (const source of [memory, reaction, puzzle]) {
    assert.match(source, /textContent/);
    assert.doesNotMatch(source, /innerHTML/);
  }
});

test("task editing links can preserve the selected task through a route query", () => {
  assert.equal(getRouteKey("#/tasks?edit=task-123"), "tasks");
});

test("the LifyTrack brand assets and metadata are wired without distorting the logo", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../css/styles.css", import.meta.url), "utf8");
  assert.match(html, /<title>LifyTrack — Take control\. Track your life\.<\/title>/);
  assert.match(html, /name="description" content="LifyTrack — Take control\. Track your life\./);
  assert.match(html, /sizes="512x512" href="images\/LifyTrack-app-icon\.png"/);
  assert.match(html, /href="images\/LifyTrack-app-icon\.png"/);
  assert.match(html, /src="images\/LifyTrack-logo\.png" alt="LifyTrack" width="2172" height="724"/);
  assert.match(html, /Take control\. Track your life\./);
  const icon = await readFile(new URL("../images/LifyTrack-app-icon.png", import.meta.url));
  assert.equal(icon.readUInt32BE(16), 512);
  assert.equal(icon.readUInt32BE(20), 512);
  assert.match(css, /\.logo\s*\{[^}]*width:\s*100%;[^}]*height:\s*auto;/s);
  const brandRule = css.match(/\.brand\s*\{([^}]*)\}/)?.[1];
  assert.ok(brandRule);
  assert.match(brandRule, /width:\s*min\(100%,\s*190px\)/);
  assert.doesNotMatch(brandRule, /(?:^|[;\s])(?:background(?:-[\w-]+)?|border(?:-[\w-]+)?|box-shadow)\s*:/);
  assert.match(css, /\.brand\s*\{\s*width:\s*min\(190px,\s*55vw\)/s);
  assert.doesNotMatch(html, /brand-mark|brand-name/);
});
