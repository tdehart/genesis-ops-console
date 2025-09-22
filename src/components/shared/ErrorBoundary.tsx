import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className='h-full flex items-center justify-center p-6'>
          <div className='text-center max-w-md'>
            <AlertCircle className='h-12 w-12 text-error-500 mx-auto mb-4' />
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2'>
              Something went wrong
            </h2>
            <p className='text-gray-600 dark:text-gray-400 mb-4'>
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <div className='space-y-2'>
              <button
                onClick={this.handleRetry}
                className='flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors mx-auto'
              >
                <RefreshCw className='h-4 w-4' />
                Try again
              </button>
              <button
                onClick={() => window.location.reload()}
                className='block px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 mx-auto'
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
