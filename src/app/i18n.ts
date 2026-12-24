import type { ConversionErrorCode } from '@/engine/expressions/mathjson.ts';

/**
 * Interface strings. Danish is the default and only locale for now; a new
 * locale is another object of type `UiStrings`, selected in `ui` below.
 * Curriculum content is localised separately (see docs/content-authoring.md).
 */
const da = {
  appName: 'MathForge',
  courseLabel: 'MAM',
  nav: {
    dashboard: 'Oversigt',
    learn: 'Lær',
    practice: 'Øv',
    exam: 'Prøveeksamen',
    explore: 'Udforsk',
    formulas: 'Formler',
    progress: 'Fremskridt',
    collapse: 'Skjul sidepanel',
    expand: 'Vis sidepanel',
    main: 'Hovednavigation',
  },
  theme: { dark: 'Mørkt tema', light: 'Lyst tema', system: 'Følg systemet', toggle: 'Skift tema' },
  palette: {
    open: 'Søg og kommandoer',
    placeholder: 'Søg efter lektioner, formler, opgaver og kommandoer',
    empty: 'Ingen resultater',
    groups: { pages: 'Sider', lessons: 'Lektioner', sections: 'Afsnit', formulas: 'Formler', practice: 'Opgaver', actions: 'Kommandoer' },
  },
  shortcuts: {
    title: 'Tastaturgenveje',
    palette: 'Søg og kommandoer',
    sidebar: 'Vis eller skjul sidepanelet',
    help: 'Vis tastaturgenveje',
    theme: 'Skift tema',
    check: 'Tjek svaret (i svarfeltet)',
    hint: 'Næste hint',
    next: 'Ny opgave',
    solution: 'Vis løsning',
    goto: 'Gå til side: o oversigt, l lær, ø øv, e prøveeksamen, u udforsk, f formler, p fremskridt',
    close: 'Luk',
  },
  status: {
    correct: 'Korrekt',
    correctUnverified: 'Korrekt (numerisk kontrolleret)',
    approximate: 'Korrekt afrundet, men ikke eksakt',
    exactDecimal: 'Rigtig værdi, men skriv den uden decimaltal',
    notExact: 'Ikke skrevet eksakt',
    incomplete: 'På rette vej, men ikke færdig',
    incorrect: 'Ikke korrekt',
    undetermined: 'Kunne ikke afgøres',
    revealed: 'Løsning vist',
  },
  common: {
    close: 'Luk',
    reset: 'Nulstil',
    loading: 'Indlæser …',
    minutes: (n: number) => `${n} min`,
    planned: 'Planlagt',
    available: 'Tilgængelig',
  },
};

export type UiStrings = typeof da;
export const ui: UiStrings = da;

const INEQUALITY = 'Et ulighedstegn kan ikke bruges her.';
/** Signs that the parser recognises but that cannot stand in an expression. */
const UNSUPPORTED: Readonly<Record<string, string>> = {
  Colon: 'Brug en brøkstreg eller / i stedet for kolon.',
  Degrees: 'Gradtegnet kan ikke læses. Skriv vinklen i radianer, eller udelad tegnet, når svaret skal være i grader.',
  Factorial: 'Udråbstegnet kan kun stå efter et helt tal fra 0 til 20, som i 3!.',
  Less: INEQUALITY,
  LessEqual: INEQUALITY,
  Greater: INEQUALITY,
  GreaterEqual: INEQUALITY,
};

/** Why typed mathematics could not be read, where the reason is the same in every field. */
export function readingError(error: ConversionErrorCode, detail: string): string {
  switch (error) {
    case 'unsupported-function':
      return UNSUPPORTED[detail] ?? `Funktionen „${detail}“ understøttes ikke.`;
    case 'mixed-number':
      return `„${detail}“ kan læses både som en sum og som et produkt. Skriv tallet som én brøk, eller sæt et gangetegn.`;
    case 'plus-minus':
      return '± står for to tal. Skriv dem hver for sig.';
    case 'inverse-notation':
      return `„${detail}⁻¹“ kan læses både som arc${detail} og som 1/${detail}. Skriv arc${detail}, eller brug en brøk.`;
    case 'function-argument':
      return `Det er uklart, hvad „${detail}“ skal bruges på. Sæt parenteser, for eksempel ${detail}(2x) eller ${detail}(2)·x.`;
    default:
      return 'Udtrykket kunne ikke læses. Tjek parenteser, brøker og operatorer.';
  }
}

/** Danish number formatting with decimal comma. `fixed` keeps zeros at the end, so that 0,99999 with three digits becomes 1,00. */
export function formatNumber(x: number, digits = 4, fixed = false): string {
  if (!Number.isFinite(x)) return '–';
  const magnitude = Math.abs(x);
  const scientific = magnitude >= 1e9 || (magnitude > 0 && magnitude < 1e-6);
  const text = (x || 0).toLocaleString('da-DK', { minimumSignificantDigits: fixed ? digits : 1, maximumSignificantDigits: digits, notation: scientific ? 'scientific' : 'standard' });
  // 6,2·10⁻⁷ rather than the calculator's 6,2E-7.
  return scientific ? text.replace(/E([-−]?)(\d+)$/, (_, sign: string, n: string) => `·10${sign ? '⁻' : ''}${[...n].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`) : text;
}

/** Fixed decimals with decimal comma. */
export function formatFixed(x: number, decimals: number): string {
  if (!Number.isFinite(x)) return '–';
  return x.toLocaleString('da-DK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatDuration(ms: number): string {
  if (ms > 0 && ms < 30_000) return 'under 1 min';
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h} t ${min % 60} min`;
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' });
}

export function formatRelativeDay(ms: number, now = Date.now()): string {
  const day = (t: number): number => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
  const d = day(ms) - day(now);
  if (d <= 0) return 'i dag';
  if (d === 1) return 'i morgen';
  return `om ${d} dage`;
}
