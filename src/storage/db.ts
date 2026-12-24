import type { Table } from 'dexie';
import Dexie from 'dexie';
import type { ExamTiming } from '@/engine/assessment/exam.ts';
import type { AttemptOutcome, MasteryRecord } from '@/engine/assessment/mastery.ts';
import type { Difficulty } from '@/engine/generation/types.ts';

/** One finished exercise attempt (one per exercise instance). */
export interface AttemptRow {
  id?: number;
  at: number;
  generator: string;
  difficulty: Difficulty;
  seed: number;
  skills: string[];
  outcome: AttemptOutcome;
  quality: number | null;
  hintsUsed: number;
  hintsAvailable: number;
  retries: number;
  mistakeId?: string;
  durationMs: number;
  answer: string;
  context: 'practice' | 'lesson' | 'exam';
}

export interface LessonProgressRow {
  lessonId: string;
  sectionsSeen: string[];
  lastSection: string | null;
  completed: boolean;
  timeMs: number;
  updatedAt: number;
}

/** Active time per day and activity kind. */
export interface ActivityRow {
  day: string; // YYYY-MM-DD, local time
  kind: 'learn' | 'practice' | 'exam' | 'explore' | 'formulas';
  ms: number;
}

export interface BookmarkRow {
  formulaId: string;
  createdAt: number;
}

export interface PredictionRow {
  key: string; // lessonId:blockId
  choice: number;
  correct: boolean;
  at: number;
}

/** One question in a mock exam, with the answers as the learner typed them. */
export interface ExamItemRow {
  generator: string;
  difficulty: Difficulty;
  seed: number;
  answers: string[];
  /** Time with the question on screen. */
  ms: number;
  /** Set when the exam is marked. */
  mark?: { points: number; possible: number };
}

/** A part keeps its own rules, so an exam stays as it was if the blueprint changes later. */
export interface ExamPartRow {
  aids: boolean;
  minutes: number;
  startedAt: number | null;
  finishedAt: number | null;
  items: ExamItemRow[];
}

export interface ExamRow {
  /** Also the key. */
  startedAt: number;
  exam: string;
  set: number;
  timing: ExamTiming;
  /** Null until the last part is handed in and the answers are marked. */
  markedAt: number | null;
  parts: ExamPartRow[];
}

export class MathForgeDB extends Dexie {
  attempts!: Table<AttemptRow, number>;
  mastery!: Table<MasteryRecord, string>;
  lessons!: Table<LessonProgressRow, string>;
  activity!: Table<ActivityRow, [string, string]>;
  bookmarks!: Table<BookmarkRow, string>;
  predictions!: Table<PredictionRow, string>;
  exams!: Table<ExamRow, number>;

  constructor(name = 'mathforge') {
    super(name);
    this.version(1).stores({
      attempts: '++id, at, generator, [generator+at]',
      mastery: 'skillId',
      lessons: 'lessonId, updatedAt',
      activity: '[day+kind], day',
      bookmarks: 'formulaId, createdAt',
      predictions: 'key',
    });
    this.version(2).stores({ exams: 'startedAt' });
  }
}

export const db = new MathForgeDB();
