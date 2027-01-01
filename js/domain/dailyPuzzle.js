export const DAILY_HINT_LIMIT = 2;

export const DAILY_PUZZLES = Object.freeze([
  Object.freeze({
    id: "sequence-doubling",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 2, 4, 8, 16, …",
    answers: ["32"],
    solution: "32",
    hints: ["Elk getal wordt met dezelfde factor groter.", "Verdubbel het laatste getal."]
  }),
  Object.freeze({
    id: "sequence-odd-steps",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 3, 6, 11, 18, 27, …",
    answers: ["38"],
    solution: "38",
    hints: ["Kijk naar het verschil tussen opeenvolgende getallen.", "De verschillen zijn 3, 5, 7 en 9."]
  }),
  Object.freeze({
    id: "sequence-squares",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 1, 4, 9, 16, …",
    answers: ["25"],
    solution: "25",
    hints: ["Dit zijn kwadraten van opeenvolgende hele getallen.", "Het volgende getal is 5 × 5."]
  }),
  Object.freeze({
    id: "sequence-fibonacci",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 1, 1, 2, 3, 5, …",
    answers: ["8"],
    solution: "8",
    hints: ["Elk getal ontstaat uit de twee getallen ervoor.", "Tel 3 en 5 bij elkaar op."]
  }),
  Object.freeze({
    id: "reasoning-colours",
    type: "Redeneren",
    prompt: "Alle tulpen zijn bloemen. Sommige bloemen zijn geel. Kun je zeker weten dat sommige tulpen geel zijn?",
    answers: ["nee", "neen"],
    solution: "Nee. De gele bloemen hoeven geen tulpen te zijn.",
    hints: ["De gele bloemen kunnen een andere soort bloem zijn.", "De informatie zegt niets over de kleur van tulpen."]
  }),
  Object.freeze({
    id: "reasoning-balls",
    type: "Redeneren",
    prompt: "In een donkere zak liggen rode en blauwe ballen. Hoeveel ballen moet je minimaal pakken om zeker twee dezelfde kleur te hebben?",
    answers: ["3", "drie"],
    solution: "3. Met twee kleuren garanderen drie ballen een paar van dezelfde kleur.",
    hints: ["Denk aan het ongunstigste geval.", "Je kunt eerst één rode en één blauwe pakken."]
  }),
  Object.freeze({
    id: "reasoning-race",
    type: "Redeneren",
    prompt: "Je haalt tijdens een wedstrijd de loper op de tweede plaats in. Op welke plaats loop je nu?",
    answers: ["2", "tweede", "de tweede plaats"],
    solution: "Op de tweede plaats: je neemt de plek over van de loper die je inhaalt.",
    hints: ["Je neemt de plaats in van de loper die je inhaalt.", "Je bent niet voorbij de loper op de eerste plaats."]
  }),
  Object.freeze({
    id: "reasoning-clock",
    type: "Redeneren",
    prompt: "Een klok slaat 6 keer in 5 seconden. Hoeveel seconden duurt het slaan van 12 keer?",
    answers: ["11", "11 seconden"],
    solution: "11 seconden. Tussen 6 slagen zitten 5 tussenpozen; tussen 12 slagen zitten er 11.",
    hints: ["Tel de tussenpozen, niet de slagen.", "Twaalf slagen hebben elf tussenpozen."]
  }),
  Object.freeze({
    id: "pattern-calendar",
    type: "Patroon",
    prompt: "Een patroon noemt elke tweede dag: maandag, woensdag, vrijdag, … Welke dag volgt?",
    answers: ["zondag"],
    solution: "Zondag.",
    hints: ["Sla steeds één dag over.", "Na vrijdag sla je zaterdag over."]
  })
]);

export function isLocalDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.toISOString().slice(0, 10) === value;
}

export function getLocalDateKey(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error("De lokale datum voor de puzzel is ongeldig.");
  }
  return `${date.getFullYear().toString().padStart(4, "0")}-${(date.getMonth() + 1)
    .toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;
}

function getDateOrdinal(dateKey) {
  if (!isLocalDateKey(dateKey)) throw new Error("De puzzeldatum is ongeldig.");
  const [year, month, day] = dateKey.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export function getDailyPuzzle(dateKey) {
  const ordinal = getDateOrdinal(dateKey);
  return DAILY_PUZZLES[ordinal % DAILY_PUZZLES.length];
}

export function createDailyProgress(dateKey) {
  const puzzle = getDailyPuzzle(dateKey);
  return {
    date: dateKey,
    puzzleId: puzzle.id,
    status: "playing",
    hintsUsed: 0,
    attempts: 0
  };
}

export function ensureDailyProgress(records, dateKey) {
  if (records.today?.date === dateKey &&
      records.today.puzzleId === getDailyPuzzle(dateKey).id) {
    return records;
  }
  const completedToday = records.completedDays.find((day) => day.date === dateKey);
  if (completedToday) {
    return {
      ...records,
      today: {
        date: dateKey,
        puzzleId: completedToday.puzzleId,
        status: completedToday.solved ? "solved" : "revealed",
        hintsUsed: 0,
        attempts: 0
      }
    };
  }
  return { ...records, today: createDailyProgress(dateKey) };
}

function normalizeAnswer(answer) {
  return String(answer ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("nl")
    .replace(/[.,!?]/g, "")
    .replace(/\s+/g, " ");
}

export function submitDailyAnswer(progress, puzzle, answer) {
  if (progress.status !== "playing") return { progress, correct: null };
  if (progress.puzzleId !== puzzle.id) {
    throw new Error("De oplossing hoort niet bij de puzzel van vandaag.");
  }
  const normalizedAnswer = normalizeAnswer(answer);
  const correct = normalizedAnswer.length > 0 &&
    puzzle.answers.some((candidate) => normalizeAnswer(candidate) === normalizedAnswer);
  return {
    progress: {
      ...progress,
      attempts: progress.attempts + 1,
      status: correct ? "solved" : "playing"
    },
    correct
  };
}

export function useDailyHint(progress, puzzle) {
  if (progress.status !== "playing" ||
      progress.puzzleId !== puzzle.id ||
      progress.hintsUsed >= DAILY_HINT_LIMIT) {
    return { progress, hint: null };
  }
  const hint = puzzle.hints[progress.hintsUsed];
  return {
    progress: { ...progress, hintsUsed: progress.hintsUsed + 1 },
    hint
  };
}

export function revealDailySolution(progress, puzzle) {
  if (progress.status !== "playing" || progress.puzzleId !== puzzle.id) return progress;
  return { ...progress, status: "revealed" };
}

export function recordDailyCompletion(records, progress) {
  if (!["solved", "revealed"].includes(progress.status)) {
    throw new Error("Los de puzzel op of geef op voordat de dag wordt voltooid.");
  }
  if (records.completedDays.some((day) => day.date === progress.date)) return records;
  const completedDays = [...records.completedDays, {
    date: progress.date,
    puzzleId: progress.puzzleId,
    solved: progress.status === "solved"
  }].sort((left, right) => left.date.localeCompare(right.date));
  return { ...records, completedDays, today: progress };
}

export function getDailyPuzzleStatistics(records, dateKey) {
  const completedDates = records.completedDays.map((day) => day.date);
  const completed = new Set(completedDates);
  const todayOrdinal = getDateOrdinal(dateKey);
  const todayDone = completed.has(dateKey);
  let currentStreak = 0;
  let ordinal = todayOrdinal - (todayDone ? 0 : 1);
  while (completed.has(new Date(ordinal * 86400000).toISOString().slice(0, 10))) {
    currentStreak += 1;
    ordinal -= 1;
  }

  let longestStreak = 0;
  let runningStreak = 0;
  let previousOrdinal = null;
  for (const date of completedDates) {
    const currentOrdinal = getDateOrdinal(date);
    runningStreak = previousOrdinal !== null && currentOrdinal === previousOrdinal + 1
      ? runningStreak + 1
      : 1;
    longestStreak = Math.max(longestStreak, runningStreak);
    previousOrdinal = currentOrdinal;
  }

  return {
    completedPuzzles: records.completedDays.length,
    correctAnswers: records.completedDays.filter((day) => day.solved).length,
    currentStreak,
    longestStreak
  };
}
