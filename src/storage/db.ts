import type { Table } from 'dexie';
import Dexie from 'dexie';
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
  context: 'practice' | 'lesson';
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
  kind: 'learn' | 'practice' | 'explore' | 'formulas';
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

export class MathForgeDB extends Dexie {
  attempts!: Table<AttemptRow, number>;
  mastery!: Table<MasteryRecord, string>;
  lessons!: Table<LessonProgressRow, string>;
  activity!: Table<ActivityRow, [string, string]>;
  bookmarks!: Table<BookmarkRow, string>;
  predictions!: Table<PredictionRow, string>;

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
  }
}

export const db = new MathForgeDB();
