import React from 'react';
import { ChevronLeft, ChevronRight, Heart, Trash2 } from 'lucide-react';
import { ALL_RUQYAH, RuqyahItem, RuqyahSection } from '../data/ruqyahData';
import { getSwatchByIndex } from '../data/palette';

interface FavoritesViewProps {
  favorites: string[];
  onBack: () => void;
  onOpenItem: (item: RuqyahItem) => void;
  onRemoveFavorite: (itemId: string, section: RuqyahSection) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  onBack,
  onOpenItem,
  onRemoveFavorite,
}) => {
  const savedItems = ALL_RUQYAH.filter((item) => favorites.includes(item.id));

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
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">المفضلة</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          النصوص التي حفظتها للرجوع إليها سريعاً أثناء الرقية.
        </p>
      </header>

      {savedItems.length === 0 ? (
        <div className="rounded-[26px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FEBED5] text-[#6B192E] mx-auto flex items-center justify-center">
            <Heart className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-[var(--text-primary)]">لا توجد نصوص محفوظة بعد</p>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            اضغط على رمز القلب داخل أي بطاقة رقية لإضافتها هنا.
          </p>
        </div>
      ) : (
        <div className="rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
          {savedItems.map((item) => {
            const swatch = getSwatchByIndex(item.order - 1);
            return (
              <div key={item.id} className="p-4 flex items-start gap-3">
                <span
                  className="w-2.5 h-2.5 rounded-full mt-2.5 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                />
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="flex-1 min-w-0 text-right cursor-pointer"
                >
                  <div className="text-xs text-[var(--text-secondary)] mb-1">
                    <span className="font-medium text-[var(--text-primary)]">{item.title}</span>
                    <span className="mx-1.5">·</span>
                    <span>{item.section === 'quran' ? 'القرآن الكريم' : 'السنة النبوية'}</span>
                  </div>
                  <p className="font-serif-ar text-[16px] leading-[1.85] text-[var(--text-primary)] line-clamp-3">
                    {item.text}
                  </p>
                </button>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onRemoveFavorite(item.id, item.section)}
                    aria-label="حذف من المفضلة"
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[#E14C70] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    aria-label="قراءة"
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
