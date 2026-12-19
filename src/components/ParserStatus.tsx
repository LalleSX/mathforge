import { Button } from './Button.tsx';

export function ParserStatus({ failed, retry }: { failed: boolean; retry: () => void }) {
  if (!failed) return <p role="status" className="text-sm text-ink-muted">Indlæser regnemotoren …</p>;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-warn">
      Regnemotoren kunne ikke indlæses.
      <Button icon="refresh" onClick={retry}>Prøv igen</Button>
    </div>
  );
}
