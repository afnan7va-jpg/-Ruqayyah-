import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';

const ITEM_HEIGHT = 44;
const VISIBLE_COUNT = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;
const SPACER_HEIGHT = ITEM_HEIGHT * 2;

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);
const PERIODS: Array<'AM' | 'PM'> = ['AM', 'PM'];

export type TimePickerAccent = 'morning' | 'evening';

const ACCENT_CLASSES: Record<
  TimePickerAccent,
  { text: string; buttonBg: string; softBg: string }
> = {
  morning: {
    text: 'text-[#B87400] dark:text-[#FFAF22]',
    buttonBg: 'bg-[#FFAF22] text-[#2F1C00]',
    softBg: 'bg-[#FFAF22]/16 dark:bg-[#FFAF22]/22',
  },
  evening: {
    text: 'text-[#7B4BB5] dark:text-[#C49EE8]',
    buttonBg: 'bg-[#8F5BC9] dark:bg-[#C49EE8] text-white dark:text-[#28123F]',
    softBg: 'bg-[#C49EE8]/20 dark:bg-[#C49EE8]/22',
  },
};

export function parseTime24(value: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const parts = (value || '07:00').split(':');
  const h24 = Math.max(0, Math.min(23, parseInt(parts[0] || '7', 10) || 0));
  const minute = Math.max(0, Math.min(59, parseInt(parts[1] || '0', 10) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

export function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function formatArabicTime12(value: string): string {
  const { hour12, minute, period } = parseTime24(value);
  const periodLabel = period === 'AM' ? 'ص' : 'م';
  return `${hour12}:${String(minute).padStart(2, '0')} ${periodLabel}`;
}

interface WheelColumnProps<T extends string | number> {
  items: T[];
  value: T;
  onChange: (value: T) => void;
  renderLabel: (item: T) => string;
  activeTextClass: string;
  ariaLabel: string;
  widthClass?: string;
}

function WheelColumn<T extends string | number>({
  items,
  value,
  onChange,
  renderLabel,
  activeTextClass,
  ariaLabel,
  widthClass = 'flex-1',
}: WheelColumnProps<T>) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef(false);

  const selectedIndex = useMemo(
    () => Math.max(0, items.indexOf(value)),
    [items, value],
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      isProgrammaticRef.current = true;
      el.scrollTo({ top: targetTop, behavior: 'auto' });
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 80);
    }
  }, [selectedIndex]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const handleScroll = useCallback(() => {
    if (isProgrammaticRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;

    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      const idx = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));
      const next = items[idx];
      if (next !== value) {
        onChange(next);
      }
    }, 70);
  }, [items, value, onChange]);

  const handleSelectItem = (idx: number) => {
    const el = scrollerRef.current;
    const next = items[idx];
    if (el) {
      isProgrammaticRef.current = true;
      el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 280);
    }
    if (next !== value) {
      onChange(next);
    }
  };

  return (
    <div className={`relative ${widthClass}`} style={{ height: WHEEL_HEIGHT }}>
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        role="listbox"
        aria-label={ariaLabel}
        className="h-full overflow-y-auto snap-y snap-mandatory no-scrollbar wheel-fade-mask overscroll-contain touch-pan-y"
      >
        <div style={{ height: SPACER_HEIGHT }} aria-hidden="true" />
        {items.map((item, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={String(item)}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => handleSelectItem(idx)}
              className={`w-full flex items-center justify-center snap-center select-none cursor-pointer transition-all duration-150 tabular-nums ${
                isSelected
                  ? `${activeTextClass} text-[22px] font-bold opacity-100 scale-[1.04]`
                  : 'text-[var(--text-secondary)] text-[17px] font-medium opacity-45 scale-95'
              }`}
              style={{ height: ITEM_HEIGHT }}
            >
              {renderLabel(item)}
            </button>
          );
        })}
        <div style={{ height: SPACER_HEIGHT }} aria-hidden="true" />
      </div>
    </div>
  );
}

interface ScrollTimePickerProps {
  value: string;
  onChange: (nextValue: string) => void;
  accentVariant?: TimePickerAccent;
}

export const ScrollTimePicker: React.FC<ScrollTimePickerProps> = ({
  value,
  onChange,
  accentVariant = 'evening',
}) => {
  const accent = ACCENT_CLASSES[accentVariant];
  const { hour12, minute, period } = parseTime24(value);

  return (
    <div
      dir="ltr"
      className="relative flex items-center justify-center gap-1 px-3 rounded-[28px] bg-[var(--bg-secondary)] select-none overflow-hidden"
      style={{ height: WHEEL_HEIGHT }}
    >
      {/* Centered iOS selection highlight band */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-3 rounded-full ${accent.softBg} border border-[var(--border-subtle)]`}
        style={{ top: SPACER_HEIGHT, height: ITEM_HEIGHT }}
      />

      <WheelColumn
        items={HOURS_12}
        value={hour12}
        onChange={(h) => onChange(toTime24(h, minute, period))}
        renderLabel={(h) => String(h)}
        activeTextClass={accent.text}
        ariaLabel="الساعة"
        widthClass="w-20"
      />

      <span
        aria-hidden="true"
        className={`relative z-10 text-xl font-bold pb-0.5 select-none ${accent.text}`}
      >
        :
      </span>

      <WheelColumn
        items={MINUTES_60}
        value={minute}
        onChange={(m) => onChange(toTime24(hour12, m, period))}
        renderLabel={(m) => String(m).padStart(2, '0')}
        activeTextClass={accent.text}
        ariaLabel="الدقيقة"
        widthClass="w-20"
      />

      <WheelColumn
        items={PERIODS}
        value={period}
        onChange={(p) => onChange(toTime24(hour12, minute, p))}
        renderLabel={(p) => (p === 'AM' ? 'ص' : 'م')}
        activeTextClass={accent.text}
        ariaLabel="صباحاً أو مساءً"
        widthClass="w-16"
      />
    </div>
  );
};

interface TimePickerSheetProps {
  open: boolean;
  title: string;
  value: string;
  accentVariant?: TimePickerAccent;
  onClose: () => void;
  onSave: (nextValue: string) => void;
}

export const TimePickerSheet: React.FC<TimePickerSheetProps> = ({
  open,
  title,
  value,
  accentVariant = 'evening',
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState(value);
  const accent = ACCENT_CLASSES[accentVariant];

  useEffect(() => {
    if (open) {
      setDraft(value);
    }
  }, [open, value]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[36px] sm:rounded-[36px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 pb-safe space-y-5 shadow-[0_-12px_40px_rgba(0,0,0,0.2)] animate-calm-in"
      >
        <div
          aria-hidden="true"
          className="w-11 h-1.5 rounded-full bg-[#E3E7F0] dark:bg-white/20 mx-auto -mt-1 sm:hidden"
        />

        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className={`font-display text-xl font-bold ${accent.text}`}>{title}</h3>
            <p className="text-xs mt-0.5 tabular-nums text-[var(--text-secondary)]">
              <span dir="ltr">{formatArabicTime12(draft)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ScrollTimePicker value={draft} onChange={setDraft} accentVariant={accentVariant} />

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className={`flex-1 h-[50px] rounded-full text-sm font-bold active:scale-[0.98] transition-transform cursor-pointer ${accent.buttonBg}`}
          >
            حفظ الوقت
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[50px] px-6 rounded-full bg-[var(--bg-secondary)] text-[var(--text-primary)] text-sm font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
