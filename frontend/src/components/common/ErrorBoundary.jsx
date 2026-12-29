import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-red-600 shadow-sm">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="font-heading font-extrabold text-xl text-slate-900">
            Something went wrong while rendering this page.
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
            An unexpected error occurred. Click below to refresh the page or return to the main dashboard.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={this.handleReload}
              className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Page</span>
            </button>
            <a
              href="/"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-heading font-bold text-xs px-5 py-2.5 rounded-xl transition-all"
            >
              Go to Home
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
