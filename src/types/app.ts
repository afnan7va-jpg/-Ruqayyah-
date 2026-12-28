import { RuqyahSection } from '../data/ruqyahData';

export type ThemeMode = 'light' | 'dark' | 'system';
export type DayNightOverride = 'auto' | 'morning' | 'evening';
export type AppView =
  | 'home'
  | 'reader'
  | 'completion'
  | 'guidance'
  | 'library'
  | 'favorites'
  | 'history'
  | 'reminders'
  | 'settings';

export interface UserSettings {
  themeMode: ThemeMode;
  dayNightOverride: DayNightOverride;
  fontSize: number;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  calmMode: boolean;
  dailyReminderEnabled: boolean;
  morningReminderTime: string;
  eveningReminderTime: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  updatedAt?: string;
}

export interface SectionProgressState {
  section: RuqyahSection;
  currentIndex: number;
  completedIds: string[];
  skippedIds: string[];
  repCounts: Record<string, number>;
  totalItems: number;
  isCompleted: boolean;
  updatedAt: string;
}

export interface ReadingSessionLog {
  id: string;
  section: RuqyahSection;
  readCount: number;
  skippedCount: number;
  totalItems: number;
  percent: number;
  dateKey: string;
  timestamp: string;
}

export interface CompletionSummary {
  section: RuqyahSection;
  readCount: number;
  skippedCount: number;
  totalItems: number;
}
