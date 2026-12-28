export function normalizeNoteInput(input) {
  const title = String(input?.title ?? "").trim();
  const body = String(input?.body ?? "");

  if (!title) throw new Error("Geef de notitie een titel.");
  if (!body.trim()) throw new Error("Schrijf inhoud voor de notitie.");

  const values = { title, body };
  if (Object.hasOwn(input ?? {}, "folderId")) {
    const folderId = input.folderId === null || input.folderId === "" ? null : String(input.folderId).trim();
    if (folderId !== null && !folderId) throw new Error("Kies een geldige map.");
    values.folderId = folderId;
  }
  return values;
}

function createNoteId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "note-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function createNote(notes, input, now = new Date()) {
  const values = normalizeNoteInput(input);
  return [...notes, {
    id: createNoteId(now),
    ...values,
    isPinned: false,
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

export function toggleNotePinned(notes, noteId) {
  if (!notes.some((note) => note.id === noteId)) throw new Error("Deze notitie kan niet worden gevonden.");
  return notes.map((note) => note.id === noteId ? { ...note, isPinned: !note.isPinned } : note);
}

export function getFilteredNotes(notes, { folderId = "all", search = "" } = {}) {
  const query = String(search).trim().toLocaleLowerCase("nl");
  return notes
    .filter((note) => folderId === "all" ||
      (folderId === "pinned" ? note.isPinned === true : note.folderId === folderId))
    .filter((note) => !query ||
      (note.title + "\n" + note.body).toLocaleLowerCase("nl").includes(query))
    .sort((first, second) => Number(second.isPinned === true) - Number(first.isPinned === true) ||
      first.title.localeCompare(second.title, "nl"));
}

export function normalizeNoteFolderInput(input) {
  const name = String(input?.name ?? "").trim();
  if (!name) throw new Error("Geef de map een naam.");
  if (name.length > 40) throw new Error("Een mapnaam mag maximaal 40 tekens bevatten.");
  return { name };
}

function createNoteFolderId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "note-folder-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

function hasDuplicateFolderName(folders, name, excludedId = null) {
  return folders.some((folder) => folder.id !== excludedId &&
    folder.name.trim().toLocaleLowerCase("nl") === name.toLocaleLowerCase("nl"));
}

export function createNoteFolder(folders, input, now = new Date()) {
  const values = normalizeNoteFolderInput(input);
  if (hasDuplicateFolderName(folders, values.name)) throw new Error("Er bestaat al een map met deze naam.");
  return [...folders, { id: createNoteFolderId(now), ...values }];
}

export function updateNoteFolder(folders, folderId, input) {
  if (!folders.some((folder) => folder.id === folderId)) throw new Error("Deze map kan niet worden gevonden.");
  const values = normalizeNoteFolderInput(input);
  if (hasDuplicateFolderName(folders, values.name, folderId)) throw new Error("Er bestaat al een map met deze naam.");
  return folders.map((folder) => folder.id === folderId ? { ...folder, ...values } : folder);
}

export function deleteNoteFolder(folders, notes, folderId) {
  if (!folders.some((folder) => folder.id === folderId)) throw new Error("Deze map kan niet worden gevonden.");
  return {
    noteFolders: folders.filter((folder) => folder.id !== folderId),
    notes: notes.map((note) => note.folderId === folderId ? { ...note, folderId: null } : note)
  };
}
