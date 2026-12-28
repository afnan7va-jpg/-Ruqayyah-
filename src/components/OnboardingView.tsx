import React, { useEffect, useState } from 'react';

interface OnboardingViewProps {
  onContinue: () => void;
}

const APP_LOGO = '/flower-icon.png';

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onContinue }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 1800);

    const doneTimer = window.setTimeout(() => {
      onContinue();
    }, 2400);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onContinue]);

  return (
    <div
      className={`fixed inset-0 z-50 min-h-[100dvh] bg-[var(--bg-app)] flex flex-col items-center justify-between px-6 pt-safe pb-safe overflow-hidden transition-opacity duration-600 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="الرقية الشرعية"
    >
      {/* Top breathing spacer */}
      <div className="h-6 shrink-0" aria-hidden="true" />

      {/* Center: Flower logo + title in the exact blue hue of the flower */}
      <div className="flex flex-col items-center text-center gap-5 animate-calm-in">
        <img
          src={APP_LOGO}
          alt="شعار الرقية الشرعية"
          className="w-36 h-36 sm:w-44 sm:h-44 object-contain"
        />

        <h1 className="font-display text-[36px] sm:text-[42px] font-bold tracking-tight leading-tight text-transparent bg-clip-text bg-gradient-to-l from-[#3E76C7] via-[#5A97DC] to-[#7CB4E8] dark:from-[#8EC0F5] dark:via-[#A4CEF8] dark:to-[#C2E0FC]">
          الرقية الشرعية
        </h1>
      </div>

      {/* Bottom: Minimal credit in Thmanyah font */}
      <footer className="pb-6 text-center">
        <p className="font-sans-ar text-[12.5px] font-medium text-[#8E95A5] dark:text-[#787E8F]">
          تم التطوير من قبل <span dir="ltr">Afnan Al Mutairi</span>
        </p>
      </footer>
    </div>
  );
};
