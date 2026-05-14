import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * App-wide error boundary. If a component throws during render, we show a
 * friendly fallback instead of a white screen.
 *
 * Optional Sentry reporting: if `VITE_SENTRY_DSN` is set at build time, errors
 * are forwarded to `window.Sentry?.captureException` (loaded lazily in main.tsx).
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Always log to the browser console for local debugging.
    console.error('[ErrorBoundary]', error, info.componentStack);

    // Forward to Sentry if it has been initialized in main.tsx.
    const sentry = (window as any).Sentry;
    if (sentry?.captureException) {
      sentry.captureException(error, { extra: { componentStack: info.componentStack } });
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground text-sm">
            An unexpected error occurred. The team has been notified.
          </p>
          {this.state.error?.message && (
            <pre className="text-xs text-left bg-muted rounded p-3 overflow-auto max-h-48">
              {this.state.error.message}
            </pre>
          )}
          <Button onClick={this.handleReload}>Reload page</Button>
        </div>
      </div>
    );
  }
}
