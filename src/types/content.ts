/**
 * Content model. Curriculum content (courses, chapters, lessons, formulas,
 * exercise generators) is plain data that conforms to these types; the app
 * renders it without knowing any particular lesson.
 */
import type { Difficulty, ExerciseGenerator, RichText } from '@/engine/generation/types.ts';

export type { Difficulty, ExerciseGenerator, RichText };

export type Locale = 'da';

export interface Skill {
  readonly id: string;
  readonly title: string;
  readonly description: RichText;
  /** Chapter the skill belongs to. */
  readonly chapter: string;
  /** Skills that should be secure before this one. */
  readonly prerequisites?: readonly string[];
}

export interface LearningObjective {
  readonly id: string;
  readonly text: RichText;
  readonly skills: readonly string[];
}

/** Verified place in the official course description, for provenance. */
export interface CourseReference {
  readonly course: string;
  readonly note: string;
}

export interface Course {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly description: RichText;
  readonly locale: Locale;
  readonly chapters: readonly Chapter[];
}

export type ChapterStatus = 'available' | 'planned';

/**
 * Role in the course: `core` topics are in the official course description,
 * `foundation` topics are prerequisites the course builds on, `extension`
 * topics go beyond it.
 */
export type ChapterRole = 'core' | 'foundation' | 'extension';

export interface Chapter {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly summary: RichText;
  readonly role: ChapterRole;
  readonly status: ChapterStatus;
  readonly lessons: readonly string[];
  readonly prerequisites: readonly string[];
}

// ---------- Lessons ----------

export interface Lesson {
  readonly id: string;
  readonly chapter: string;
  readonly title: string;
  readonly summary: RichText;
  readonly estimatedMinutes: number;
  readonly objectives: readonly LearningObjective[];
  /** Lessons that should come first. */
  readonly prerequisites: readonly string[];
  readonly sections: readonly LessonSection[];
}

export interface LessonSection {
  readonly id: string;
  readonly title: string;
  readonly blocks: readonly Block[];
}

export interface DerivationLine {
  readonly latex: string;
  /** Justification of the step, shown beside it. */
  readonly note?: RichText;
}

export type Block =
  | { readonly type: 'text'; readonly body: RichText }
  | { readonly type: 'math'; readonly latex: string }
  | { readonly type: 'definition'; readonly title: string; readonly body: RichText; readonly latex?: string }
  | {
      readonly type: 'theorem';
      readonly title: string;
      readonly body: RichText;
      readonly latex?: string;
      readonly proof?: readonly DerivationLine[];
      readonly proofIntro?: RichText;
    }
  | { readonly type: 'derivation'; readonly title: string; readonly intro?: RichText; readonly lines: readonly DerivationLine[] }
  | {
      readonly type: 'example';
      readonly title: string;
      readonly problem: RichText;
      readonly steps: readonly { readonly text: RichText; readonly latex?: string }[];
    }
  | { readonly type: 'mistake'; readonly title: string; readonly wrong: string; readonly right: string; readonly explanation: RichText }
  | { readonly type: 'note'; readonly tone: 'info' | 'tip' | 'warning'; readonly title?: string; readonly body: RichText }
  | { readonly type: 'predict'; readonly id: string; readonly question: RichText; readonly options: readonly PredictOption[]; readonly explanation: RichText }
  | WidgetBlock
  | { readonly type: 'exercise'; readonly generator: string; readonly difficulty: Difficulty; readonly seed: number; readonly title?: string }
  | { readonly type: 'connections'; readonly items: readonly Connection[] };

export interface PredictOption {
  readonly text: RichText;
  /** Spoken Danish for options containing inline mathematics. */
  readonly spoken?: string;
  readonly correct: boolean;
  /** Feedback specific to choosing this option. */
  readonly feedback?: RichText;
}

export type Connection =
  | { readonly kind: 'lesson'; readonly id: string; readonly text: RichText }
  | { readonly kind: 'chapter'; readonly id: string; readonly text: RichText }
  | { readonly kind: 'formula'; readonly id: string; readonly text: RichText };

/**
 * Interactive visualisations. Functions are given in the engine's plain-text
 * syntax (e.g. "x^3/4 - x"), so content never contains code.
 */
export type WidgetBlock = { readonly type: 'widget'; readonly caption?: RichText } & WidgetSpec;

export type WidgetSpec =
  | { readonly widget: 'tangent'; readonly fn: string; readonly x0: number; readonly view?: ViewSpec; readonly showDerivative?: boolean }
  | { readonly widget: 'difference-quotient'; readonly fn: string; readonly x0: number; readonly h: number; readonly view?: ViewSpec }
  | { readonly widget: 'derivative-graph'; readonly fn: string; readonly x0: number; readonly view?: ViewSpec };

export interface ViewSpec {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
}

// ---------- Formulas ----------

export interface FormulaVariable {
  readonly symbol: string; // LaTeX
  readonly meaning: RichText;
}

export interface Formula {
  readonly id: string;
  readonly title: string;
  readonly group: string;
  readonly latex: string;
  readonly description?: RichText;
  readonly variables?: readonly FormulaVariable[];
  readonly conditions?: readonly RichText[];
  readonly derivation?: readonly DerivationLine[];
  readonly example?: { readonly text: RichText; readonly latex: string };
  readonly related?: readonly string[];
  readonly lessons?: readonly string[];
  readonly skills?: readonly string[];
  /** Extra search words (synonyms, English names). */
  readonly keywords?: readonly string[];
}
