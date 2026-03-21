import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const isDev = process.env.NODE_ENV === 'development';

      return (
        <div className="error-boundary-container">
          <div className="error-boundary-icon">
            <AlertCircle size={48} />
          </div>
          <h2 className="error-boundary-title">Something went wrong</h2>

          {isDev && this.state.error && (
            <>
              <p className="error-boundary-message">{this.state.error.message}</p>
              <pre className="error-boundary-stack">{this.state.error.stack}</pre>
            </>
          )}

          {!isDev && (
            <p className="error-boundary-fallback">Please refresh the page.</p>
          )}

          <button className="error-boundary-reload" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
