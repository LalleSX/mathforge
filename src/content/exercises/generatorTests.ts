/**
 * The rules every exercise generator must keep, shared by the test files of
 * the chapters. One file per chapter lets Vitest's two workers share the load,
 * and makes it cheap to test only the chapter being edited.
 */
import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { compile } from '@/engine/expressions/evaluate.ts';
import { createLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseAnswer, ExerciseGenerator, SolutionStep } from '@/engine/generation/types.ts';
import { DIFFICULTIES } from '@/engine/generation/types.ts';
import { parseOptions, validateAnswer, validateAnswers } from '@/engine/validation/answer.ts';
import { renders, richTextRenders } from '../latexChecks.ts';
import { generators, mistakeText } from './index.ts';

const SEEDS = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);
const parser = createLatexParser(new LatexSyntax());

/** The answer as a learner would copy it from the solution. A choice is made by clicking, not by writing. */
function checkWrittenAnswer(answer: ExerciseAnswer, about: string): void {
  if (answer.kind !== 'choice') {
    const parsed = parseAnswer(parser, answer.latex, answer.label, parseOptions(answer));
    expect(parsed.ok ? validateAnswer(answer, parsed.expr).status : parsed.error, about).toBe('correct');
    return;
  }
  const options = answer.options ?? [];
  expect(options.length, about).toBeGreaterThanOrEqual(2);
  expect(new Set(options.map((o) => o.text)).size, about).toBe(options.length);
  expect(options.map((_, i) => i + 1), about).toContain(compile(answer.expected)(0));
  for (const o of options) if (o.text.includes('$')) expect(o.spoken?.trim(), o.text).toBeTruthy();
}

function stepRenders(step: SolutionStep): void {
  richTextRenders([step.title, step.text ?? '']);
  if (step.latex) renders(step.latex);
  step.children?.forEach(stepRenders);
}

function testGenerator(generator: ExerciseGenerator): void {
  it('is deterministic in (seed, difficulty)', () => {
    for (const d of generator.difficulties) {
      const a = generator.generate(42, d);
      const b = generator.generate(42, d);
      expect(a.given).toBe(b.given);
      expect(a.answers.map((x) => x.latex)).toEqual(b.answers.map((x) => x.latex));
    }
  });

  it.each(DIFFICULTIES.filter((d) => generator.difficulties.includes(d)))('produces well-formed exercises at difficulty %i', (d) => {
    expect(generator.levels[d]).toBeTruthy();
    for (const seed of SEEDS) {
      const ex = generator.generate(seed, d);
      expect(ex.key).toEqual({ generator: generator.id, difficulty: d, seed });
      for (const answer of ex.answers) {
        // The expected answer validates as correct against itself (proved, not sampled).
        expect(validateAnswer(answer, answer.expected).status, `${ex.given} → ${answer.latex}`).toBe('correct');
        // The formula a learner can copy from the solution must also validate.
        expect(answer.name.trim()).toBeTruthy();
        checkWrittenAnswer(answer, `${ex.given} → ${answer.latex}`);
        // Every recorded mistake really is wrong, and is recognised as that mistake or an equal one.
        for (const m of answer.mistakes ?? []) {
          const result = validateAnswer(answer, m.expr);
          expect(result.status, `${ex.given}: ${m.id}`).toBe('incorrect');
          expect(result.mistakeId).toBeTruthy();
          expect(ex.mistakeExplanations[m.id], m.id).toBeTruthy();
          // The progress page explains mistakes without knowing the exercise.
          expect(mistakeText[m.id], m.id).toBeTruthy();
        }
        // Numbers are finite where the exercise is posed.
        if (answer.kind === 'number' && !answer.complex) expect(Number.isFinite(compile(answer.expected)(0)), answer.latex).toBe(true);
        expect(answer.latex).not.toMatch(/NaN|undefined/);
      }
      // An expression to reduce or calculate is not its own answer. That needs a `form`.
      const question = ex.given && !ex.given.includes('=') ? parser.parse(ex.given, parseOptions(ex.answers[0]!)) : null;
      if (question?.ok) expect(validateAnswer(ex.answers[0]!, question.expr).status, ex.given).not.toBe('correct');
      if (ex.unordered) {
        // A set has no repeated members, and accepts them in any order.
        const reversed = ex.answers.map((x) => x.expected).reverse();
        expect(validateAnswers(ex.answers, reversed, true).map((r) => r.status)).toEqual(ex.answers.map(() => 'correct'));
      }
      expect(ex.hints.length).toBeGreaterThanOrEqual(2);
      expect(ex.skills.length).toBeGreaterThan(0);
      for (const s of ex.skills) expect(generator.skills).toContain(s);
      expect(JSON.stringify([ex.prompt, ex.given, ex.hints, ex.solution, ex.answers.map((a) => a.options)])).not.toMatch(/NaN|undefined/);
    }
  });

  it('renders with KaTeX', () => {
    richTextRenders([generator.description]);
    for (const d of generator.difficulties)
      for (const seed of [1, 2, 3, 4, 5]) {
        const ex = generator.generate(seed, d);
        for (const answer of ex.answers) {
          renders(answer.latex);
          renders(answer.label);
          richTextRenders((answer.options ?? []).map((o) => o.text));
        }
        if (ex.given) renders(ex.given);
        ex.solution.forEach(stepRenders);
        richTextRenders([ex.prompt, ...ex.hints, ...Object.values(ex.mistakeExplanations)]);
      }
  });

  it('varies with the seed', () => {
    const givens = new Set(SEEDS.map((s) => {
      const ex = generator.generate(s, generator.difficulties[0]!);
      return ex.prompt + (ex.given ?? '');
    }));
    expect(givens.size).toBeGreaterThan(10);
  });
}

/** Test every generator of one chapter. Call it from `<chapter id>.test.ts`. */
export function testChapter(topic: string): void {
  describe.each(generators.filter((g) => g.topic === topic).map((g) => [g.id, g] as const))('generator %s', (_id, generator) => testGenerator(generator));
}
