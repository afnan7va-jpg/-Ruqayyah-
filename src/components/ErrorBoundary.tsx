import React from 'react';
import { RefreshCw } from 'lucide-react';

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
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع أثناء عرض التطبيق.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-[100dvh] flex items-center justify-center p-6 bg-[var(--bg-app)] text-[var(--text-primary)]"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold">تعذّر عرض هذه الشاشة</h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              تم حفظ تقدمك محلياً على جهازك. يمكنك إعادة تحميل التطبيق للمتابعة بهدوء.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-2 inline-flex items-center justify-center gap-2 h-11 px-6 rounded-2xl bg-black text-white dark:bg-white dark:text-black text-sm font-medium whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
