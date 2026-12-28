import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  QURAN_OPENING,
  QURAN_RUQYAH,
  RuqyahSection,
  SUNNAH_RUQYAH,
} from '../data/ruqyahData';
import { getRuqyahShortLabel } from '../lib/ruqyahLabel';
import { SectionProgressState } from '../types/app';
import { SwipeRuqyahCard } from './SwipeRuqyahCard';

const READER_FONT_OPTIONS = [
  { id: 'small', label: 'صغير', value: 22, glyphClass: 'text-[14px] font-medium' },
  { id: 'medium', label: 'وسط', value: 28, glyphClass: 'text-[18px] font-semibold' },
  { id: 'large', label: 'كبير', value: 34, glyphClass: 'text-[22px] font-bold' },
] as const;

interface ReaderViewProps {
  section: RuqyahSection;
  progress: SectionProgressState;
  fontSize: number;
  isDark: boolean;
  favorites: string[];
  onBack: () => void;
  onChangeFontSize: (next: number) => void;
  onToggleRead: (itemId: string) => void;
  onNextMarkRead: () => void;
  onSkip: () => void;
  onPrev: () => void;
  onJumpToIndex: (index: number) => void;
  onToggleFavorite: (itemId: string, section: RuqyahSection) => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  section,
  progress,
  fontSize,
  isDark,
  favorites,
  onBack,
  onChangeFontSize,
  onToggleRead,
  onNextMarkRead,
  onSkip,
  onPrev,
  onJumpToIndex,
  onToggleFavorite,
}) => {
  const [showIndexSheet, setShowIndexSheet] = useState(false);
  const currentRowRef = useRef<HTMLButtonElement | null>(null);

  const normalizedFontSize = fontSize <= 24 ? 22 : fontSize >= 31 ? 34 : 28;
  const activeIdx = Math.max(
    0,
    READER_FONT_OPTIONS.findIndex((opt) => opt.value === normalizedFontSize),
  );
  const activeFontOption = READER_FONT_OPTIONS[activeIdx];
  const nextFontOption = READER_FONT_OPTIONS[(activeIdx + 1) % READER_FONT_OPTIONS.length];

  const items = section === 'quran' ? QURAN_RUQYAH : SUNNAH_RUQYAH;
  const safeIdx = Math.min(progress.currentIndex, Math.max(0, items.length - 1));
  const item = items[safeIdx];
  const total = items.length;
  const doneCount = progress.completedIds.length;
  const pct = total > 0 ? Math.min(100, Math.round((doneCount / total) * 100)) : 0;
  const isQuran = section === 'quran';

  useEffect(() => {
    if (!showIndexSheet) return;
    const t = window.setTimeout(() => {
      currentRowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 80);
    return () => window.clearTimeout(t);
  }, [showIndexSheet]);

  if (!item) return null;

  return (
    <div className="min-h-[100svh] sm:min-h-[100dvh] bg-[var(--bg-app)] flex flex-col justify-between pb-safe animate-calm-in">
      {/* Clean native iOS top bar: Back | Title | Single أ Font Size Cycle Button */}
      <header className="sticky top-0 z-30 ios-glass-bar border-t-0 border-b border-[var(--border-subtle)] pt-safe">
        <div className="max-w-3xl mx-auto px-4 h-[54px] grid grid-cols-3 items-center">
          {/* Start (Right in RTL): Back */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-1 -mr-1 flex items-center gap-0.5 text-[15px] font-medium text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" strokeWidth={2} />
              <span>رجوع</span>
            </button>
          </div>

          {/* Center: Title */}
          <span className="text-[15px] font-semibold text-[var(--text-primary)] text-center truncate">
            {isQuran ? 'الرقية من القرآن' : 'الرقية من السنة'}
          </span>

          {/* End (Left in RTL corner): Single أ icon button — tap to cycle صغير -> وسط -> كبير */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => onChangeFontSize(nextFontOption.value)}
              aria-label={`حجم الخط: ${activeFontOption.label} (اضغط للتغيير إلى ${nextFontOption.label})`}
              title={activeFontOption.label}
              className="w-10 h-10 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center font-serif-ar text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] active:scale-90 transition-all cursor-pointer"
            >
              <span className={`${activeFontOption.glyphClass} transition-all duration-150`}>أ</span>
            </button>
          </div>
        </div>

        {/* Hairline completion gradient progress bar */}
        <div className="w-full h-[3px] bg-[#EFF2F8] dark:bg-white/[0.08]">
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{
              width: `${pct}%`,
              background: isQuran
                ? 'linear-gradient(270deg, #A0C7DF 0%, #BEDEDA 34%, #CCE0AD 68%, #81BC00 100%)'
                : 'linear-gradient(270deg, #FEBED5 0%, #ECDFF7 34%, #C49EE8 70%, #8F9ECE 100%)',
            }}
          />
        </div>
      </header>

      {/* Main Card Arena */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-5 flex flex-col justify-center gap-4">
        {isQuran && safeIdx === 0 && (
          <p className="text-center font-serif-ar text-base text-[var(--text-secondary)] px-2">
            {QURAN_OPENING}
          </p>
        )}

        <SwipeRuqyahCard
          item={item}
          index={safeIdx}
          total={total}
          fontSize={fontSize}
          isDark={isDark}
          isFavorite={favorites.includes(item.id)}
          isRead={progress.completedIds.includes(item.id)}
          onToggleRead={() => onToggleRead(item.id)}
          onNext={onNextMarkRead}
          onSkip={onSkip}
          onPrev={onPrev}
          onToggleFavorite={() => onToggleFavorite(item.id, section)}
        />
      </main>

      {/* Refined iOS bottom navigation arrows + tappable position counter opening jump sheet */}
      <footer className="max-w-2xl w-full mx-auto px-4 pb-6 pt-1 flex items-center justify-center">
        <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[0_6px_24px_rgba(30,48,110,0.05)] dark:shadow-none">
          <button
            type="button"
            onClick={onPrev}
            disabled={safeIdx === 0}
            aria-label="السابق"
            className="w-11 h-11 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] active:scale-95 transition-transform disabled:opacity-30 cursor-pointer disabled:cursor-default"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={() => setShowIndexSheet(true)}
            aria-label={`موضعك الحالي ${safeIdx + 1} من ${total} — اضغط لعرض قائمة المواضع`}
            className="min-w-[84px] h-11 px-3.5 rounded-full hover:bg-[var(--bg-secondary)] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] tabular-nums active:scale-95 transition-all cursor-pointer"
          >
            <Bookmark
              className={`w-3.5 h-3.5 shrink-0 ${
                isQuran
                  ? 'text-[#227CA4] dark:text-[#7EC6E8]'
                  : 'text-[#7B4BB5] dark:text-[#C49EE8]'
              }`}
              strokeWidth={2}
            />
            <span>
              {safeIdx + 1} / {total}
            </span>
          </button>

          <button
            type="button"
            onClick={onSkip}
            aria-label="التالي"
            className="w-11 h-11 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>
      </footer>

      {/* Frosted iOS bottom sheet listing all Ruqyah positions with read checks & current stop marker */}
      {showIndexSheet && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-5 overscroll-none"
          onClick={() => setShowIndexSheet(false)}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="مواضع الرقية"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[78svh] rounded-t-[32px] sm:rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] flex flex-col overflow-hidden pb-sheet-safe shadow-[0_-12px_40px_rgba(0,0,0,0.18)]"
          >
            <div className="px-5 pt-4 pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  مواضع الرقية
                </h2>
                <p className="text-xs mt-0.5 text-[var(--text-secondary)] truncate">
                  توقفت عند: {getRuqyahShortLabel(item)} ({safeIdx + 1} / {total})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIndexSheet(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-3 py-2.5 space-y-1 overscroll-contain">
              {items.map((entry, idx) => {
                const isCurrent = idx === safeIdx;
                const isDone = progress.completedIds.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    ref={isCurrent ? currentRowRef : null}
                    type="button"
                    onClick={() => {
                      onJumpToIndex(idx);
                      setShowIndexSheet(false);
                    }}
                    className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-right transition-colors cursor-pointer ${
                      isCurrent
                        ? isQuran
                          ? 'bg-[#54ADD4]/12 dark:bg-[#54ADD4]/18 border border-[#54ADD4]/30'
                          : 'bg-[#C49EE8]/14 dark:bg-[#C49EE8]/20 border border-[#C49EE8]/32'
                        : 'hover:bg-[var(--bg-secondary)] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full text-xs font-bold tabular-nums flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? isQuran
                              ? 'bg-[#227CA4] text-white'
                              : 'bg-[#7B4BB5] text-white'
                            : isDone
                              ? 'bg-[#81BC00]/16 text-[#547C00] dark:text-[#9FD629]'
                              : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {isDone && !isCurrent ? (
                          <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          isCurrent
                            ? 'font-bold text-[var(--text-primary)]'
                            : 'font-medium text-[var(--text-primary)]'
                        }`}
                      >
                        {getRuqyahShortLabel(entry)}
                      </span>
                    </div>

                    {isCurrent && (
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 inline-flex items-center gap-1 ${
                          isQuran
                            ? 'bg-white/90 dark:bg-white/10 text-[#227CA4] dark:text-[#7EC6E8]'
                            : 'bg-white/90 dark:bg-white/10 text-[#7B4BB5] dark:text-[#D1B3F0]'
                        }`}
                      >
                        <Bookmark className="w-3 h-3 fill-current" />
                        <span>توقفت هنا</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
