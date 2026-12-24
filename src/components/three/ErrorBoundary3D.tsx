import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Box, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundary3DProps {
  children: ReactNode;
  title?: string;
  posterUrl?: string;
  fallbackLabel?: string;
}

interface ErrorBoundary3DState {
  hasError: boolean;
}

/**
 * Isolates WebGL / GLTF loading errors so a failed 3D scene never crashes
 * the page or obscures product metadata and CTAs.
 */
export class ErrorBoundary3D extends Component<ErrorBoundary3DProps, ErrorBoundary3DState> {
  state: ErrorBoundary3DState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundary3DState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error intentionally contained to the 3D viewport boundary
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative flex h-full min-h-[280px] w-full flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-border bg-surface p-8 text-center">
          <div className="studio-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative flex flex-col items-center">
            {this.props.posterUrl ? (
              <img
                src={this.props.posterUrl}
                alt={this.props.title || 'Product preview'}
                className="mb-4 h-36 w-auto rounded-xl object-contain"
              />
            ) : (
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border-strong bg-surface-subtle text-muted-foreground shadow-card">
                <Box className="h-6 w-6" strokeWidth={1.35} />
              </div>
            )}
            <p className="text-sm font-medium text-foreground">
              {this.props.fallbackLabel || '3D preview unavailable'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              WebGL could not initialize right now. You can retry or continue browsing smoothly.
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={this.handleRetry}>
              <RotateCcw className="h-3.5 w-3.5" />
              Retry 3D View
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
