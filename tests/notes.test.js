import test from "node:test";
import assert from "node:assert/strict";
import {
  createNote,
  createNoteFolder,
  deleteNote,
  deleteNoteFolder,
  getFilteredNotes,
  normalizeNoteInput,
  toggleNotePinned,
  updateNote,
  updateNoteFolder
} from "../js/domain/notes.js";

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

test("notes can be assigned to folders and pinned without losing formatted body text", () => {
  const folders = createNoteFolder([], { name: "Projecten" }, new Date("2026-12-21T09:00:00Z"));
  const originalBody = "# Idee\n\n- [ ] Eerste stap\n- [x] Afgerond";
  const notes = createNote([], { title: "Planning", body: originalBody, folderId: folders[0].id });
  assert.equal(notes[0].folderId, folders[0].id);
  assert.equal(notes[0].isPinned, false);
  assert.equal(notes[0].body, originalBody);

  const pinned = toggleNotePinned(notes, notes[0].id);
  assert.equal(pinned[0].isPinned, true);
  assert.equal(notes[0].isPinned, false);
  assert.deepEqual(getFilteredNotes(pinned, { folderId: "pinned" }).map((note) => note.id), [notes[0].id]);
  assert.deepEqual(getFilteredNotes(pinned, { folderId: folders[0].id, search: "EERSTE STAP" }).map((note) => note.id), [notes[0].id]);

  const updated = updateNote(pinned, notes[0].id, { title: "Planning gewijzigd", body: originalBody, folderId: null });
  assert.equal(updated[0].isPinned, true);
  assert.equal(updated[0].folderId, null);
});

test("note folders validate names, reject duplicates, rename, and unassign notes when deleted", () => {
  const first = createNoteFolder([], { name: "Studie" }, new Date("2026-12-21T09:00:00Z"));
  assert.throws(() => createNoteFolder(first, { name: " studie " }), /bestaat al/);
  assert.throws(() => createNoteFolder(first, { name: " " }), /Geef de map een naam/);
  assert.throws(() => createNoteFolder(first, { name: "x".repeat(41) }), /maximaal 40/);
  const renamed = updateNoteFolder(first, first[0].id, { name: "Cursussen" });
  assert.equal(renamed[0].name, "Cursussen");
  assert.throws(() => updateNoteFolder([], "missing", { name: "Project" }), /kan niet worden gevonden/);

  const note = createNote([], { title: "Samenvatting", body: "Inhoud", folderId: first[0].id });
  const deleted = deleteNoteFolder(first, note, first[0].id);
  assert.deepEqual(deleted.noteFolders, []);
  assert.equal(deleted.notes[0].id, note[0].id);
  assert.equal(deleted.notes[0].folderId, null);
  assert.throws(() => deleteNoteFolder([], note, "missing"), /kan niet worden gevonden/);
});
