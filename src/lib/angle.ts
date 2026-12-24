import { fn, mul, num, PI } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import { texNumber, texRelation } from './texNumber.ts';

const radians = (degrees: number) => simplify(mul(num(degrees, 180), PI));

/** An angle in both units: "= 60° = π/3" for whole degrees. Any other angle comes from a number of radians: "= 0,7 ≈ 40,11°". */
export function texBothUnits(degrees: number): string {
  if (Number.isInteger(degrees)) return `= ${degrees}^\\circ = ${toLatex(radians(degrees))}`;
  const theta = (degrees * Math.PI) / 180;
  return `${texRelation(theta, 3)} ${texNumber(theta, 3)} \\approx ${texNumber(degrees)}^\\circ`;
}

/** The exact cosine or sine of a multiple of 30° or 45°, such as √3/2, and null for other angles. */
export function texExact(name: 'cos' | 'sin', degrees: number): string | null {
  if (degrees % 30 !== 0 && degrees % 45 !== 0) return null;
  return toLatex(simplify(fn(name, radians(degrees))));
}
