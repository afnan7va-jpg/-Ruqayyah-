import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface DayNightToggleProps {
  mode: 'morning' | 'evening';
  onToggle: () => void;
}

export const DayNightToggle: React.FC<DayNightToggleProps> = ({ mode, onToggle }) => {
  const isEvening = mode === 'evening';

  return (
    <button
      type="button"
      onClick={onToggle}
      data-mode={mode}
      aria-label={isEvening ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
      title={isEvening ? 'الوضع الفاتح' : 'الوضع الداكن'}
      className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4D6FF4]/40 ${
        isEvening
          ? 'bg-white/12 border-white/18 text-[#FDE68A] backdrop-blur-xl hover:bg-white/18'
          : 'bg-white border-[var(--border-subtle)] text-[#3B5CE0] shadow-[0_4px_14px_rgba(30,48,110,0.06)] hover:bg-[#F7F9FE]'
      }`}
    >
      {isEvening ? (
        <Sun className="w-[20px] h-[20px]" strokeWidth={2} />
      ) : (
        <Moon className="w-[20px] h-[20px]" strokeWidth={1.9} />
      )}
    </button>
  );
};
