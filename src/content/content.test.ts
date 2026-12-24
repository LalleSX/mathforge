import { describe, expect, it } from 'vitest';
import { parseText } from '@/engine/expressions/text.ts';
import { freeSymbols } from '@/engine/expressions/expr.ts';
import type { Block } from '@/types/content.ts';
import { chapterById, course, exerciseTypeById, exerciseTypes, formulaById, formulaChapters, formulas, lessonById, lessons, practiceForSkill, skillById, skills } from './index.ts';
import { hasStrayAsterisk, latexIn, renders, richTextRenders } from './latexChecks.ts';
import { loadLessonBody } from './lessons/index.ts';
import { widgetProblems } from './widgetChecks.ts';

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
  it('the main path never depends on review material', () => {
    const review = (chapter: string | undefined): boolean => chapterById.get(chapter ?? '')?.review === true;
    for (const l of lessons) {
      if (review(l.chapter)) continue;
      for (const id of l.prerequisites) expect(review(lessonById.get(id)?.chapter), `${l.id} → ${id}`).toBe(false);
      for (const id of l.refresh ?? []) expect(review(lessonById.get(id)?.chapter), `${l.id} → ${id}`).toBe(true);
    }
  });
  it('gives every chapter, lesson, skill and exercise type an id of its own', () => {
    for (const all of [course.chapters, lessons, skills, exerciseTypes]) {
      const ids = all.map((x) => x.id);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    }
  });
  it('skills belong to existing chapters', () => {
    for (const s of skills) {
      expect(chapterById.has(s.chapter)).toBe(true);
      for (const p of s.prerequisites ?? []) expect(skillById.has(p)).toBe(true);
    }
  });
  it('every skill of an available chapter can be practised', () => {
    for (const s of skills) {
      if (chapterById.get(s.chapter)?.status !== 'available') continue;
      const target = practiceForSkill[s.id];
      expect(target, s.id).toBeDefined();
      expect(exerciseTypeById.get(target!.generator)?.difficulties, s.id).toContain(target!.difficulty);
    }
  });
});

describe.each(lessons.map((l) => [l.id, l] as const))('lesson %s', (_id, lesson) => {
  it('has a body for exactly the sections in the outline', async () => {
    const body = await loadLessonBody(lesson.id);
    expect(Object.keys(body)).toEqual(lesson.sections.map((s) => s.id));
    for (const [id, blocks] of Object.entries(body)) expect(blocks.length, id).toBeGreaterThan(0);
  });
  it('has consistent references', async () => {
    const body = await loadLessonBody(lesson.id);
    expect(chapterById.get(lesson.chapter)?.lessons).toContain(lesson.id);
    for (const p of lesson.prerequisites) expect(lessonById.has(p)).toBe(true);
    for (const o of lesson.objectives) for (const s of o.skills) expect(skillById.has(s), s).toBe(true);
    const sectionIds = lesson.sections.map((s) => s.id);
    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    const blocks = Object.values(body).flat();
    const predictIds = blocks.flatMap((b) => (b.type === 'predict' ? [b.id] : []));
    expect(new Set(predictIds).size).toBe(predictIds.length);
    for (const b of blocks) {
      if (b.type === 'exercise') {
        const g = exerciseTypeById.get(b.generator);
        expect(g, b.generator).toBeDefined();
        expect(g!.difficulties).toContain(b.difficulty);
      }
      if (b.type === 'widget') expect(widgetProblems(b), b.widget).toEqual([]);
      if (b.type === 'widget' && 'fn' in b) {
        const known = b.widget === 'slope-field' ? ['x', 'y'] : ['x'];
        for (const fn of [b.fn, 'lower' in b && b.lower ? b.lower : '0']) for (const v of freeSymbols(parseText(fn))) expect(known, fn).toContain(v);
      }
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
  it('renders all mathematics with KaTeX', async () => {
    const body = await loadLessonBody(lesson.id);
    for (const b of Object.values(body).flat()) {
      const { rich, latex } = blockTexts(b);
      latex.forEach(renders);
      richTextRenders(rich);
    }
    [lesson.summary, ...lesson.objectives.map((o) => o.text)].flatMap(latexIn).forEach(renders);
  });
});

describe('formulas', () => {
  it('are grouped under available chapters in course order', () => {
    const order = course.chapters.map((c) => c.id);
    const used = formulaChapters.map((c) => c.chapter);
    expect(used).toEqual(order.filter((id) => used.includes(id)));
    for (const id of used) expect(chapterById.get(id)?.status).toBe('available');
  });
  it('have unique ids, valid references and renderable LaTeX', () => {
    expect(new Set(formulas.map((f) => f.id)).size).toBe(formulas.length);
    for (const f of formulas) {
      renders(f.latex);
      for (const r of f.related ?? []) expect(formulaById.has(r), `${f.id} → ${r}`).toBe(true);
      for (const l of f.lessons ?? []) expect(lessonById.has(l)).toBe(true);
      for (const s of f.skills ?? []) expect(skillById.has(s)).toBe(true);
      f.derivation?.forEach((d) => renders(d.latex));
      if (f.example) renders(f.example.latex);
      f.variables?.forEach((v) => renders(v.symbol));
      expect([f.description ?? '', ...(f.conditions ?? [])].filter(hasStrayAsterisk)).toEqual([]);
      [f.description ?? '', f.example?.text ?? '', ...(f.derivation ?? []).map((d) => d.note ?? ''), ...(f.conditions ?? []), ...(f.variables ?? []).map((v) => v.meaning)].flatMap(latexIn).forEach(renders);
    }
  });
});
