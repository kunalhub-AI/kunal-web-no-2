import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[AURELIA UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070914] text-[#FAF6F0] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-3xl border border-[#C9A96E]/35 bg-[#101224] p-8 text-center space-y-4 shadow-2xl">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#E2C792]">
              AURELIA Recovery Mode
            </p>
            <h1 className="font-serif-editorial text-3xl font-medium">
              Unable to Render This View
            </h1>
            <p className="text-xs text-white/65 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-gold rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-widest"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
