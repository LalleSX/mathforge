/** The calculators, which live beside the formulas at `#/formulas/<id>`. */
export const calculators = [
  {
    id: 'calculator',
    title: 'Differentiér et udtryk',
    symbol: "f'(x)",
    description: 'Skriv en funktion af x. Se den afledte funktion og de regler, der bruges undervejs.',
    keywords: 'beregn afledt funktion regnemaskine lommeregner differentialregning',
  },
  {
    id: 'integral',
    title: 'Integrér et udtryk',
    symbol: '\\textstyle\\int',
    description: 'Skriv en funktion af x. Se en stamfunktion og hvert trin på vejen. Med to grænser får du også det bestemte integral.',
    keywords: 'beregn stamfunktion ubestemt bestemt integral areal regnemaskine lommeregner integralregning',
  },
] as const;

export const calculatorHref = (id: (typeof calculators)[number]['id']): string => `#/formulas/${id}`;
