import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <section className="space-y-2">
      {/* Slate Blue (#8F9ECE) */}
      <h2 className="text-xs font-bold px-4 text-[#5264A0] dark:text-[#A4B3E0]">
        التثبيت
      </h2>
      <div className="rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-full bg-[#8F9ECE]/18 dark:bg-[#8F9ECE]/22 text-[#5264A0] dark:text-[#A4B3E0] flex items-center justify-center shrink-0">
            <Download className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#5264A0] dark:text-[#A4B3E0]">
              تثبيت التطبيق على جهازك
            </p>
            <p className="text-xs mt-0.5 text-[var(--text-secondary)]">
              إضافة إلى الشاشة الرئيسية للوصول السريع
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={isInstallable ? install : () => setShowIOSGuide(true)}
          className="min-h-[40px] px-5 rounded-full bg-[#8F9ECE]/18 dark:bg-[#8F9ECE]/24 text-[#5264A0] dark:text-[#A4B3E0] text-xs font-bold whitespace-nowrap active:scale-95 transition-transform cursor-pointer shrink-0"
        >
          تثبيت
        </button>
      </div>

      {showIOSGuide && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/45 backdrop-blur-sm p-5"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 space-y-4 text-right"
          >
            <h3 className="font-display text-xl font-bold text-[#5264A0] dark:text-[#A4B3E0]">
              تثبيت التطبيق على iPhone / iPad
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              1. اضغط على زر <strong className="text-[var(--text-primary)]">المشاركة</strong> في شريط متصفح Safari.<br />
              2. اختر <strong className="text-[var(--text-primary)]">إضافة إلى الصفحة الرئيسية</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-11 rounded-full bg-[#5264A0] dark:bg-[#8F9ECE] text-white dark:text-[#151D38] text-sm font-bold cursor-pointer active:scale-[0.98] transition-transform"
            >
              تم
            </button>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
};
