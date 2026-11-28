import React from 'react';
import {
  LayoutGrid,
  PackageCheck,
  Truck,
  BarChart3,
  FileSignature,
  SlidersHorizontal,
} from 'lucide-react';
import { fa } from '../utils/jalali';
import { MainTabType } from '../types';

interface MobileBottomNavProps {
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
  toolsAlertCount?: number;
  hasSecurityWarning?: boolean;
  canViewEntry: boolean;
  canViewExit: boolean;
  canViewReports: boolean;
  canViewLetters: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  toolsAlertCount = 0,
  hasSecurityWarning = false,
  canViewEntry,
  canViewExit,
  canViewReports,
  canViewLetters,
}) => {
  const items: Array<{
    id: MainTabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
    warningDot?: boolean;
  }> = [
    {
      id: 'dashboard',
      label: 'داشبورد',
      icon: LayoutGrid,
    },
  ];

  if (canViewEntry) {
    items.push({
      id: 'entry',
      label: 'ورود',
      icon: PackageCheck,
    });
  }
  if (canViewExit) {
    items.push({
      id: 'exit',
      label: 'خروج',
      icon: Truck,
    });
  }
  if (canViewReports) {
    items.push({
      id: 'reports',
      label: 'گزارش',
      icon: BarChart3,
    });
  }
  if (canViewLetters) {
    items.push({
      id: 'letters',
      label: 'نامه‌ها',
      icon: FileSignature,
    });
  }

  items.push({
    id: 'tools',
    label: 'ابزارها',
    icon: SlidersHorizontal,
    badgeCount: toolsAlertCount > 0 ? toolsAlertCount : undefined,
    warningDot: toolsAlertCount === 0 && hasSecurityWarning,
  });

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="ناوبری اصلی موبایل"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#141C18]/95 backdrop-blur-md border-t border-[#E2E9E5] dark:border-white/10 pb-safe-bar shadow-[0_-8px_24px_rgba(20,32,26,0.08)] dark:shadow-[0_-8px_24px_rgba(0,0,0,0.6)] select-none print:hidden"
    >
      <div
        className="grid items-stretch max-w-lg mx-auto"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[54px] pt-2 pb-1.5 px-1 flex flex-col items-center justify-center gap-1 transition-colors duration-150 active:scale-95 cursor-pointer ${
                isActive
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : 'text-[#6A7B72] dark:text-[#8E9F95] hover:text-[#17201B] dark:hover:text-white'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 w-7 h-[2.5px] rounded-full transition-opacity duration-150 ${
                  isActive ? 'bg-[#10B981] dark:bg-[#34D399] opacity-100' : 'opacity-0'
                }`}
              />

              <span className="relative flex items-center justify-center w-6 h-6">
                <Icon className="w-[19px] h-[19px]" />
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span className="absolute -top-1.5 -left-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono tabular-nums font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#141C18]">
                    {item.badgeCount > 99 ? '+۹۹' : fa(item.badgeCount)}
                  </span>
                )}
                {item.warningDot && (
                  <span className="absolute -top-0.5 -left-0.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#141C18]" />
                )}
              </span>

              <span
                className={`text-[10.5px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
