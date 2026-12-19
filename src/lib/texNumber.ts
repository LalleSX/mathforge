/** A number for use inside LaTeX with a Danish decimal comma, e.g. 1{,}25 or -0{,}5. */
export function texNumber(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '\\text{udefineret}';
  const v = Number(x.toPrecision(digits));
  const s = Number.isFinite(v) ? String(v) : x.toExponential(digits - 1);
  return s.replace('.', '{,}').replace(/e([+-]\d+)/, '\\cdot 10^{$1}');
}

/** Use ≈ when rounding the displayed result beyond floating-point noise. */
export function texRelation(value: number, digits = 4): string {
  const difference = Math.abs(Number(value.toPrecision(digits)) - value);
  return difference > 4 * Number.EPSILON * Math.abs(value) ? '\\approx' : '=';
}

/** Print the numeric line without redundant zero terms or unit coefficients.
 * A rounded slope or intercept makes the displayed equation approximate. */
export function texLine(slope: number, intercept: number, digits = 4): string {
  if (!Number.isFinite(slope) || !Number.isFinite(intercept)) return '\\text{udefineret}';
  const rounded = (x: number) => Number(x.toPrecision(digits));
  const relation = texRelation(slope, digits) === '=' ? texRelation(intercept, digits) : '\\approx';
  const value = (x: number) => texNumber(x, digits);
  if (slope === 0) return `y ${relation} ${value(intercept)}`;
  const coefficient = Math.abs(rounded(slope)) === 1 ? (slope < 0 ? '-' : '') : `${value(slope)}\\,`;
  const constant = intercept === 0 ? '' : ` ${intercept < 0 ? '-' : '+'} ${value(Math.abs(intercept))}`;
  return `y ${relation} ${coefficient}x${constant}`;
}
