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
  }),
  Object.freeze({
    id: "sequence-rising-odd-steps",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 4, 7, 12, 19, 28, …",
    answers: ["39"],
    solution: "39. De verschillen zijn 3, 5, 7, 9 en daarna 11.",
    hints: ["Bekijk de verschillen tussen de getallen.", "De verschillen worden telkens 2 groter."]
  }),
  Object.freeze({
    id: "sequence-triples",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 1, 3, 9, 27, …",
    answers: ["81"],
    solution: "81. Elk getal wordt met 3 vermenigvuldigd.",
    hints: ["Gebruik steeds dezelfde vermenigvuldigingsfactor.", "Vermenigvuldig 27 met 3."]
  }),
  Object.freeze({
    id: "sequence-triangular",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 1, 3, 6, 10, …",
    answers: ["15"],
    solution: "15. Tel achtereenvolgens 2, 3, 4 en daarna 5 op.",
    hints: ["De optelstappen worden telkens 1 groter.", "Tel 5 op bij 10."]
  }),
  Object.freeze({
    id: "sequence-falling-steps",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 30, 27, 23, 18, …",
    answers: ["12"],
    solution: "12. Je trekt achtereenvolgens 3, 4, 5 en daarna 6 af.",
    hints: ["Bekijk hoeveel er telkens afgaat.", "Trek 6 af van 18."]
  }),
  Object.freeze({
    id: "sequence-growing-additions",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 2, 3, 5, 8, 12, …",
    answers: ["17"],
    solution: "17. De verschillen zijn 1, 2, 3, 4 en daarna 5.",
    hints: ["De optelstap is telkens één groter.", "Tel 5 op bij 12."]
  }),
  Object.freeze({
    id: "sequence-double-plus-one",
    type: "Getallenreeks",
    prompt: "Welk getal volgt? 2, 5, 11, 23, 47, …",
    answers: ["95"],
    solution: "95. Vermenigvuldig telkens met 2 en tel er 1 bij op.",
    hints: ["Probeer elk getal te verdubbelen.", "Twee keer 47 plus 1 is 95."]
  }),
  Object.freeze({
    id: "reasoning-sheep",
    type: "Redeneren",
    prompt: "Een boer heeft 17 schapen. Alle behalve 9 lopen weg. Hoeveel schapen blijven er?",
    answers: ["9", "negen"],
    solution: "9 schapen. 'Alle behalve 9' betekent dat er 9 overblijven.",
    hints: ["Let goed op de woorden 'alle behalve'.", "De 9 die niet weglopen, blijven over."]
  }),
  Object.freeze({
    id: "reasoning-apples",
    type: "Redeneren",
    prompt: "Er liggen 3 appels op tafel. Je pakt er 2. Hoeveel appels heb jij nu?",
    answers: ["2", "twee"],
    solution: "2 appels. Dat zijn de appels die je hebt gepakt.",
    hints: ["De vraag is hoeveel jij hebt, niet hoeveel er blijven liggen.", "Je hebt de 2 gepakte appels."]
  }),
  Object.freeze({
    id: "reasoning-months",
    type: "Redeneren",
    prompt: "Hoeveel maanden in een jaar hebben minstens 28 dagen?",
    answers: ["12", "twaalf"],
    solution: "12 maanden. Iedere maand heeft minstens 28 dagen.",
    hints: ["Denk niet alleen aan februari.", "Alle maanden hebben minstens 28 dagen."]
  }),
  Object.freeze({
    id: "reasoning-family",
    type: "Redeneren",
    prompt: "Twee vaders en twee zonen gaan wandelen. Er zijn maar drie personen. Welke drie?",
    answers: ["opa vader zoon", "grootvader vader zoon", "opa, vader en zoon"],
    solution: "Een opa, zijn zoon en zijn kleinzoon. De middelste persoon is tegelijk vader en zoon.",
    hints: ["Eén persoon kan tegelijk iemands vader en iemands zoon zijn.", "De drie generaties zijn opa, vader en zoon."]
  }),
  Object.freeze({
    id: "reasoning-candles",
    type: "Redeneren",
    prompt: "Er staan 5 kaarsen. Je blaast er 2 uit. Hoeveel kaarsen staan er nog?",
    answers: ["5", "vijf"],
    solution: "5 kaarsen. Uitblazen verandert niet hoeveel kaarsen er staan.",
    hints: ["De vraag gaat over kaarsen die er staan, niet over brandende kaarsen.", "De 2 uitgeblazen kaarsen staan er ook nog."]
  }),
  Object.freeze({
    id: "reasoning-birds",
    type: "Redeneren",
    prompt: "Er zitten 4 vogels op een tak. Eén vogel vliegt weg. Hoeveel vogels blijven zitten?",
    answers: ["3", "drie"],
    solution: "3 vogels blijven zitten.",
    hints: ["Tel alleen de vogels die niet wegvliegen.", "Trek 1 af van 4."]
  }),
  Object.freeze({
    id: "pattern-shapes",
    type: "Patroon",
    prompt: "Welke vorm volgt? Vierkant, driehoek, vierkant, driehoek, …",
    answers: ["vierkant", "een vierkant"],
    solution: "Een vierkant. De twee vormen wisselen elkaar af.",
    hints: ["Het patroon wisselt steeds tussen twee vormen.", "Na de driehoek komt weer een vierkant."]
  }),
  Object.freeze({
    id: "pattern-stars-moon",
    type: "Patroon",
    prompt: "Welk symbool volgt? Ster, ster, maan, ster, ster, maan, …",
    answers: ["ster", "een ster"],
    solution: "Een ster. Het patroon herhaalt steeds twee sterren en een maan.",
    hints: ["Zoek het groepje dat steeds terugkomt.", "Na de maan begint het groepje opnieuw."]
  }),
  Object.freeze({
    id: "pattern-letter-pairs",
    type: "Patroon",
    prompt: "Welk paar volgt? 1A, 2B, 3C, …",
    answers: ["4d", "4 d"],
    solution: "4D. Zowel het getal als de letter schuift één plaats op.",
    hints: ["Het getal en de letter volgen elk hun eigen volgorde.", "Na 3 komt 4 en na C komt D."]
  }),
  Object.freeze({
    id: "pattern-colour-cycle",
    type: "Patroon",
    prompt: "Welke kleur volgt? Rood, blauw, geel, rood, blauw, …",
    answers: ["geel"],
    solution: "Geel. Het patroon herhaalt rood, blauw en geel.",
    hints: ["Het patroon bestaat uit drie kleuren.", "Na rood en blauw komt geel."]
  }),
  Object.freeze({
    id: "pattern-alternating-letters",
    type: "Patroon",
    prompt: "Welke letter volgt? A, C, E, G, …",
    answers: ["i"],
    solution: "I. Sla telkens één letter over.",
    hints: ["De letters staan steeds twee plaatsen uit elkaar.", "Na G sla je H over."]
  }),
  Object.freeze({
    id: "pattern-doubling",
    type: "Patroon",
    prompt: "Welk getal volgt? 1, 2, 4, 8, …",
    answers: ["16"],
    solution: "16. Elk getal wordt verdubbeld.",
    hints: ["Elk getal wordt met dezelfde factor groter.", "Verdubbel 8."]
  })
]);

const LEGACY_DAILY_PUZZLES = DAILY_PUZZLES.slice(0, 9);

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

export function getDailyPuzzleById(puzzleId) {
  return DAILY_PUZZLES.find((puzzle) => puzzle.id === puzzleId) ?? null;
}

export function isDailyPuzzleForDate(puzzleId, dateKey) {
  const ordinal = getDateOrdinal(dateKey);
  return getDailyPuzzle(dateKey).id === puzzleId ||
    LEGACY_DAILY_PUZZLES[ordinal % LEGACY_DAILY_PUZZLES.length].id === puzzleId;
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
      isDailyPuzzleForDate(records.today.puzzleId, dateKey)) {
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
