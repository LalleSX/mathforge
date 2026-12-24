import { expect, it } from 'vitest';
import { formulaById } from '@/content/index.ts';
import { calculators } from './calculators.ts';

it('no formula has the address of a calculator', () => {
  for (const { id } of calculators) expect(formulaById.has(id), id).toBe(false);
});
