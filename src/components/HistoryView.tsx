import React from 'react';
import { BookOpen, ChevronRight, History, ScrollText } from 'lucide-react';
import { ReadingSessionLog } from '../types/app';

interface HistoryViewProps {
  history: ReadingSessionLog[];
  onBack: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ history, onBack }) => {
  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('ar-SA', {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-safe pb-nav-safe animate-calm-in">
      <header className="pt-3 pb-6 space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] -mr-2 px-2 inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">سجل الجلسات</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          تاريخ جلسات الرقية المكتملة ونسبة الإنجاز في كل جلسة.
        </p>
      </header>

      {history.length === 0 ? (
        <div className="rounded-[26px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FAECA2] text-[#594400] mx-auto flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-[var(--text-primary)]">لم تُسجّل جلسات مكتملة بعد</p>
          <p className="text-xs text-[var(--text-secondary)]">
            عند إتمام أي جلسة رقية من القرآن أو السنة ستُحفظ تلقائياً هنا.
          </p>
        </div>
      ) : (
        <div className="rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
          {history.map((entry) => {
            const isQuran = entry.section === 'quran';
            return (
              <div key={entry.id} className="p-4 flex items-center gap-3.5">
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: isQuran ? '#CCE0AD' : '#ECDFF7' }}
                >
                  {isQuran ? (
                    <BookOpen className="w-[18px] h-[18px] text-[#1D3B1A]" />
                  ) : (
                    <ScrollText className="w-[18px] h-[18px] text-[#352052]" />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-medium text-[var(--text-primary)]">
                    {isQuran ? 'الرقية من القرآن الكريم' : 'الرقية من السنة النبوية'}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                    {formatDate(entry.timestamp)} · {entry.readCount} من {entry.totalItems}
                  </div>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                  {entry.percent}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
