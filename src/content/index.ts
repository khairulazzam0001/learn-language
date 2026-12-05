import type { Lesson, Level, Scenario, VocabItem } from "./types";
import { beginnerLessons } from "./lessons-beginner";
import { intermediateLessons } from "./lessons-intermediate";
import { advancedLessons } from "./lessons-advanced";

export * from "./types";

export const LESSONS: Lesson[] = [...beginnerLessons, ...intermediateLessons, ...advancedLessons];

export function getLesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function lessonsByLevel(level: Level): Lesson[] {
  return LESSONS.filter((l) => l.level === level).sort((a, b) => a.order - b.order);
}

/** Pelajaran sebelumnya dalam urutan kurikulum (lintas level). */
export function previousLesson(id: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i > 0 ? LESSONS[i - 1] : undefined;
}

export function nextLesson(id: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i >= 0 ? LESSONS[i + 1] : undefined;
}

export type Card = VocabItem & { id: string; lessonId: string };

export function cardsForLesson(lesson: Lesson): Card[] {
  return lesson.vocab.map((v, i) => ({ ...v, id: `${lesson.id}:${i}`, lessonId: lesson.id }));
}

export const ALL_CARDS: Card[] = LESSONS.flatMap(cardsForLesson);

export function getCard(id: string): Card | undefined {
  return ALL_CARDS.find((c) => c.id === id);
}

export const PASS_SCORE = 70; // persen minimal kuis untuk membuka pelajaran berikutnya

export const SCENARIOS: Scenario[] = [
  {
    id: "meet-new-friend",
    level: "beginner",
    title: "Kenalan dengan Teman Baru",
    emoji: "👋",
    description: "Kamu bertemu Emma, mahasiswa pertukaran dari Kanada, di sebuah acara kampus.",
    aiRole: "Emma, a friendly 22-year-old exchange student from Toronto, Canada, who just arrived in Indonesia",
    userRole: "a local student meeting Emma at a campus event",
    goal: "Introduce yourselves, ask where each other is from, and talk about hobbies.",
    opener: "Hi there! I'm Emma. I just arrived here last week. What's your name?",
  },
  {
    id: "coffee-shop",
    level: "beginner",
    title: "Memesan di Coffee Shop",
    emoji: "☕",
    description: "Pesan minuman dan makanan di kafe di London. AI berperan sebagai barista.",
    aiRole: "Sam, a cheerful barista at a small coffee shop in London",
    userRole: "a customer ordering drinks and snacks",
    goal: "Order a drink and a snack, answer the barista's questions (size, milk, here or to go), and pay.",
    opener: "Good morning! Welcome to Bean & Leaf. What can I get for you today?",
  },
  {
    id: "shopping-clothes",
    level: "intermediate",
    title: "Belanja Pakaian",
    emoji: "🛍️",
    description: "Cari jaket yang pas: tanya ukuran, warna, harga, dan bandingkan pilihan.",
    aiRole: "Lisa, a helpful shop assistant at a clothing store in Sydney",
    userRole: "a customer looking for a jacket",
    goal: "Find a jacket, ask about sizes, colours and prices, compare two options, and decide.",
    opener: "Hi! Are you looking for anything in particular today?",
  },
  {
    id: "hotel-checkin",
    level: "intermediate",
    title: "Check-in Hotel",
    emoji: "🏨",
    description: "Check-in di hotel, tanyakan fasilitas, dan atasi masalah kecil dengan kamar.",
    aiRole: "Daniel, a polite front-desk receptionist at a hotel in New York",
    userRole: "a guest checking in",
    goal: "Check in with your reservation, ask about breakfast, Wi-Fi and checkout time, and request something extra.",
    opener: "Good evening, and welcome to the Hudson Hotel. Do you have a reservation with us?",
  },
  {
    id: "weekend-story",
    level: "intermediate",
    title: "Cerita Akhir Pekan",
    emoji: "🗓️",
    description: "Rekan kerjamu bertanya tentang akhir pekanmu. Latihan Simple Past.",
    aiRole: "Mike, a curious and friendly coworker at an international office",
    userRole: "a coworker chatting on Monday morning",
    goal: "Tell Mike what you did last weekend with details, and ask about his weekend too.",
    opener: "Morning! How was your weekend? Did you do anything fun?",
  },
  {
    id: "job-interview-basic",
    level: "intermediate",
    title: "Wawancara Kerja (Dasar)",
    emoji: "💼",
    description: "Wawancara untuk posisi staf di perusahaan internasional. Pertanyaan umum.",
    aiRole: "Ms. Carter, an HR manager interviewing candidates for an entry-level office position",
    userRole: "a job candidate",
    goal: "Introduce yourself, talk about your experience and strengths, and ask one question about the job.",
    opener: "Thank you for coming in today. Could you start by telling me a little about yourself?",
  },
  {
    id: "job-interview",
    level: "advanced",
    title: "Wawancara Kerja (Lanjut)",
    emoji: "🎯",
    description: "Wawancara posisi senior: pertanyaan perilaku, situasi sulit, dan negosiasi.",
    aiRole: "David Chen, a senior hiring manager at a global tech company, asking behavioural and situational questions",
    userRole: "a candidate for a senior role",
    goal: "Answer behavioural questions using concrete examples, handle a hypothetical scenario, and discuss expectations.",
    opener: "Great to meet you. To start, tell me about a time you had to handle a difficult situation at work.",
  },
  {
    id: "complaint-call",
    level: "advanced",
    title: "Menelepon Layanan Pelanggan",
    emoji: "📞",
    description: "Pesananmu terlambat dan rusak. Sampaikan keluhan dengan sopan tapi tegas.",
    aiRole: "Alex, a customer-service agent for an online electronics store, who follows procedure",
    userRole: "a customer whose order arrived late and damaged",
    goal: "Explain the problem clearly, report what happened, and negotiate a refund or replacement politely.",
    opener: "Thank you for calling TechMart customer support, this is Alex. How can I help you today?",
  },
  {
    id: "free-talk",
    level: "beginner",
    title: "Ngobrol Bebas",
    emoji: "💬",
    description: "Ngobrol santai tentang topik apa saja dengan partner bahasa AI.",
    aiRole: "Jordan, a friendly English conversation partner who loves chatting about everyday life",
    userRole: "an English learner",
    goal: "Have a natural, relaxed conversation about any everyday topic the learner chooses.",
    opener: "Hey! Nice to chat with you. What would you like to talk about today?",
  },
];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
