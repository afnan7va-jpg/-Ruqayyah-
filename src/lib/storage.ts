import { RuqyahSection, TOTAL_QURAN_COUNT, TOTAL_SUNNAH_COUNT } from '../data/ruqyahData';
import { ReadingSessionLog, SectionProgressState, UserSettings } from '../types/app';

const DEVICE_ID_KEY = 'ruqyah_device_id_v1';
const SETTINGS_KEY = 'ruqyah_settings_v1';
const PROGRESS_KEY_PREFIX = 'ruqyah_progress_v1_';
const FAVORITES_KEY = 'ruqyah_favorites_v1';
const HISTORY_KEY = 'ruqyah_history_v1';
const ACTIVE_SECTION_KEY = 'ruqyah_active_section_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  themeMode: 'light',
  dayNightOverride: 'morning',
  fontSize: 28,
  hapticsEnabled: true,
  reducedMotion: false,
  calmMode: false,
  dailyReminderEnabled: false,
  morningReminderTime: '06:30',
  eveningReminderTime: '17:30',
  quietHoursStart: '22:30',
  quietHoursEnd: '05:00',
};

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return 'dev_local';
  }
}

export function getInitialProgress(section: RuqyahSection): SectionProgressState {
  return {
    section,
    currentIndex: 0,
    completedIds: [],
    skippedIds: [],
    repCounts: {},
    totalItems: section === 'quran' ? TOTAL_QURAN_COUNT : TOTAL_SUNNAH_COUNT,
    isCompleted: false,
    updatedAt: new Date().toISOString(),
  };
}

export function loadLocalSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const rawSize = Number(parsed.fontSize ?? DEFAULT_SETTINGS.fontSize);
    const normalizedSize = rawSize <= 24 ? 22 : rawSize >= 31 ? 34 : 28;
    const normalizedTheme = parsed.themeMode === 'dark' ? 'dark' : 'light';
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      themeMode: normalizedTheme,
      fontSize: normalizedSize,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveLocalSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, updatedAt: new Date().toISOString() }));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalProgress(section: RuqyahSection): SectionProgressState {
  const total = section === 'quran' ? TOTAL_QURAN_COUNT : TOTAL_SUNNAH_COUNT;
  try {
    const raw = localStorage.getItem(`${PROGRESS_KEY_PREFIX}${section}`);
    if (!raw) return getInitialProgress(section);
    const parsed = JSON.parse(raw) as Partial<SectionProgressState>;
    const currentIndex = Math.min(Math.max(0, Number(parsed.currentIndex ?? 0)), Math.max(0, total - 1));
    return {
      section,
      currentIndex,
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      skippedIds: Array.isArray(parsed.skippedIds) ? parsed.skippedIds : [],
      repCounts: parsed.repCounts && typeof parsed.repCounts === 'object' ? parsed.repCounts : {},
      totalItems: total,
      isCompleted: Boolean(parsed.isCompleted),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return getInitialProgress(section);
  }
}

export function saveLocalProgress(progress: SectionProgressState): void {
  try {
    localStorage.setItem(
      `${PROGRESS_KEY_PREFIX}${progress.section}`,
      JSON.stringify({ ...progress, updatedAt: new Date().toISOString() }),
    );
  } catch {
    // ignore quota errors
  }
}

export function loadLocalFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveLocalFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadLocalHistory(): ReadingSessionLog[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalHistory(items: ReadingSessionLog[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore
  }
}

export function loadActiveSection(): RuqyahSection {
  try {
    const v = localStorage.getItem(ACTIVE_SECTION_KEY);
    return v === 'sunnah' ? 'sunnah' : 'quran';
  } catch {
    return 'quran';
  }
}

export function saveActiveSection(section: RuqyahSection): void {
  try {
    localStorage.setItem(ACTIVE_SECTION_KEY, section);
  } catch {
    // ignore
  }
}

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatHijriDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('ar', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  }
}

export function formatGregorianShort(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return date.toLocaleDateString('ar');
  }
}

export function getTimeOfDayMode(): 'morning' | 'evening' {
  const hour = new Date().getHours();
  return hour >= 5 && hour < 17 ? 'morning' : 'evening';
}

export function triggerHaptic(enabled: boolean, duration = 12): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(duration);
    }
  } catch {
    // ignore unsupported browsers
  }
}
