import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Search, X } from 'lucide-react';
import { ALL_RUQYAH, RuqyahItem, RuqyahSection } from '../data/ruqyahData';
import { getSwatchByIndex } from '../data/palette';

interface LibraryViewProps {
  favorites: string[];
  onBack: () => void;
  onOpenItem: (item: RuqyahItem) => void;
  onToggleFavorite: (itemId: string, section: RuqyahSection) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  favorites,
  onBack,
  onOpenItem,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | RuqyahSection>('all');

  const filtered = useMemo(() => {
    const q = query.trim();
    return ALL_RUQYAH.filter((item) => {
      if (filter !== 'all' && item.section !== filter) return false;
      if (!q) return true;
      return (
        item.text.includes(q) ||
        item.title.includes(q) ||
        item.source.includes(q)
      );
    });
  }, [query, filter]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-safe pb-nav-safe animate-calm-in">
      <header className="pt-3 pb-4 space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] -mr-2 px-2 inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          المكتبة والبحث
        </h1>
      </header>

      <div className="space-y-3 mb-5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم السورة أو كلمة من الآية أو الدعاء..."
            className="w-full h-12 pr-11 pl-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-black/15 dark:focus:ring-white/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-1 rounded-2xl bg-[var(--bg-secondary)] grid grid-cols-3 gap-1">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'quran', label: 'القرآن الكريم' },
              { id: 'sunnah', label: 'السنة النبوية' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[var(--bg-app)] text-[var(--text-primary)] shadow-[0_2px_6px_rgba(0,0,0,0.07)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[var(--text-secondary)] px-1 mb-3 tabular-nums">
        {filtered.length} نص متاح
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-10 text-center text-sm text-[var(--text-secondary)]">
          لا توجد نتائج مطابقة لبحثك. جرّب كلمة أخرى.
        </div>
      ) : (
        <div className="rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
          {filtered.map((item) => {
            const swatch = getSwatchByIndex(item.order - 1);
            const isFav = favorites.includes(item.id);
            return (
              <div
                key={item.id}
                className="flex items-start gap-3 p-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full mt-2.5 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="flex-1 min-w-0 text-right cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mb-1">
                    <span className="font-medium text-[var(--text-primary)]">{item.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.section === 'quran' ? 'القرآن' : 'السنة'}</span>
                  </div>
                  <p className="font-serif-ar text-[16px] leading-[1.8] text-[var(--text-primary)] line-clamp-2">
                    {item.text}
                  </p>
                </button>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id, item.section)}
                    aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current text-[#E14C70]' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    aria-label="فتح في القارئ"
                    className="min-w-[32px] min-h-[40px] flex items-center justify-center text-[var(--text-secondary)] opacity-60 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
