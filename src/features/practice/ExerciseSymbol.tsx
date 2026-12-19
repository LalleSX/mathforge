import { Tex } from '@/components/Tex.tsx';

const symbols: Record<string, [string, string]> = {
  derivative: ["f'(x)", 'text-deriv'],
  'derivative-value': ["f'(x_0)", 'text-deriv'],
  'tangent-line': ['y=ax+b', 'text-tangent'],
  'difference-quotient': ['\\Delta y/\\Delta x', 'text-secant'],
};

export function ExerciseSymbol({ generator }: { generator: string }) {
  const [latex, tone] = symbols[generator] ?? ['f(x)', 'text-fn'];
  return <span aria-hidden="true" className={`block w-20 shrink-0 text-center whitespace-nowrap ${tone}`}><Tex latex={latex} /></span>;
}
