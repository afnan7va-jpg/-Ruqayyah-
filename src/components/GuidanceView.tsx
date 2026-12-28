import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Compass,
  Droplets,
  Hand,
  Heart,
  Layers,
  MessageCircle,
  Repeat,
  ShieldCheck,
  Sparkles,
  Volume2,
  Wind,
} from 'lucide-react';
import { getCardSurfaceColors } from '../data/palette';
import { GUIDANCE_ITEMS } from '../data/ruqyahData';

interface GuidanceViewProps {
  onBack: () => void;
}

interface GuidanceVisualMeta {
  title: string;
  hex: string;
  tintHex: string;
  icon: React.ReactNode;
}

const GUIDANCE_META: Record<string, GuidanceVisualMeta> = {
  'g-1': {
    title: 'الطهارة التامة',
    hex: '#C4E4F5',
    tintHex: '#EBF7FF',
    icon: <Droplets className="w-[18px] h-[18px]" />,
  },
  'g-2': {
    title: 'استقبال القبلة',
    hex: '#BEDEDA',
    tintHex: '#E4F4F1',
    icon: <Compass className="w-[18px] h-[18px]" />,
  },
  'g-3': {
    title: 'التدبر والخشوع',
    hex: '#ECDFF7',
    tintHex: '#F7F1FC',
    icon: <Heart className="w-[18px] h-[18px]" />,
  },
  'g-4': {
    title: 'النفث اللطيف',
    hex: '#D7ECFF',
    tintHex: '#F0F7FF',
    icon: <Wind className="w-[18px] h-[18px]" />,
  },
  'g-5': {
    title: 'وضع اليد',
    hex: '#FFE1CC',
    tintHex: '#FFF2E8',
    icon: <Hand className="w-[18px] h-[18px]" />,
  },
  'g-6': {
    title: 'تكرار الآيات المؤثرة',
    hex: '#CCE0AD',
    tintHex: '#EBF4DC',
    icon: <Repeat className="w-[18px] h-[18px]" />,
  },
  'g-7': {
    title: 'النية الصالحة والدعوة',
    hex: '#FAECA2',
    tintHex: '#FFF8D6',
    icon: <Sparkles className="w-[18px] h-[18px]" />,
  },
  'g-8': {
    title: 'مراعاة لفظ الرقية',
    hex: '#FEBED5',
    tintHex: '#FFE8F1',
    icon: <MessageCircle className="w-[18px] h-[18px]" />,
  },
  'g-9': {
    title: 'المدة والاستمرار',
    hex: '#C49EE8',
    tintHex: '#E9D9F9',
    icon: <CalendarDays className="w-[18px] h-[18px]" />,
  },
  'g-10': {
    title: 'الاختيار والتدرج',
    hex: '#FFEFDD',
    tintHex: '#FFF8EF',
    icon: <Layers className="w-[18px] h-[18px]" />,
  },
  'g-11': {
    title: 'الجمع بين القرآن والسنة',
    hex: '#A0C7DF',
    tintHex: '#DCEEF8',
    icon: <BookOpen className="w-[18px] h-[18px]" />,
  },
  'g-12': {
    title: 'آيات السحر والمعوذتان',
    hex: '#FFAEB4',
    tintHex: '#FFE1E4',
    icon: <ShieldCheck className="w-[18px] h-[18px]" />,
  },
  'g-13': {
    title: 'الجهر أو السر',
    hex: '#E1E5C7',
    tintHex: '#F3F5E6',
    icon: <Volume2 className="w-[18px] h-[18px]" />,
  },
};

const FALLBACK_META: GuidanceVisualMeta = {
  title: 'إرشاد',
  hex: '#ECDFF7',
  tintHex: '#F7F1FC',
  icon: <Sparkles className="w-[18px] h-[18px]" />,
};

const EXPANDABLE_ID = 'g-7';

export const GuidanceView: React.FC<GuidanceViewProps> = ({ onBack }) => {
  const [expandedLong, setExpandedLong] = useState(false);

  const topPair = GUIDANCE_ITEMS.slice(0, 2);
  const restItems = GUIDANCE_ITEMS.slice(2);

  const renderCard = (item: (typeof GUIDANCE_ITEMS)[number], compact = false) => {
    const meta = GUIDANCE_META[item.id] ?? FALLBACK_META;
    const colors = getCardSurfaceColors(meta.hex, false);
    const isExpandable = item.id === EXPANDABLE_ID;
    const isCollapsed = isExpandable && !expandedLong;

    return (
      <article
        key={item.id}
        className={`relative overflow-hidden transition-transform duration-200 flex flex-col justify-between ${
          compact
            ? 'rounded-[30px] p-5 min-h-[156px]'
            : 'rounded-[34px] p-5 sm:p-6'
        }`}
        style={{
          background: `linear-gradient(145deg, ${meta.tintHex} 0%, ${meta.hex} 100%)`,
          border: `1px solid ${colors.border}`,
        }}
      >
        {/* Soft iOS 2027 specular glass highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -left-10 w-40 h-40 rounded-full opacity-45 blur-2xl"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.75)' }}
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.56)',
                color: colors.text,
              }}
            >
              {meta.icon}
            </span>
            <h2
              className={`font-display font-bold leading-snug truncate ${
                compact ? 'text-[17px]' : 'text-[19px] sm:text-[21px]'
              }`}
              style={{ color: colors.text }}
            >
              {meta.title}
            </h2>
          </div>

          <span
            className="text-xs font-bold tabular-nums shrink-0"
            style={{ color: colors.secondaryText }}
            aria-label={`الإرشاد رقم ${item.order}`}
          >
            {String(item.order).padStart(2, '0')}
          </span>
        </div>

        <div className={`relative z-10 ${compact ? 'mt-3' : 'mt-3.5'}`}>
          <p
            className={`font-serif-ar text-right ${
              compact ? 'text-[15.5px] leading-[1.75]' : 'text-[17px] sm:text-[18px] leading-[1.95]'
            } ${isCollapsed ? 'line-clamp-4' : ''}`}
            style={{ color: colors.text }}
          >
            {item.text}
          </p>

          {isExpandable && (
            <button
              type="button"
              onClick={() => setExpandedLong((prev) => !prev)}
              className="mt-4 h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer active:scale-95 transition-transform backdrop-blur-md"
              style={{
                backgroundColor: expandedLong ? 'rgba(255, 255, 255, 0.6)' : colors.actionBg,
                color: expandedLong ? colors.text : colors.actionText,
                border: `1px solid ${colors.border}`,
              }}
            >
              <span>{expandedLong ? 'إخفاء التفاصيل' : 'اقرأ الإرشاد كاملاً'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  expandedLong ? 'rotate-180' : 'rotate-0'
                }`}
              />
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="relative max-w-xl mx-auto px-5 sm:px-6 pt-safe pb-nav-safe animate-calm-in overflow-x-clip">
      {/* Subtle luminous ambient washes behind header (iOS 2027 atmospheric depth) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full blur-3xl opacity-35 dark:opacity-20"
        style={{ background: 'radial-gradient(circle, #C49EE8 0%, transparent 72%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 -left-16 w-56 h-56 rounded-full blur-3xl opacity-35 dark:opacity-20"
        style={{ background: 'radial-gradient(circle, #A0C7DF 0%, transparent 72%)' }}
      />

      <header className="relative z-10 pt-4 pb-7 space-y-3.5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-4 rounded-full bg-[var(--surface-glass)] backdrop-blur-xl border border-[var(--border-subtle)] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)] active:scale-95 transition-transform cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <div className="space-y-2 pt-1">
          <h1 className="font-display text-[32px] sm:text-[38px] font-bold tracking-tight leading-[1.2] text-[var(--text-primary)]">
            إرشادات الرقية
          </h1>
          <p className="font-serif-ar text-[15px] text-[var(--text-secondary)] leading-relaxed">
            آداب وتوجيهات تعين على الخشوع والطمأنينة عند القراءة
          </p>
        </div>

        {/* Multi-hue pastel spectrum accent hairline */}
        <div
          aria-hidden="true"
          className="h-1.5 w-28 rounded-full opacity-90"
          style={{
            background:
              'linear-gradient(270deg, #A0C7DF 0%, #BEDEDA 28%, #CCE0AD 54%, #FAECA2 78%, #FEBED5 100%)',
          }}
        />
      </header>

      <div className="relative z-10 space-y-4">
        {/* Top 2 short guidelines side-by-side in balanced squircle bento cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
          {topPair.map((item) => renderCard(item, true))}
        </div>

        {/* Remaining luminous liquid-pastel cards */}
        {restItems.map((item) => renderCard(item, false))}
      </div>
    </div>
  );
};
