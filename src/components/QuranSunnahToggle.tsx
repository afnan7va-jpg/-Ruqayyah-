import React from 'react';
import { BookOpen, ScrollText } from 'lucide-react';
import { RuqyahSection } from '../data/ruqyahData';

interface QuranSunnahToggleProps {
  section: RuqyahSection;
  onChange: (next: RuqyahSection) => void;
}

export const QuranSunnahToggle: React.FC<QuranSunnahToggleProps> = ({
  section,
  onChange,
}) => {
  const isSunnah = section === 'sunnah';

  return (
    <div
      role="group"
      aria-label="التبديل بين الرقية من القرآن والرقية من السنة"
      className="w-full flex items-center justify-between gap-4 px-1"
    >
      {/* Active section label displayed right beside the toggle */}
      <span className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] transition-opacity duration-200">
        {isSunnah ? 'السنة النبوية' : 'القرآن الكريم'}
      </span>

      {/* Glass pill toggle positioned on the left (RTL end) */}
      <button
        type="button"
        role="switch"
        aria-checked={isSunnah}
        aria-label={isSunnah ? 'التبديل إلى الرقية من القرآن الكريم' : 'التبديل إلى الرقية من السنة النبوية'}
        data-section={section}
        onClick={() => onChange(isSunnah ? 'quran' : 'sunnah')}
        className="section-glass-toggle select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-black/25 dark:focus-visible:ring-white/35"
      >
        <span className="section-glass-sheen" aria-hidden="true" />

        {/* Subtle inactive side cues */}
        <span
          aria-hidden="true"
          className={`absolute left-3.5 flex items-center transition-opacity duration-300 ${
            isSunnah ? 'opacity-0' : 'opacity-45 text-[#4A2B72] dark:text-[#ECDFF7]'
          }`}
        >
          <ScrollText className="w-4 h-4" strokeWidth={1.8} />
        </span>

        <span
          aria-hidden="true"
          className={`absolute right-3.5 flex items-center transition-opacity duration-300 ${
            isSunnah ? 'opacity-45 text-[#224A23] dark:text-[#CCE0AD]' : 'opacity-0'
          }`}
        >
          <BookOpen className="w-4 h-4" strokeWidth={1.8} />
        </span>

        {/* Smooth spring-animated circular glass knob */}
        <span className="section-glass-knob">
          {isSunnah ? (
            <ScrollText className="w-5 h-5" strokeWidth={2} />
          ) : (
            <BookOpen className="w-5 h-5" strokeWidth={2} />
          )}
        </span>
      </button>
    </div>
  );
};
