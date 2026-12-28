import React, { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Eye,
  Moon,
  Palette,
  Sparkles,
  Sun,
  Type,
  Vibrate,
  Wind,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AppView, UserSettings } from '../types/app';
import { PushNotificationRow } from './PushNotificationRow';
import { PWAInstallButton } from './PWAInstallButton';
import { formatArabicTime12, TimePickerSheet } from './ScrollTimePicker';

interface SettingsViewProps {
  user?: User | null;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onNavigate?: (view: AppView) => void;
  onBack: () => void;
}

interface IOSSwitchRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  textColorClass: string;
  iconBgClass: string;
  switchOnClass: string;
  showDivider?: boolean;
}

const IOSSwitchRow: React.FC<IOSSwitchRowProps> = ({
  icon,
  title,
  description,
  checked,
  onToggle,
  textColorClass,
  iconBgClass,
  switchOnClass,
  showDivider = false,
}) => (
  <div
    className={`py-3.5 flex items-center justify-between gap-4 ${
      showDivider ? 'border-t border-[var(--border-subtle)]' : ''
    }`}
  >
    <div className="flex items-center gap-3 min-w-0">
      <span
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconBgClass} ${textColorClass}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className={`text-[15px] font-semibold leading-snug ${textColorClass}`}>{title}</p>
        <p className="text-xs mt-0.5 leading-snug text-[var(--text-secondary)]">{description}</p>
      </div>
    </div>

    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-[52px] h-[32px] rounded-full p-1 shrink-0 transition-colors duration-200 cursor-pointer ${
        checked
          ? switchOnClass
          : 'bg-[#EEF1F7] border border-[var(--border-subtle)] dark:bg-white/18 dark:border-transparent'
      }`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? '-translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const FONT_SIZE_OPTIONS = [
  { id: 'small', label: 'صغير', value: 22 },
  { id: 'medium', label: 'وسط', value: 28 },
  { id: 'large', label: 'كبير', value: 34 },
] as const;

export function normalizeFontSize(size: number): number {
  if (size <= 24) return 22;
  if (size >= 31) return 34;
  return 28;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user = null,
  settings,
  onUpdateSettings,
  onBack,
}) => {
  const [editingTime, setEditingTime] = useState<'morning' | 'evening' | null>(null);

  const resolvedTheme: 'light' | 'dark' =
    settings.themeMode === 'dark' ? 'dark' : 'light';
  const currentFontSize = normalizeFontSize(settings.fontSize);

  const themeOptions: { id: 'light' | 'dark'; label: string }[] = [
    { id: 'light', label: 'فاتح' },
    { id: 'dark', label: 'داكن' },
  ];

  return (
    <div className="max-w-xl mx-auto px-5 sm:px-6 pt-safe pb-nav-safe animate-calm-in">
      <header className="pt-4 pb-6 space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)] active:scale-95 transition-transform cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>
        <h1 className="font-display text-[32px] sm:text-[36px] font-bold leading-tight text-[var(--text-primary)]">
          الإعدادات
        </h1>
      </header>

      <div className="space-y-6">
        {/* 1. Appearance & Font — Each option uses its own color from the user's palette */}
        <section className="space-y-2">
          {/* Blueberry (#4D6FF4) */}
          <h2 className="text-xs font-bold px-4 flex items-center gap-1.5 text-[#3B5CE0] dark:text-[#7E98FA]">
            <Palette className="w-3.5 h-3.5" />
            <span>المظهر والخط</span>
          </h2>

          <div className="rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-4">
            {/* Theme — Blueberry (#4D6FF4) */}
            <div className="p-1.5 rounded-full bg-[var(--bg-secondary)] grid grid-cols-2 gap-1">
              {themeOptions.map((opt) => {
                const isActive = resolvedTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        themeMode: opt.id,
                        dayNightOverride: opt.id === 'dark' ? 'evening' : 'morning',
                      })
                    }
                    className={`min-h-[40px] rounded-full text-sm transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-[0.97] ${
                      isActive
                        ? 'bg-white dark:bg-[#2F3038] font-bold text-[#3B5CE0] dark:text-[#7E98FA] border border-[var(--border-subtle)] shadow-[0_2px_10px_rgba(30,48,110,0.06)] dark:shadow-none'
                        : 'font-medium text-[#5D657A] dark:text-[#A1A6B4]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Font size — Atlantic Blue (#54ADD4) */}
            <div className="pt-3.5 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#54ADD4]/14 dark:bg-[#54ADD4]/20 text-[#227CA4] dark:text-[#54ADD4] flex items-center justify-center shrink-0">
                  <Type className="w-[18px] h-[18px]" />
                </span>
                <p className="text-[15px] font-semibold text-[#227CA4] dark:text-[#54ADD4]">
                  حجم خط القراءة
                </p>
              </div>

              <div className="p-1.5 rounded-full bg-[var(--bg-secondary)] grid grid-cols-3 gap-1">
                {FONT_SIZE_OPTIONS.map((opt) => {
                  const isActive = currentFontSize === opt.value;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ fontSize: opt.value })}
                      className={`min-h-[40px] rounded-full text-sm transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-[0.97] ${
                        isActive
                          ? 'bg-white dark:bg-[#2F3038] font-bold text-[#227CA4] dark:text-[#54ADD4] border border-[var(--border-subtle)] shadow-[0_2px_10px_rgba(30,48,110,0.06)] dark:shadow-none'
                          : 'font-medium text-[#5D657A] dark:text-[#A1A6B4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Daily Reminders — Dragonfruit (#E14C70), Daffodil (#FFAF22), Lavender (#C49EE8) */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold px-4 flex items-center gap-1.5 text-[#C83559] dark:text-[#F07592]">
            <Bell className="w-3.5 h-3.5" />
            <span>التنبيهات اليومية</span>
          </h2>

          <div className="rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 sm:px-5 py-1">
            {/* Daily Reminder toggle — Dragonfruit (#E14C70) */}
            <IOSSwitchRow
              icon={<Sparkles className="w-[18px] h-[18px]" />}
              title="تفعيل التنبيه اليومي"
              description="تذكير يومي هادئ بمواعيد القراءة"
              checked={settings.dailyReminderEnabled}
              onToggle={() =>
                onUpdateSettings({ dailyReminderEnabled: !settings.dailyReminderEnabled })
              }
              textColorClass="text-[#C83559] dark:text-[#F07592]"
              iconBgClass="bg-[#E14C70]/12 dark:bg-[#E14C70]/20"
              switchOnClass="bg-[#E14C70]"
            />

            {/* Morning Reminder — Daffodil (#FFAF22) */}
            <button
              type="button"
              onClick={() => setEditingTime('morning')}
              className="w-full py-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 text-right cursor-pointer active:opacity-75 transition-opacity"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#FFAF22]/16 dark:bg-[#FFAF22]/22 text-[#B87400] dark:text-[#FFAF22] flex items-center justify-center shrink-0">
                  <Sun className="w-[18px] h-[18px]" />
                </span>
                <span className="text-[15px] font-semibold text-[#B87400] dark:text-[#FFAF22]">
                  موعد رقية الصباح
                </span>
              </div>

              <span className="h-9 px-3.5 rounded-full bg-[#FFAF22]/10 dark:bg-[#FFAF22]/18 border border-[#FFAF22]/25 inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-[#B87400] dark:text-[#FFAF22] shrink-0">
                <span dir="ltr">{formatArabicTime12(settings.morningReminderTime)}</span>
                <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
              </span>
            </button>

            {/* Evening Reminder — Lavender (#C49EE8) */}
            <button
              type="button"
              onClick={() => setEditingTime('evening')}
              className="w-full py-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 text-right cursor-pointer active:opacity-75 transition-opacity"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#C49EE8]/20 dark:bg-[#C49EE8]/22 text-[#7B4BB5] dark:text-[#C49EE8] flex items-center justify-center shrink-0">
                  <Moon className="w-[18px] h-[18px]" />
                </span>
                <span className="text-[15px] font-semibold text-[#7B4BB5] dark:text-[#C49EE8]">
                  موعد رقية المساء
                </span>
              </div>

              <span className="h-9 px-3.5 rounded-full bg-[#C49EE8]/12 dark:bg-[#C49EE8]/18 border border-[#C49EE8]/28 inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-[#7B4BB5] dark:text-[#C49EE8] shrink-0">
                <span dir="ltr">{formatArabicTime12(settings.eveningReminderTime)}</span>
                <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
              </span>
            </button>

            <PushNotificationRow
              user={user}
              settings={settings}
              onUpdateSettings={onUpdateSettings}
            />
          </div>
        </section>

        {/* 3. Reading Experience — Clover Green (#81BC00), Papaya (#F0774F), Snapdragon (#FF5099) */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold px-4 flex items-center gap-1.5 text-[#547C00] dark:text-[#9FD629]">
            <Eye className="w-3.5 h-3.5" />
            <span>تجربة القراءة</span>
          </h2>

          <div className="rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 sm:px-5 py-1">
            {/* Calm Mode — Clover Green (#81BC00) */}
            <IOSSwitchRow
              icon={<Eye className="w-[18px] h-[18px]" />}
              title="الوضع الهادئ افتراضياً"
              description="مزيد من التركيز وصفاء الواجهة"
              checked={settings.calmMode}
              onToggle={() => onUpdateSettings({ calmMode: !settings.calmMode })}
              textColorClass="text-[#547C00] dark:text-[#9FD629]"
              iconBgClass="bg-[#81BC00]/14 dark:bg-[#81BC00]/22"
              switchOnClass="bg-[#81BC00]"
            />

            {/* Haptics — Papaya (#F0774F) */}
            <IOSSwitchRow
              icon={<Vibrate className="w-[18px] h-[18px]" />}
              title="الاهتزاز الخفيف"
              description="استجابة لمسية عند التنقل والإتمام"
              checked={settings.hapticsEnabled}
              onToggle={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              textColorClass="text-[#C84E27] dark:text-[#F0774F]"
              iconBgClass="bg-[#F0774F]/14 dark:bg-[#F0774F]/22"
              switchOnClass="bg-[#F0774F]"
              showDivider
            />

            {/* Reduced Motion — Snapdragon (#FF5099) */}
            <IOSSwitchRow
              icon={<Wind className="w-[18px] h-[18px]" />}
              title="تقليل الحركة"
              description="تخفيف الانتقالات داخل التطبيق"
              checked={settings.reducedMotion}
              onToggle={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
              textColorClass="text-[#C6246C] dark:text-[#FF78B0]"
              iconBgClass="bg-[#FF5099]/12 dark:bg-[#FF5099]/20"
              switchOnClass="bg-[#FF5099]"
              showDivider
            />
          </div>
        </section>

        {/* 4. Conditional Install App Card — Slate Blue (#8F9ECE) */}
        <PWAInstallButton />

        {/* Subtle gray developer credit footer in Thmanyah font */}
        <footer className="pt-3 pb-2 text-center">
          <p className="font-sans-ar text-[12px] font-medium text-[#8E95A5] dark:text-[#6E7382]">
            تم التطوير من قبل <span dir="ltr">Afnan Al Mutairi</span>
          </p>
        </footer>
      </div>

      {/* Scroll Wheel Time Picker Sheet — Morning (Daffodil #FFAF22) */}
      <TimePickerSheet
        open={editingTime === 'morning'}
        title="موعد رقية الصباح"
        value={settings.morningReminderTime}
        accentVariant="morning"
        onClose={() => setEditingTime(null)}
        onSave={(val) => onUpdateSettings({ morningReminderTime: val })}
      />

      {/* Scroll Wheel Time Picker Sheet — Evening (Lavender #C49EE8) */}
      <TimePickerSheet
        open={editingTime === 'evening'}
        title="موعد رقية المساء"
        value={settings.eveningReminderTime}
        accentVariant="evening"
        onClose={() => setEditingTime(null)}
        onSave={(val) => onUpdateSettings({ eveningReminderTime: val })}
      />
    </div>
  );
};
