/** Hand-drawn 20×20 stroke icons; only the ones the app uses. */
const paths = {
  dashboard: 'M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z',
  learn: 'M2 4c3-1.3 5.5-1.1 8 .6v12c-2.5-1.7-5-2-8-.6zM18 4c-3-1.3-5.5-1.1-8 .6v12c2.5-1.7 5-2 8-.6z',
  practice: 'M3 17l3.8-.9L17 5.9a1.4 1.4 0 0 0 0-2l-.9-.9a1.4 1.4 0 0 0-2 0L3.9 13.2zM12 5l3 3M10.5 17H17',
  exam: 'M5 2.5h10V17.5H5zM8 6.5h4M8 9.5h4M7.8 13.3l1.5 1.4 2.9-3',
  explore: 'M2 16c3-1 4-9 7-9s3 6 6 6 3-3 3-3M2 2v16h16',
  formulas: 'M5 4h10M8 4c0 4-1 8-3 12M12 4v9c0 2 1 3 3 3',
  progress: 'M3 16v-4M7.7 16V4M12.3 16V8M17 16V2',
  search: 'M8.5 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12.5 12.5L17 17',
  sun: 'M10 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6L16 16M4 16l1.4-1.4M14.6 5.4L16 4',
  moon: 'M16.5 12.5A7 7 0 0 1 7.5 3.5a7 7 0 1 0 9 9z',
  system: 'M3 4h14v9H3zM7 17h6M10 13v4',
  sidebar: 'M3 3h14v14H3zM8 3v14',
  check: 'M4 10.5l4 4 8-9',
  cross: 'M5 5l10 10M15 5L5 15',
  empty: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
  info: 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM10 9v5M10 6v.5',
  warn: 'M10 3l8 14H2zM10 8v4M10 14.5v.5',
  bulb: 'M7 14h6M8 17h4M10 2a5 5 0 0 0-3 9c.7.6 1 1.3 1 2h4c0-.7.3-1.4 1-2a5 5 0 0 0-3-9z',
  download: 'M10 3v10M6 9l4 4 4-4M4 16h12',
  upload: 'M10 13V3M6 7l4-4 4 4M4 16h12',
  refresh: 'M16 10a6 6 0 1 1-2-4.5M16 3v4h-4',
  bookmark: 'M5 3h10v14l-5-4-5 4z',
  print: 'M5 8V3h10v5M5 14H3V8h14v6h-2M6 12h8v5H6z',
  chevron: 'M7 5l5 5-5 5',
  arrow: 'M3 10h14m-6-6 6 6-6 6',
  move: 'M2 10h16M6 6l-4 4 4 4m8-8 4 4-4 4',
  calendar: 'M5 4h10q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM6.5 2v4M13.5 2v4M3 8.5h14M6.5 12h.2M10 12h.2M13.5 12h.2',
  clock: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM10 5.4V10l3 1.8',
  list: 'M3 5h.3M3 10h.3M3 15h.3M7 5h10M7 10h10M7 15h10',
  link: 'M8 6l2.4-2.4a4.25 4.25 0 0 1 6 6L14 12M6 8l-2.4 2.4a4.25 4.25 0 0 0 6 6L12 14M7 13l6-6',
  plus: 'M10 4v12M4 10h12',
  trash: 'M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11',
  eye: 'M1.5 10s3-6 8.5-6 8.5 6 8.5 6-3 6-8.5 6-8.5-6-8.5-6zM10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  eyeOff: 'M3 3l14 14M8 5.2A8 8 0 0 1 10 5c5.5 0 8.5 5 8.5 5a14 14 0 0 1-2.4 2.9M5.5 6.6C3.2 8 1.5 10 1.5 10s3 6 8.5 6a8 8 0 0 0 3.2-.7',
  target: 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM10 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM10 10.5v-1',
  keyboard: 'M4 4.5h12q2 0 2 2v7q0 2-2 2H4q-2 0-2-2v-7q0-2 2-2zM5 8h.3M8.25 8h.3M11.5 8h.3M14.75 8h.3M6.5 12h7',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={paths[name]} />
    </svg>
  );
}
