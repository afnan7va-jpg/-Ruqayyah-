import React from 'react';
import { Bookmark, ChevronLeft } from 'lucide-react';
import {
  QURAN_RUQYAH,
  RuqyahSection,
  SUNNAH_RUQYAH,
  TOTAL_QURAN_COUNT,
  TOTAL_SUNNAH_COUNT,
} from '../data/ruqyahData';
import { getRuqyahShortLabel } from '../lib/ruqyahLabel';
import { formatGregorianShort, formatHijriDate } from '../lib/storage';
import { SectionProgressState } from '../types/app';
import { DayNightToggle } from './DayNightToggle';
import { QuranSunnahToggle } from './QuranSunnahToggle';

interface HomeViewProps {
  activeSection: RuqyahSection;
  dayNightMode: 'morning' | 'evening';
  quranProgress: SectionProgressState;
  sunnahProgress: SectionProgressState;
  onToggleDayNight: () => void;
  onSelectSection: (section: RuqyahSection) => void;
  onOpenSection: (section: RuqyahSection) => void;
}

const QURAN_ART = '/assets/aistudio/__________________________Ndzi_f2076740.png';
const SUNNAH_ART = '/assets/aistudio/_______________________________ab0e78de.png';

export const HomeView: React.FC<HomeViewProps> = ({
  activeSection,
  dayNightMode,
  quranProgress,
  sunnahProgress,
  onToggleDayNight,
  onSelectSection,
  onOpenSection,
}) => {
  const isQuranActive = activeSection === 'quran';
  const activeProgress = isQuranActive ? quranProgress : sunnahProgress;
  const activeTotal = isQuranActive ? TOTAL_QURAN_COUNT : TOTAL_SUNNAH_COUNT;
  const activeDone = activeProgress.completedIds.length;
  const activePercent =
    activeTotal > 0 ? Math.min(100, Math.round((activeDone / activeTotal) * 100)) : 0;
  const activeItems = isQuranActive ? QURAN_RUQYAH : SUNNAH_RUQYAH;
  const activeSafeIndex = Math.min(activeProgress.currentIndex, Math.max(0, activeTotal - 1));
  const lastStoppedItem = activeItems[activeSafeIndex];
  const hasStartedActive = activeDone > 0 || activeProgress.currentIndex > 0;

  const hijriToday = formatHijriDate();
  const gregorianShort = formatGregorianShort();

  return (
    <div className="max-w-xl mx-auto px-5 sm:px-6 pt-safe pb-nav-safe animate-calm-in">
      {/* Top Header: Display Title + Comforting Phrase + Hijri Date + 82×40 Glass Morning/Evening Switch */}
      <header className="flex items-start justify-between gap-4 pt-5 pb-8">
        <div className="min-w-0">
          <h1 className="font-display text-[32px] sm:text-[38px] font-bold tracking-tight leading-[1.2] text-[var(--text-primary)]">
            الرقية الشرعية
          </h1>
          <p className="mt-3.5 font-serif-ar text-[15px] text-[var(--text-secondary)] leading-relaxed">
            سكينةٌ للقلب، وشفاءٌ وحفظٌ بإذن الله
          </p>
          <p className="mt-2.5 text-xs text-[var(--text-secondary)] opacity-80 leading-snug">
            <span>{hijriToday}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{gregorianShort}</span>
          </p>
        </div>

        <div className="pt-1 shrink-0">
          <DayNightToggle mode={dayNightMode} onToggle={onToggleDayNight} />
        </div>
      </header>

      <div className="space-y-6">
        {/* Frosted glass Quran / Sunnah toggle */}
        <QuranSunnahToggle section={activeSection} onChange={onSelectSection} />

        {/* Centered Ultra-Rounded Hero Card: Title -> Gradient Bar -> Section Artwork -> Rounded-Full Button */}
        <section className="rounded-[36px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-7 flex flex-col items-center text-center gap-5 shadow-[0_10px_36px_rgba(30,48,110,0.045)] dark:shadow-none transition-all duration-300">
          {/* 1. Section Title & Gradient Progress Bar */}
          <div className="w-full space-y-3.5">
            <h2 className="font-display text-[26px] sm:text-[30px] font-bold leading-snug text-[var(--text-primary)]">
              {isQuranActive ? 'الرقية من القرآن الكريم' : 'الرقية من السنة النبوية'}
            </h2>

            <div className="w-full max-w-xs mx-auto h-2.5 rounded-full bg-[#EFF2F8] dark:bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${activePercent}%`,
                  background: isQuranActive
                    ? 'linear-gradient(270deg, #A0C7DF 0%, #BEDEDA 34%, #CCE0AD 68%, #81BC00 100%)'
                    : 'linear-gradient(270deg, #FEBED5 0%, #ECDFF7 34%, #C49EE8 70%, #8F9ECE 100%)',
                }}
              />
            </div>

            {hasStartedActive && !activeProgress.isCompleted && lastStoppedItem && (
              <button
                type="button"
                onClick={() => onOpenSection(activeSection)}
                className={`max-w-full mx-auto px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold transition-transform active:scale-95 cursor-pointer border ${
                  isQuranActive
                    ? 'bg-[#54ADD4]/10 dark:bg-[#54ADD4]/18 border-[#54ADD4]/22 text-[#227CA4] dark:text-[#7EC6E8]'
                    : 'bg-[#C49EE8]/12 dark:bg-[#C49EE8]/18 border-[#C49EE8]/25 text-[#7B4BB5] dark:text-[#D1B3F0]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 fill-current shrink-0" strokeWidth={2} />
                <span className="truncate">
                  توقفت عند: {getRuqyahShortLabel(lastStoppedItem)}
                </span>
                <span className="opacity-50 shrink-0" aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">
                  {activeSafeIndex + 1} / {activeTotal}
                </span>
              </button>
            )}
          </div>

          {/* 2. Full-width Section Artwork with real hand-painted watercolor effect hugging the outer edges */}
          <div className="w-[calc(100%+3rem)] -mx-6 sm:w-[calc(100%+3.5rem)] sm:-mx-7 aspect-square max-h-[380px] sm:max-h-[460px] relative flex items-center justify-center">
            <img
              src={isQuranActive ? QURAN_ART : SUNNAH_ART}
              alt={
                isQuranActive
                  ? 'مصحف مفتوح في ضوء ذهبي للرقية من القرآن الكريم'
                  : 'قبة المسجد النبوي بين السحب للرقية من السنة النبوية'
              }
              className={`w-full h-full object-cover watercolor-artwork transition-opacity duration-300 ${
                isQuranActive ? 'object-[50%_78%]' : 'object-[50%_18%]'
              }`}
            />
          </div>

          {/* 3. Fully Pill-Shaped Start / Continue Button */}
          <button
            type="button"
            onClick={() => onOpenSection(activeSection)}
            className="w-full h-[54px] px-8 rounded-full bg-black text-white dark:bg-white dark:text-black text-[15px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.12)] dark:shadow-none"
          >
            <span>
              {hasStartedActive && !activeProgress.isCompleted ? 'متابعة القراءة' : 'ابدأ القراءة'}
            </span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </section>
      </div>
    </div>
  );
};
