export interface PastelSwatch {
  name: string;
  hex: string;
}

export const PASTEL_PALETTE: PastelSwatch[] = [
  { name: 'رملي دافئ', hex: '#FFEFDD' },
  { name: 'نسيم المحيط', hex: '#A0C7DF' },
  { name: 'سماء وردية', hex: '#FEBED5' },
  { name: 'أوكالبتوس', hex: '#CCE0AD' },
  { name: 'ويستيريا', hex: '#ECDFF7' },
  { name: 'ليموني ناعم', hex: '#FAECA2' },
  { name: 'نعناعي', hex: '#BEDEDA' },
  { name: 'وردي دافئ', hex: '#FDE9D2' },
  { name: 'لافندر', hex: '#C49EE8' },
  { name: 'خوخي ناعم', hex: '#FFCFAF' },
  { name: 'هواء المحيط', hex: '#ECF5FF' },
  { name: 'بطيخي', hex: '#FFAEB4' },
  { name: 'مريمي', hex: '#E1E5C7' },
  { name: 'يوسفي ناعم', hex: '#FF9777' },
  { name: 'أزرق حجري', hex: '#8F9ECE' },
  { name: 'ندى الصباح', hex: '#F3E0C5' },
  { name: 'أزرق أطلسي', hex: '#54ADD4' },
  { name: 'ماغنوليا', hex: '#FFF6F3' },
  { name: 'ليمون أخضر', hex: '#E9EF63' },
  { name: 'غزل البنات', hex: '#F38EAE' },
  { name: 'الساعة الذهبية', hex: '#FFC900' },
  { name: 'ندى السماء', hex: '#EBF7FF' },
  { name: 'شقائق النعمان', hex: '#FFA08E' },
  { name: 'فانيليا', hex: '#FFF9F0' },
  { name: 'عسلي', hex: '#F5C817' },
  { name: 'طيني دافئ', hex: '#C7976F' },
  { name: 'ليتشي', hex: '#FFEFDD' },
  { name: 'بابايا', hex: '#F0774F' },
  { name: 'فاكهة التنين', hex: '#E14C70' },
  { name: 'كتان ناصع', hex: '#FFFCFC' },
  { name: 'برسيم أخضر', hex: '#81BC00' },
  { name: 'يوسفي زاهي', hex: '#FF6632' },
  { name: 'جيربيرا', hex: '#F97747' },
  { name: 'توت أزرق', hex: '#4D6FF4' },
  { name: 'نرجس', hex: '#FFAF22' },
  { name: 'فم السمكة', hex: '#FF5099' },
];

export function getSwatchByIndex(index: number): PastelSwatch {
  const safe = ((index % PASTEL_PALETTE.length) + PASTEL_PALETTE.length) % PASTEL_PALETTE.length;
  return PASTEL_PALETTE[safe];
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Generates monochromatic shade-matched surface, text, border, and action tokens
 * derived directly from the card's pastel hue. Colors remain identical in both
 * Light and Dark modes as requested.
 */
export function getCardSurfaceColors(hex: string, _isDark: boolean) {
  const { r, g, b } = hexToRgb(hex);
  const { h, s } = rgbToHsl(r, g, b);

  // Neutral near-white swatches keep low saturation for gentle warm-charcoal ink
  const isNeutral = s < 14;
  const inkSat = isNeutral ? clamp(s, 0, 12) : clamp(Math.round(s * 0.72), 34, 68);
  const softSat = isNeutral ? clamp(s, 0, 10) : clamp(Math.round(s * 0.58), 26, 58);

  const lum = getRelativeLuminance(hex);
  const useLightText = lum < 0.34;

  if (useLightText) {
    return {
      background: hex,
      text: `hsl(${h}, ${clamp(s, 0, 32)}%, 97%)`,
      secondaryText: `hsla(${h}, ${clamp(s, 0, 30)}%, 94%, 0.84)`,
      border: `hsla(${h}, 30%, 96%, 0.24)`,
      subtleSurface: `hsla(${h}, 30%, 96%, 0.16)`,
      actionBg: `hsl(${h}, ${clamp(s, 0, 32)}%, 97%)`,
      actionText: `hsl(${h}, ${inkSat}%, 24%)`,
      actionBorder: `hsla(${h}, 30%, 96%, 0.42)`,
      progressFill: `hsl(${h}, ${clamp(s, 0, 32)}%, 97%)`,
      accent: hex,
    };
  }

  // Light pastel card -> deeper rich shade of the EXACT same hue for ink & active button
  return {
    background: hex,
    text: `hsl(${h}, ${inkSat}%, 20%)`,
    secondaryText: `hsla(${h}, ${softSat}%, 26%, 0.78)`,
    border: `hsla(${h}, ${softSat}%, 22%, 0.15)`,
    subtleSurface: `hsla(${h}, ${softSat}%, 22%, 0.08)`,
    actionBg: `hsl(${h}, ${inkSat}%, 23%)`,
    actionText: `hsl(${h}, ${clamp(s, 0, 48)}%, 96%)`,
    actionBorder: `hsla(${h}, ${inkSat}%, 24%, 0.32)`,
    progressFill: `hsl(${h}, ${inkSat}%, 23%)`,
    accent: hex,
  };
}
