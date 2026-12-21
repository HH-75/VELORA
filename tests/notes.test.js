import test from "node:test";
import assert from "node:assert/strict";
import { createNote, deleteNote, normalizeNoteInput, updateNote } from "../js/domain/notes.js";

test("note input requires a non-blank title and body but preserves plain text", () => {
  const body = "First line\n<script>alert(1)</script>";
  assert.deepEqual(normalizeNoteInput({ title: "  Project ideas  ", body }), {
    title: "Project ideas",
    body
  });
  assert.throws(() => normalizeNoteInput({ title: "  ", body: "Text" }), /Geef de notitie een titel/);
  assert.throws(() => normalizeNoteInput({ title: "Titel", body: " \n " }), /Schrijf inhoud voor de notitie/);
});

test("notes can be created, updated, and deleted without mutating the source array", () => {
  const original = [];
  const created = createNote(original, { title: "Idee", body: "Eerste versie" }, new Date("2026-12-21T09:00:00Z"));
  assert.equal(original.length, 0);
  assert.equal(created.length, 1);
  assert.equal(created[0].title, "Idee");

  const updated = updateNote(created, created[0].id, { title: "Nieuw idee", body: "Aangepaste inhoud" });
  assert.equal(updated[0].id, created[0].id);
  assert.equal(updated[0].title, "Nieuw idee");
  assert.equal(updated[0].body, "Aangepaste inhoud");

  const deleted = deleteNote(updated, created[0].id);
  assert.deepEqual(deleted, []);
  assert.equal(updated.length, 1);
});

test("update and delete reject note IDs that do not exist", () => {
  assert.throws(() => updateNote([], "missing", { title: "Titel", body: "Inhoud" }), /kan niet worden gevonden/);
  assert.throws(() => deleteNote([], "missing"), /kan niet worden gevonden/);
});
