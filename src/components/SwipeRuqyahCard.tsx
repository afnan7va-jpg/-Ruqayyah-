import React, { useRef, useState } from 'react';
import { Check, Heart, SkipForward } from 'lucide-react';
import { RuqyahItem } from '../data/ruqyahData';
import { getCardSurfaceColors, getSwatchByIndex } from '../data/palette';

interface SwipeRuqyahCardProps {
  item: RuqyahItem;
  index: number;
  total: number;
  fontSize: number;
  isDark: boolean;
  isFavorite: boolean;
  isRead: boolean;
  onToggleRead: () => void;
  onNext: () => void;
  onSkip: () => void;
  onPrev: () => void;
  onToggleFavorite: () => void;
}

export const SwipeRuqyahCard: React.FC<SwipeRuqyahCardProps> = ({
  item,
  index,
  total,
  fontSize,
  isDark,
  isFavorite,
  isRead,
  onToggleRead,
  onNext,
  onSkip,
  onPrev,
  onToggleFavorite,
}) => {
  const swatch = getSwatchByIndex(index);
  const colors = getCardSurfaceColors(swatch.hex, isDark);

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const axisLockRef = useRef<'x' | 'y' | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    axisLockRef.current = null;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (!axisLockRef.current) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        axisLockRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
    }
    if (axisLockRef.current === 'x') {
      setDragX(dx);
    }
  };

  const finishDrag = () => {
    if (startXRef.current === null) return;
    const threshold = 64;
    if (dragX > threshold) {
      onNext();
    } else if (dragX < -threshold) {
      onPrev();
    }
    startXRef.current = null;
    startYRef.current = null;
    axisLockRef.current = null;
    setIsDragging(false);
    setDragX(0);
  };

  const rotateDeg = Math.max(-6, Math.min(6, dragX * 0.03));

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onPointerLeave={finishDrag}
      style={{
        backgroundColor: colors.background,
        color: colors.text,
        borderColor: colors.border,
        transform: `translate3d(${dragX}px, 0, 0) rotate(${rotateDeg}deg)`,
        transition: isDragging
          ? 'none'
          : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), background-color 320ms ease',
        touchAction: 'pan-y',
      }}
      className="relative w-full min-h-[430px] sm:min-h-[490px] p-6 sm:p-9 rounded-[34px] border select-none flex flex-col justify-between overflow-hidden"
    >
      {/* Top quiet header: title & counter on start, Skip + Heart on end */}
      <div className="flex items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 text-xs sm:text-sm font-medium min-w-0"
          style={{ color: colors.secondaryText }}
        >
          <span className="truncate">{item.title}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums whitespace-nowrap">
            {index + 1} / {total}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSkip}
            aria-label="تخطي"
            title="تخطي"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{ backgroundColor: colors.subtleSurface, color: colors.text }}
          >
            <SkipForward className="w-[18px] h-[18px]" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{ backgroundColor: colors.subtleSurface, color: colors.text }}
          >
            <Heart
              className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`}
              strokeWidth={isFavorite ? 1.8 : 1.9}
            />
          </button>
        </div>
      </div>

      {/* Main Arabic text body — tinted in the deeper shade of this card's own hue */}
      <div className="my-6 flex-1 flex flex-col justify-center">
        <p
          className="font-serif-ar leading-[1.95] text-right whitespace-pre-line break-words"
          style={{
            fontSize: `${fontSize}px`,
            color: colors.text,
          }}
        >
          {item.text}
        </p>

        <p
          className="mt-5 text-xs sm:text-sm leading-relaxed text-right"
          style={{ color: colors.secondaryText }}
        >
          {item.source}
        </p>
      </div>

      {/* Bottom control: monochrome-matched "أتممت" pill button (does NOT auto-advance) */}
      <div
        className="pt-4 flex items-center justify-center border-t"
        style={{ borderColor: colors.border }}
      >
        <button
          type="button"
          onClick={onToggleRead}
          aria-pressed={isRead}
          className="min-h-[44px] px-7 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold transition-all duration-200 ease-out active:scale-[0.97] cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: isRead ? colors.actionBg : 'transparent',
            color: isRead ? colors.actionText : colors.text,
            border: isRead
              ? `1.5px solid ${colors.actionBg}`
              : `1.5px solid ${colors.actionBorder}`,
          }}
        >
          {isRead && <Check className="w-4 h-4" strokeWidth={2.5} />}
          <span>{isRead ? 'تمت القراءة' : 'أتممت'}</span>
        </button>
      </div>
    </div>
  );
};
