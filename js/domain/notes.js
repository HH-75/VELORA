export function normalizeNoteInput(input) {
  const title = String(input?.title ?? "").trim();
  const body = String(input?.body ?? "");

  if (!title) throw new Error("Geef de notitie een titel.");
  if (!body.trim()) throw new Error("Schrijf inhoud voor de notitie.");

  return { title, body };
}

function createNoteId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "note-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function createNote(notes, input, now = new Date()) {
  const values = normalizeNoteInput(input);
  return [...notes, {
    id: createNoteId(now),
    ...values,
    isSample: false
  }];
}

export function updateNote(notes, noteId, input) {
  if (!notes.some((note) => note.id === noteId)) throw new Error("Deze notitie kan niet worden gevonden.");
  const values = normalizeNoteInput(input);
  return notes.map((note) => note.id === noteId ? { ...note, ...values } : note);
}

export function deleteNote(notes, noteId) {
  if (!notes.some((note) => note.id === noteId)) throw new Error("Deze notitie kan niet worden gevonden.");
  return notes.filter((note) => note.id !== noteId);
}
