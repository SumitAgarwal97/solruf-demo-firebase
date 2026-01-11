
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    public state: State = { hasError: false, error: null };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        // Log to error reporting service in production
        if (import.meta.env.DEV) {
            console.error('Error caught by boundary:', error, errorInfo);
        }
    }

    private handleReload = () => {
        window.location.reload();
    };

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] p-8">
                    <div className="max-w-md w-full bg-white p-12 rounded-[3rem] shadow-2xl text-center">
                        <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
                            <AlertTriangle size={40} className="text-red-500" />
                        </div>

                        <h1 className="text-3xl font-black text-[#4D4D4D] mb-4 uppercase tracking-tighter">
                            Something went wrong
                        </h1>

                        <p className="text-slate-500 mb-8">
                            We encountered an unexpected error. Please try refreshing the page.
                        </p>

                        <button
                            onClick={this.handleReload}
                            className="w-full bg-[#4D4D4D] text-[#F9D05F] py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-black transition-colors"
                        >
                            <RefreshCw size={20} />
                            Reload Page
                        </button>

                        {import.meta.env.DEV && this.state.error && (
                            <details className="mt-8 text-left">
                                <summary className="text-[10px] font-black text-slate-400 uppercase tracking-widest cursor-pointer">
                                    Error Details (Dev Only)
                                </summary>
                                <pre className="mt-4 p-4 bg-slate-100 rounded-xl text-xs text-red-600 overflow-auto max-h-48">
                                    {this.state.error.message}
                                    {'\n\n'}
                                    {this.state.error.stack}
                                </pre>
                            </details>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
