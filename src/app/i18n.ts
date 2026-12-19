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
    goto: 'Gå til side: o oversigt, l lær, ø øv, u udforsk, f formler, p fremskridt',
    close: 'Luk',
  },
  status: {
    correct: 'Korrekt',
    correctUnverified: 'Korrekt (numerisk kontrolleret)',
    approximate: 'Korrekt afrundet, men ikke eksakt',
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

/** Danish number formatting with decimal comma. */
export function formatNumber(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '–';
  const magnitude = Math.abs(x);
  return (x || 0).toLocaleString('da-DK', {
    maximumSignificantDigits: digits,
    notation: magnitude >= 1e9 || (magnitude > 0 && magnitude < 1e-6) ? 'scientific' : 'standard',
  });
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
