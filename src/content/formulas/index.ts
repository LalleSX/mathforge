import type { Formula } from '@/types/content.ts';
import { algebraFormulas } from './algebra.ts';
import { complexNumberFormulas } from './complex-numbers.ts';
import { differentialCalculusFormulas } from './differential-calculus.ts';
import { firstOrderOdeFormulas, secondOrderOdeFormulas } from './differential-equations.ts';
import { functionFormulas } from './functions.ts';
import { expLogFormulas } from './exp-log.ts';
import { limitFormulas } from './limits.ts';
import { integralCalculusFormulas } from './integral-calculus.ts';
import { modellingFormulas } from './modelling.ts';
import { numericalFormulas } from './numerical-methods.ts';
import { polynomialFormulas } from './polynomials.ts';
import { taylorFormulas } from './taylor.ts';
import { trigonometryFormulas } from './trigonometry.ts';

/** Formulas by chapter, in course order. */
export const formulaChapters: readonly { readonly chapter: string; readonly formulas: readonly Formula[] }[] = [
  { chapter: 'algebra', formulas: algebraFormulas },
  { chapter: 'functions', formulas: functionFormulas },
  { chapter: 'exp-log', formulas: expLogFormulas },
  { chapter: 'trigonometry', formulas: trigonometryFormulas },
  { chapter: 'limits', formulas: limitFormulas },
  { chapter: 'differential-calculus', formulas: differentialCalculusFormulas },
  { chapter: 'integral-calculus', formulas: integralCalculusFormulas },
  { chapter: 'complex-numbers', formulas: complexNumberFormulas },
  { chapter: 'polynomials', formulas: polynomialFormulas },
  { chapter: 'taylor', formulas: taylorFormulas },
  { chapter: 'ode-first-order', formulas: firstOrderOdeFormulas },
  { chapter: 'ode-second-order', formulas: secondOrderOdeFormulas },
  { chapter: 'numerical-methods', formulas: numericalFormulas },
  { chapter: 'modelling', formulas: modellingFormulas },
];
