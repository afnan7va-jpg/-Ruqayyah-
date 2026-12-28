import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const ITEM_HEIGHT = 40;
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
  const hasMountedRef = useRef(false);
  const lastReportedRef = useRef<T>(value);

  const selectedIndex = useMemo(
    () => Math.max(0, items.indexOf(value)),
    [items, value],
  );

  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    if (hasMountedRef.current && value === lastReportedRef.current) {
      return;
    }
    const targetTop = selectedIndex * ITEM_HEIGHT;
    hasMountedRef.current = true;
    lastReportedRef.current = value;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      isProgrammaticRef.current = true;
      el.scrollTop = targetTop;
      const timer = window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [selectedIndex, value]);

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
        lastReportedRef.current = next;
        onChange(next);
      }
    }, 60);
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
      lastReportedRef.current = next;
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
        className="h-full overflow-y-auto overscroll-y-contain snap-y snap-mandatory no-scrollbar wheel-fade-mask touch-pan-y"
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
        widthClass="flex-1 min-w-0"
      />

      <span
        aria-hidden="true"
        className={`relative z-10 text-xl font-bold pb-0.5 select-none shrink-0 ${accent.text}`}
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
        widthClass="flex-1 min-w-0"
      />

      <WheelColumn
        items={PERIODS}
        value={period}
        onChange={(p) => onChange(toTime24(hour12, minute, p))}
        renderLabel={(p) => (p === 'AM' ? 'ص' : 'م')}
        activeTextClass={accent.text}
        ariaLabel="صباحاً أو مساءً"
        widthClass="w-16 shrink-0"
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

  // Keep background overscroll calm without mutating <html> overflow (which collapses fixed sheets on iOS standalone PWA)
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-5 overscroll-none"
      onClick={onClose}
      onTouchMove={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85svh] overflow-y-auto overscroll-contain rounded-t-[32px] sm:rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-5 pt-3.5 pb-sheet-safe space-y-4 shadow-[0_-12px_40px_rgba(0,0,0,0.2)]"
      >
        <div
          aria-hidden="true"
          className="w-10 h-1 rounded-full bg-[#DCE1EC] dark:bg-white/20 mx-auto sm:hidden"
        />

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className={`font-display text-xl font-bold truncate ${accent.text}`}>{title}</h3>
            <p className="text-xs mt-0.5 tabular-nums text-[var(--text-secondary)]">
              <span dir="ltr">{formatArabicTime12(draft)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ScrollTimePicker value={draft} onChange={setDraft} accentVariant={accentVariant} />

        <div className="flex items-center gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className={`flex-1 h-[48px] rounded-full text-sm font-bold active:scale-[0.98] transition-transform cursor-pointer ${accent.buttonBg}`}
          >
            حفظ الوقت
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[48px] px-6 rounded-full bg-[var(--bg-secondary)] text-[var(--text-primary)] text-sm font-semibold active:scale-[0.98] transition-transform cursor-pointer shrink-0"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
