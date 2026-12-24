import { useMemo } from 'react';
import { derivative } from '@/engine/calculus/differentiate.ts';
import type { CompiledFn } from '@/engine/expressions/evaluate.ts';
import { compile, restrictToDomain } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import { parseText } from '@/engine/expressions/text.ts';

export interface AnalysedFunction {
  readonly expr: Expr;
  readonly derivativeExpr: Expr;
  readonly f: CompiledFn;
  readonly df: CompiledFn;
  readonly latex: string;
  /** f as the content writes it. Simplifying x/x to 1 would hide that it is undefined at 0. */
  readonly written: string;
  readonly derivativeLatex: string;
}

/** Parse a content function once and derive f' symbolically (no numerical differentiation). */
export function analyse(src: string): AnalysedFunction {
  const expr = parseText(src);
  const derivativeExpr = derivative(expr);
  const f = compile(expr);
  return {
    expr,
    derivativeExpr,
    f,
    df: restrictToDomain(compile(derivativeExpr), f),
    latex: toLatex(simplify(expr), { decimalSeparator: ',' }),
    written: toLatex(expr, { decimalSeparator: ',' }),
    derivativeLatex: toLatex(derivativeExpr, { decimalSeparator: ',' }),
  };
}

export function useFunction(src: string): AnalysedFunction {
  return useMemo(() => analyse(src), [src]);
}
