import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Bitveda ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FB] px-6 text-center text-[#0B1220]">
          <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="font-display text-xl font-extrabold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#526075]">
              Bitveda encountered an unexpected issue while syncing with Firebase. Please reload the
              page to continue.
            </p>
            <p className="mt-3 rounded-xl bg-slate-50 p-3 font-mono text-[11px] break-all text-slate-500">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#0B52F5] px-5 text-xs font-semibold text-white hover:bg-[#0842CC]"
            >
              Reload Bitveda
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
