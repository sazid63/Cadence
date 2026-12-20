import { Component, type ErrorInfo, type ReactNode } from 'react';
import { formatReadableFirestoreError } from '../services/firebase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatReadableFirestoreError(error.message),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#f5f6f8] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#e2e6ec] rounded-xl p-8">
            <h1 className="text-xl font-semibold text-[#111827] mb-2">Something interrupted the board</h1>
            <p className="text-sm text-[#4b5563] leading-relaxed mb-6">
              {this.state.message || 'An unexpected error occurred while syncing your retrospective.'}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors whitespace-nowrap"
            >
              Reload board
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
