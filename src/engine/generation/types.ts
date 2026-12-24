import type { AnswerSpec } from '../validation/answer.ts';

export type Difficulty = 1 | 2 | 3 | 4 | 5;
export const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3, 4, 5];

/** Rich text: prose with inline `$…$` and display `$$…$$` LaTeX, `**bold**`. */
export type RichText = string;

export interface SolutionStep {
  readonly title: RichText;
  readonly text?: RichText;
  /** Display math shown under the text. */
  readonly latex?: string;
  readonly children?: readonly SolutionStep[];
}

export interface ExerciseKey {
  readonly generator: string;
  readonly difficulty: Difficulty;
  readonly seed: number;
}

/** One of the options in a question with a fixed set of answers. */
export interface ChoiceOption {
  readonly text: RichText;
  /** Spoken Danish for an option containing mathematics. */
  readonly spoken?: string;
}

export interface ExerciseAnswer extends AnswerSpec {
  /**
   * `choice` is answered by picking one of `options`. Its `expected` is the
   * number of the right option, counted from 1, so a choice is validated and
   * its typical mistakes recognised in the same way as any other number.
   */
  readonly kind: 'expression' | 'number' | 'choice';
  readonly options?: readonly ChoiceOption[];
  /** LaTeX label in front of the answer field, e.g. f'(x) =. */
  readonly label: string;
  /** Accessible name of the answer field in Danish. */
  readonly name: string;
  /** The answer in LaTeX with its label, as shown after the attempt. */
  readonly latex: string;
}

/** The option a choice asks for. */
export const rightOption = (answer: ExerciseAnswer): ChoiceOption | undefined =>
  answer.expected.kind === 'num' ? answer.options?.[Number(answer.expected.value.n) - 1] : undefined;

export interface ExerciseInstance {
  readonly key: ExerciseKey;
  readonly prompt: RichText;
  /** The mathematical object of the task, displayed prominently (e.g. f(x) = …). */
  readonly given?: string;
  /** One field per answer: a function, a number, or every root of an equation. */
  readonly answers: readonly ExerciseAnswer[];
  /** The answers form a set, so the learner may write them in any order. */
  readonly unordered?: boolean;
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
  /** Skills practised by this specific instance (derived from the solution). */
  readonly skills: readonly string[];
  /** Explanations for the mistake ids in the answers' `mistakes`. */
  readonly mistakeExplanations: Readonly<Record<string, RichText>>;
}

/** What the app shows about a generator before it makes an exercise. */
export interface ExerciseType {
  readonly id: string;
  readonly title: string;
  readonly description: RichText;
  /** Chapter/topic id from the curriculum. */
  readonly topic: string;
  /** Skills any instance may practise. */
  readonly skills: readonly string[];
  readonly difficulties: readonly Difficulty[];
  /** Short description per difficulty level. */
  readonly levels: Readonly<Partial<Record<Difficulty, string>>>;
}

export interface ExerciseGenerator extends ExerciseType {
  generate(seed: number, difficulty: Difficulty): ExerciseInstance;
}
