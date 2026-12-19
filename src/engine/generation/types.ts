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

export interface ExerciseInstance {
  readonly key: ExerciseKey;
  readonly prompt: RichText;
  /** The mathematical object of the task, displayed prominently (e.g. f(x) = …). */
  readonly given?: string;
  /** LaTeX label in front of the answer field, e.g. f'(x) =. */
  readonly answerLabel: string;
  /** Accessible name of the answer field in Danish. */
  readonly answerName: string;
  readonly answer: AnswerSpec & { readonly kind: 'expression' | 'number' };
  /** Answer shown after the attempt, in LaTeX. */
  readonly answerLatex: string;
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
  /** Skills practised by this specific instance (derived from the solution). */
  readonly skills: readonly string[];
  /** Explanations for the mistake ids in `answer.mistakes`. */
  readonly mistakeExplanations: Readonly<Record<string, RichText>>;
}

export interface ExerciseGenerator {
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
  generate(seed: number, difficulty: Difficulty): ExerciseInstance;
}
