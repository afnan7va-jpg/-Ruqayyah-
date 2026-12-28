import React from 'react';
import { Compass, Settings } from 'lucide-react';
import { AppView } from '../types/app';

interface BottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeView,
  onNavigate,
}) => {
  const isHomeActive =
    activeView === 'home' ||
    activeView === 'library' ||
    activeView === 'favorites' ||
    activeView === 'history' ||
    activeView === 'reminders';

  const items: {
    id: AppView;
    label: string;
    icon: React.ReactNode;
    active: boolean;
  }[] = [
    {
      id: 'home',
      label: 'الرئيسية',
      icon: (
        <img
          src="/flower-icon.png"
          alt=""
          aria-hidden="true"
          className={`w-[26px] h-[26px] object-contain transition-all duration-200 ${
            isHomeActive
              ? 'opacity-100 scale-105'
              : 'opacity-65 scale-95'
          }`}
        />
      ),
      active: isHomeActive,
    },
    {
      id: 'guidance',
      label: 'الإرشادات',
      icon: <Compass className="w-[22px] h-[22px]" strokeWidth={activeView === 'guidance' ? 2.2 : 1.7} />,
      active: activeView === 'guidance',
    },
    {
      id: 'settings',
      label: 'الإعدادات',
      icon: <Settings className="w-[22px] h-[22px]" strokeWidth={activeView === 'settings' ? 2.2 : 1.7} />,
      active: activeView === 'settings',
    },
  ];

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 left-0 right-0 z-40 ios-glass-bar pb-safe"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-3 items-center h-[60px] px-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors cursor-pointer ${
              item.active
                ? 'text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] font-normal hover:text-[var(--text-primary)]'
            }`}
          >
            {item.icon}
            <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};
