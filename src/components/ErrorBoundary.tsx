import type { ReactNode } from 'react';
import { Component } from 'react';
import { Button } from './Button.tsx';

/**
 * Catches a page or widget that cannot be shown, most often because its file
 * could not be fetched (offline, or a new version was deployed meanwhile).
 * React remembers a failed lazy import, so only a reload can fetch it again.
 */
export class ErrorBoundary extends Component<{ what: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="p-5 sm:p-8">
        <p className="font-medium">{this.props.what} kunne ikke vises.</p>
        <p className="mt-1 max-w-[60ch] text-sm text-ink-muted">Tjek forbindelsen, og genindlæs siden. Dine gemte fremskridt bliver ikke påvirket.</p>
        <Button icon="refresh" className="mt-4" onClick={() => location.reload()}>Genindlæs siden</Button>
      </div>
    );
  }
}
