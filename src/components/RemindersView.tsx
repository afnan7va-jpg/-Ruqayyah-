import React, { useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react';
import type { User } from 'firebase/auth';
import { UserSettings } from '../types/app';
import { PushNotificationRow } from './PushNotificationRow';
import { formatArabicTime12, TimePickerSheet } from './ScrollTimePicker';

interface RemindersViewProps {
  user?: User | null;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onBack: () => void;
}

export const RemindersView: React.FC<RemindersViewProps> = ({
  user = null,
  settings,
  onUpdateSettings,
  onBack,
}) => {
  const [editingTime, setEditingTime] = useState<'morning' | 'evening' | null>(null);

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
        <h1 className="font-display text-[32px] font-bold leading-tight text-[#C83559] dark:text-[#F07592]">
          التنبيهات اليومية
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          اختر مواعيد تذكير رقية الصباح والمساء بالتمرير.
        </p>
      </header>

      <section className="rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 sm:px-5 py-1">
        {/* Daily Reminder — Dragonfruit (#E14C70) */}
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#E14C70]/12 dark:bg-[#E14C70]/20 text-[#C83559] dark:text-[#F07592] flex items-center justify-center shrink-0">
              <Bell className="w-[18px] h-[18px]" />
            </span>
            <div>
              <p className="text-[15px] font-semibold text-[#C83559] dark:text-[#F07592]">
                تفعيل التنبيه اليومي
              </p>
              <p className="text-xs mt-0.5 text-[var(--text-secondary)]">
                تذكير يومي هادئ بمواعيد القراءة
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.dailyReminderEnabled}
            onClick={() =>
              onUpdateSettings({ dailyReminderEnabled: !settings.dailyReminderEnabled })
            }
            className={`w-[52px] h-[32px] rounded-full p-1 shrink-0 transition-colors duration-200 cursor-pointer ${
              settings.dailyReminderEnabled
                ? 'bg-[#E14C70]'
                : 'bg-[#EEF1F7] border border-[var(--border-subtle)] dark:bg-white/18 dark:border-transparent'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                settings.dailyReminderEnabled ? '-translate-x-[20px]' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Morning — Daffodil (#FFAF22) */}
        <button
          type="button"
          onClick={() => setEditingTime('morning')}
          className="w-full py-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 text-right cursor-pointer active:opacity-75 transition-opacity"
        >
          <div className="flex items-center gap-3">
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

        {/* Evening — Lavender (#C49EE8) */}
        <button
          type="button"
          onClick={() => setEditingTime('evening')}
          className="w-full py-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 text-right cursor-pointer active:opacity-75 transition-opacity"
        >
          <div className="flex items-center gap-3">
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
      </section>

      <TimePickerSheet
        open={editingTime === 'morning'}
        title="موعد رقية الصباح"
        value={settings.morningReminderTime}
        accentVariant="morning"
        onClose={() => setEditingTime(null)}
        onSave={(val) => onUpdateSettings({ morningReminderTime: val })}
      />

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
