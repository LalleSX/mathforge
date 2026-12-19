import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { parseText } from '@/engine/expressions/text.ts';
import type { Block } from '@/types/content.ts';
import { chapterById, course, formulaById, formulas, generatorById, lessonById, lessons, skillById, skills } from './index.ts';

/** Every LaTeX fragment in rich text ($…$ and $$…$$) or a latex field. */
function latexIn(text: string): string[] {
  return [...text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)].map((m) => (m[1] ?? m[2])!);
}

function renders(latex: string): void {
  expect(() => katex.renderToString(latex, { throwOnError: true, displayMode: true }), latex).not.toThrow();
}

function blockTexts(b: Block): { rich: string[]; latex: string[] } {
  const rich: string[] = [];
  const latex: string[] = [];
  switch (b.type) {
    case 'text':
      rich.push(b.body);
      break;
    case 'math':
      latex.push(b.latex);
      break;
    case 'definition':
      rich.push(b.body);
      if (b.latex) latex.push(b.latex);
      break;
    case 'theorem':
      rich.push(b.body, b.proofIntro ?? '');
      if (b.latex) latex.push(b.latex);
      b.proof?.forEach((l) => (latex.push(l.latex), rich.push(l.note ?? '')));
      break;
    case 'derivation':
      rich.push(b.title, b.intro ?? '');
      b.lines.forEach((l) => (latex.push(l.latex), rich.push(l.note ?? '')));
      break;
    case 'example':
      rich.push(b.title, b.problem);
      b.steps.forEach((s) => (rich.push(s.text), s.latex && latex.push(s.latex)));
      break;
    case 'mistake':
      latex.push(b.wrong, b.right);
      rich.push(b.explanation);
      break;
    case 'note':
      rich.push(b.body);
      break;
    case 'predict':
      rich.push(b.question, b.explanation, ...b.options.flatMap((o) => [o.text, o.feedback ?? '']));
      break;
    case 'widget':
      rich.push(b.caption ?? '');
      break;
    case 'connections':
      rich.push(...b.items.map((i) => i.text));
      break;
  }
  return { rich, latex };
}

describe('course structure', () => {
  it('chapters reference existing lessons and chapters', () => {
    for (const c of course.chapters) {
      for (const id of c.lessons) expect(lessonById.has(id), `${c.id} → ${id}`).toBe(true);
      for (const id of c.prerequisites) expect(chapterById.has(id), `${c.id} prerequisite ${id}`).toBe(true);
      expect(c.status === 'available').toBe(c.lessons.length > 0);
    }
  });
  it('skills belong to existing chapters', () => {
    for (const s of skills) {
      expect(chapterById.has(s.chapter)).toBe(true);
      for (const p of s.prerequisites ?? []) expect(skillById.has(p)).toBe(true);
    }
  });
});

describe.each(lessons.map((l) => [l.id, l] as const))('lesson %s', (_id, lesson) => {
  it('has consistent references', () => {
    expect(chapterById.get(lesson.chapter)?.lessons).toContain(lesson.id);
    for (const p of lesson.prerequisites) expect(lessonById.has(p)).toBe(true);
    for (const o of lesson.objectives) for (const s of o.skills) expect(skillById.has(s), s).toBe(true);
    const sectionIds = lesson.sections.map((s) => s.id);
    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    for (const b of lesson.sections.flatMap((s) => s.blocks)) {
      if (b.type === 'exercise') {
        const g = generatorById.get(b.generator);
        expect(g, b.generator).toBeDefined();
        expect(g!.difficulties).toContain(b.difficulty);
      }
      if (b.type === 'widget') expect(() => parseText(b.fn)).not.toThrow();
      if (b.type === 'predict') {
        expect(b.options.filter((o) => o.correct)).toHaveLength(1);
        for (const option of b.options) {
          if (option.text.includes('$')) expect(option.spoken?.trim(), option.text).toBeTruthy();
        }
      }
      if (b.type === 'connections')
        for (const i of b.items) {
          const exists = i.kind === 'lesson' ? lessonById.has(i.id) : i.kind === 'chapter' ? chapterById.has(i.id) : formulaById.has(i.id);
          expect(exists, `${i.kind}:${i.id}`).toBe(true);
        }
    }
  });
  it('renders all mathematics with KaTeX', () => {
    for (const b of lesson.sections.flatMap((s) => s.blocks)) {
      const { rich, latex } = blockTexts(b);
      latex.forEach(renders);
      rich.flatMap(latexIn).forEach(renders);
    }
    [lesson.summary, ...lesson.objectives.map((o) => o.text)].flatMap(latexIn).forEach(renders);
  });
});

describe('formulas', () => {
  it('have unique ids, valid references and renderable LaTeX', () => {
    expect(new Set(formulas.map((f) => f.id)).size).toBe(formulas.length);
    for (const f of formulas) {
      renders(f.latex);
      for (const r of f.related ?? []) expect(formulaById.has(r), `${f.id} → ${r}`).toBe(true);
      for (const l of f.lessons ?? []) expect(lessonById.has(l)).toBe(true);
      for (const s of f.skills ?? []) expect(skillById.has(s)).toBe(true);
      f.derivation?.forEach((d) => renders(d.latex));
      if (f.example) renders(f.example.latex);
      [f.description ?? '', ...(f.conditions ?? []), ...(f.variables ?? []).map((v) => v.meaning)].flatMap(latexIn).forEach(renders);
    }
  });
});

describe('generated exercise text', () => {
  it('renders with KaTeX', () => {
    for (const g of generatorById.values())
      for (const d of g.difficulties)
        for (const seed of [1, 2, 3, 4, 5]) {
          const ex = g.generate(seed, d);
          renders(ex.answerLatex);
          if (ex.given) renders(ex.given);
          renders(ex.answerLabel);
          const walk = (s: { title: string; text?: string; latex?: string; children?: readonly unknown[] }): void => {
            [s.title, s.text ?? ''].flatMap(latexIn).forEach(renders);
            if (s.latex) renders(s.latex);
            (s.children as typeof s[] | undefined)?.forEach(walk);
          };
          ex.solution.forEach(walk);
          [ex.prompt, ...ex.hints, ...Object.values(ex.mistakeExplanations)].flatMap(latexIn).forEach(renders);
        }
    // Generates and renders ~70 exercises; allow for a busy machine.
  }, 30_000);
});
