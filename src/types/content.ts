/**
 * Content model. Curriculum content (courses, chapters, lessons, formulas,
 * exercise generators) is plain data that conforms to these types; the app
 * renders it without knowing any particular lesson.
 */
import type { Difficulty, ExerciseGenerator, RichText } from '@/engine/generation/types.ts';
import type { RiemannRule } from '@/engine/numerics/quadrature.ts';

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
  /**
   * Material the learner has met before the course. It can be opened at any
   * time, but the main path leads around it: other lessons may link to it,
   * never require it.
   */
  readonly review?: true;
  readonly lessons: readonly string[];
  readonly prerequisites: readonly string[];
}

// ---------- Lessons ----------

/**
 * What the app needs to know about every lesson at startup: navigation, search
 * and progress. The blocks are in a `LessonBody`, loaded when a lesson opens.
 */
export interface Lesson {
  readonly id: string;
  readonly chapter: string;
  readonly title: string;
  readonly summary: RichText;
  readonly estimatedMinutes: number;
  readonly objectives: readonly LearningObjective[];
  /** Lessons that should come first. */
  readonly prerequisites: readonly string[];
  /** Review lessons worth a look first. Unlike the prerequisites, they hold nothing back. */
  readonly refresh?: readonly string[];
  readonly sections: readonly LessonSection[];
}

export interface LessonSection {
  readonly id: string;
  readonly title: string;
}

/** The blocks of each section, by section id. */
export type LessonBody = Readonly<Record<string, readonly Block[]>>;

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
  | { readonly widget: 'derivative-graph'; readonly fn: string; readonly x0: number; readonly view?: ViewSpec }
  /** z and w in the complex plane, or z with its n-th roots. */
  | { readonly widget: 'complex-plane'; readonly mode: 'sum' | 'product' | 'polar'; readonly z: ComplexSpec; readonly w?: ComplexSpec }
  | { readonly widget: 'complex-roots'; readonly w: ComplexSpec; readonly n: number }
  /** f with its Taylor polynomial of order n (0 to `maxOrder`). */
  | { readonly widget: 'taylor'; readonly fn: string; readonly x0: number; readonly n: number; readonly maxOrder?: number; readonly view?: ViewSpec }
  /** The slope field of y' = fn(x, y) with the solution through a movable point. */
  | { readonly widget: 'slope-field'; readonly fn: string; readonly x0: number; readonly y0: number; readonly h?: number; readonly view: ViewSpec }
  | { readonly widget: 'newton'; readonly fn: string; readonly x0: number; readonly view: ViewSpec }
  /** y'' + by' + cy = 0 with its characteristic roots and solution curve. */
  | { readonly widget: 'oscillator'; readonly b: number; readonly c: number; readonly y0: number; readonly v0: number }
  /** The integral of f from a to b beside a sum of n strips. */
  | { readonly widget: 'riemann'; readonly fn: string; readonly a: number; readonly b: number; readonly n: number; readonly rule?: RiemannRule; readonly view?: ViewSpec }
  /** The region between f and `lower` (the x-axis by default) from a to b: its integral beside its area. */
  | { readonly widget: 'area'; readonly fn: string; readonly lower?: string; readonly a: number; readonly b: number; readonly view?: ViewSpec }
  /** The point at angle `theta` (radians) on the unit circle beside the graphs of sine and cosine. */
  | { readonly widget: 'unit-circle'; readonly theta: number }
  /** f on both sides of x0, where it need not be defined, with a table of values. */
  | { readonly widget: 'limit'; readonly fn: string; readonly x0: number; readonly view?: ViewSpec }
  /** y = a·f(b(x − c)) + d beside y = f(x), with a slider for each parameter in `sliders` (all four by default). */
  | { readonly widget: 'transform'; readonly fn: string; readonly a?: number; readonly b?: number; readonly c?: number; readonly d?: number; readonly sliders?: readonly TransformParameter[]; readonly view?: ViewSpec }
  /** f on `domain`, where it is one-to-one, and its inverse as the reflection in y = x. */
  | { readonly widget: 'inverse'; readonly fn: string; readonly x0: number; readonly domain?: readonly [number, number]; readonly view?: ViewSpec };

export type { RiemannRule };
export type TransformParameter = 'a' | 'b' | 'c' | 'd';

/** Real and imaginary part. */
export type ComplexSpec = readonly [number, number];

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
