import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-porcelain text-graphite flex items-center justify-center p-8">
          <div className="max-w-lg w-full bg-surface border border-warmborder p-6 shadow-atelier">
            <p className="font-mono text-xs uppercase tracking-widest text-vermilion mb-2">
              System Fault
            </p>
            <h1 className="font-serif text-2xl mb-2">Unable to render view</h1>
            <p className="text-sm text-graphite/80 mb-4">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-graphite text-surface text-xs font-mono uppercase tracking-wider hover:bg-vermilion transition-colors"
            >
              Reload Lab
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
