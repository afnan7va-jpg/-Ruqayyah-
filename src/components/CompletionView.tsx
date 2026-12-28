import React from 'react';
import { Check, Home, RotateCcw, Sparkles } from 'lucide-react';
import { CompletionSummary } from '../types/app';

interface CompletionViewProps {
  summary: CompletionSummary;
  onReturnHome: () => void;
  onRestartSession: () => void;
}

const COMPLETION_ART = '/flower-icon.png';

export const CompletionView: React.FC<CompletionViewProps> = ({
  summary,
  onReturnHome,
  onRestartSession,
}) => {
  const isQuran = summary.section === 'quran';
  const sectionLabel = isQuran
    ? 'الرقية الشرعية من القرآن الكريم'
    : 'الرقية الشرعية من السنة النبوية';
  const remainingCount = Math.max(0, summary.totalItems - summary.readCount);
  const pct =
    summary.totalItems > 0
      ? Math.min(100, Math.round((summary.readCount / summary.totalItems) * 100))
      : 100;

  return (
    <div className="relative min-h-[100svh] sm:min-h-[100dvh] bg-[var(--bg-app)] flex flex-col items-center justify-center px-5 sm:px-6 py-8 pt-safe pb-safe overflow-hidden animate-calm-in">
      {/* Luminous iOS 2027 atmospheric pastel washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[420px] rounded-full blur-3xl opacity-55 dark:opacity-22"
        style={{
          background: isQuran
            ? 'radial-gradient(circle, #C4E4F5 0%, #D9F2EC 42%, transparent 74%)'
            : 'radial-gradient(circle, #ECDFF7 0%, #DCE8FA 44%, transparent 74%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 w-[340px] h-[340px] rounded-full blur-3xl opacity-45 dark:opacity-18"
        style={{
          background: isQuran
            ? 'radial-gradient(circle, #CCE0AD 0%, transparent 72%)'
            : 'radial-gradient(circle, #FEBED5 0%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 -left-24 w-[280px] h-[280px] rounded-full blur-3xl opacity-40 dark:opacity-18"
        style={{
          background: 'radial-gradient(circle, #A0C7DF 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 max-w-[420px] w-full flex flex-col items-center text-center gap-6">
        {/* Floating app flower logo framed inside a soft radiant translucent halo */}
        <div className="relative flex items-center justify-center w-40 h-40 sm:w-44 sm:h-44 mt-1">
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full blur-2xl opacity-75 dark:opacity-35"
            style={{
              background: isQuran
                ? 'radial-gradient(circle, rgba(160,199,223,0.6) 0%, rgba(255,255,255,0.2) 65%, transparent 100%)'
                : 'radial-gradient(circle, rgba(196,158,232,0.55) 0%, rgba(160,199,223,0.3) 65%, transparent 100%)',
            }}
          />
          <img
            src={COMPLETION_ART}
            alt="شعار تطبيق الرقية الشرعية"
            className="relative z-10 w-36 h-36 sm:w-40 sm:h-40 object-contain drop-shadow-[0_12px_28px_rgba(77,111,244,0.18)]"
          />
        </div>

        {/* Refined frosted pill badge + balanced editorial headline */}
        <div className="space-y-3.5 px-1">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/90 dark:bg-white/10 border border-[var(--border-subtle)] text-[12px] font-semibold text-[#3B5CE0] dark:text-[#9CB3FF] backdrop-blur-xl">
            <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
            <span>{sectionLabel}</span>
          </span>

          <h1 className="font-display text-[30px] sm:text-[34px] font-bold text-[var(--text-primary)] leading-[1.3] tracking-tight">
            <span className="block">تقبّل الله منك</span>
            <span className="block">وشفى الله كل مريض</span>
          </h1>

          <p className="font-serif-ar text-[15px] leading-[1.8] text-[var(--text-secondary)] max-w-xs mx-auto">
            أتممت جلسة الرقية بسكينة، نسأل الله لك العافية والطمأنينة والحفظ التام.
          </p>
        </div>

        {/* Luminous iOS 2027 white bento stats card */}
        <div className="w-full rounded-[32px] bg-white/92 dark:bg-[#151519]/90 border border-[var(--border-subtle)] backdrop-blur-2xl p-5 sm:p-6 space-y-5 shadow-[0_12px_40px_rgba(32,52,112,0.06)] dark:shadow-none">
          {/* Progress header + pastel gradient bar */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--text-secondary)]">نسبة الإتمام</span>
              <span className="tabular-nums text-[#3B5CE0] dark:text-[#9CB3FF] font-bold">
                {pct}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#F1F4FA] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${Math.max(4, pct)}%`,
                  background: isQuran
                    ? 'linear-gradient(270deg, #54ADD4 0%, #7BBCE0 35%, #9FD6C4 70%, #81BC00 100%)'
                    : 'linear-gradient(270deg, #4D6FF4 0%, #8F9ECE 38%, #C49EE8 74%, #E89EC5 100%)',
                }}
              />
            </div>
          </div>

          {/* Balanced 2-column stats separated by a delicate hairline */}
          <div className="grid grid-cols-2 items-center divide-x divide-x-reverse divide-[var(--border-subtle)] pt-1">
            <div className="px-3 flex flex-col items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#81BC00]/16 text-[#547C00] dark:text-[#9FD629] flex items-center justify-center">
                  <Check className="w-3 h-3" strokeWidth={2.8} />
                </span>
                <span className="text-[30px] leading-none font-bold tabular-nums text-[var(--text-primary)]">
                  {summary.readCount}
                </span>
              </div>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                موضعاً مقروءاً
              </span>
            </div>

            <div className="px-3 flex flex-col items-center gap-1.5">
              <span className="text-[30px] leading-none font-bold tabular-nums text-[#5264A0] dark:text-[#A4B3E0]">
                {summary.skippedCount > 0 ? summary.skippedCount : remainingCount}
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {summary.skippedCount > 0 ? 'موضعاً متخطّى' : 'متبقياً'}
              </span>
            </div>
          </div>
        </div>

        {/* Full-pill iOS 2027 action buttons */}
        <div className="w-full space-y-3 pt-1">
          <button
            type="button"
            onClick={onReturnHome}
            className="w-full h-[54px] rounded-full bg-gradient-to-l from-[#3D63DF] via-[#5384EC] to-[#6DA6F0] dark:from-white dark:via-white dark:to-white text-white dark:text-[#111520] text-[15px] font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer shadow-[0_10px_26px_rgba(77,111,244,0.28)] dark:shadow-none"
          >
            <Home className="w-[18px] h-[18px]" strokeWidth={2.1} />
            <span>العودة للرئيسية</span>
          </button>

          <button
            type="button"
            onClick={onRestartSession}
            className="w-full h-[52px] rounded-full bg-white/95 dark:bg-white/10 border border-[var(--border-subtle)] text-[var(--text-primary)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap backdrop-blur-xl active:scale-[0.98] transition-transform cursor-pointer hover:bg-[#F7F9FE] dark:hover:bg-white/15"
          >
            <RotateCcw className="w-[17px] h-[17px]" strokeWidth={2} />
            <span>بدء جلسة جديدة</span>
          </button>
        </div>
      </div>
    </div>
  );
};
