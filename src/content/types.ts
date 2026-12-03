export type Level = "beginner" | "intermediate" | "advanced";

export const LEVELS: { id: Level; label: string; desc: string }[] = [
  { id: "beginner", label: "Pemula", desc: "Kosakata dasar & kalimat sederhana (A1–A2)" },
  { id: "intermediate", label: "Menengah", desc: "Tenses, percakapan sehari-hari (B1)" },
  { id: "advanced", label: "Mahir", desc: "Struktur kompleks & ungkapan natural (B2–C1)" },
];

export type VocabItem = { word: string; meaning: string; example: string };

export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number; // index ke options
  explanation: string;
};

export type Lesson = {
  id: string;
  level: Level;
  order: number;
  title: string; // judul Inggris
  subtitle: string; // ringkasan Indonesia
  grammar: {
    topic: string;
    explanation: string[]; // paragraf, Bahasa Indonesia
    pattern?: string;
    examples: { en: string; id: string }[];
  };
  vocab: VocabItem[];
  quiz: QuizQuestion[];
  phrases: string[]; // latihan pengucapan
  scenarioId?: string; // roleplay yang cocok
};

export type Scenario = {
  id: string;
  level: Level;
  title: string;
  emoji: string;
  description: string; // Indonesia
  aiRole: string; // peran AI (Inggris, untuk prompt)
  userRole: string;
  goal: string; // tujuan percakapan (Inggris)
  opener: string; // kalimat pembuka AI
};
