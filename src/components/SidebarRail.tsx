import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutGrid,
  PackageCheck,
  Truck,
  BarChart3,
  FileSignature,
  Sun,
  Moon,
  Bell,
  ClipboardList,
  Building2,
  ShieldCheck,
  CloudCheck,
  CloudOff,
  RefreshCw,
  PieChart,
  LogOut,
  ArrowLeftRight,
} from 'lucide-react';
import { fa } from '../utils/jalali';
import { isSupabaseConfigured } from '../lib/supabase';
import { getCompanyWorkspaceMeta } from '../utils/companyWorkspaces';
import type { CompanyProfile, MainTabType } from '../types';
import type { UITheme } from '../hooks/useTheme';

interface SidebarRailProps {
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
  theme: UITheme;
  onToggleTheme: () => void;
  company?: CompanyProfile | null;
  canViewEntry: boolean;
  canViewExit: boolean;
  canViewReports: boolean;
  canViewLetters: boolean;
  entryCount: number;
  exitCount: number;
  unreadNotificationsCount?: number;
  pendingTasksCount?: number;
  overdueTasksCount?: number;
  onOpenNotifications?: () => void;
  onOpenDailyTasks?: () => void;
  onOpenCompanySettings?: () => void;
  onOpenSecurityCenter?: () => void;
  onOpenSummaryModal?: () => void;
  onOpenCloudDb?: () => void;
  onOpenCompanySelector?: () => void;
  isCloudSyncing?: boolean;
  onLogout: () => void;
}

export const SidebarRail: React.FC<SidebarRailProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  company,
  canViewEntry,
  canViewExit,
  canViewReports,
  canViewLetters,
  entryCount,
  exitCount,
  unreadNotificationsCount = 0,
  pendingTasksCount = 0,
  overdueTasksCount = 0,
  onOpenNotifications,
  onOpenDailyTasks,
  onOpenCompanySettings,
  onOpenSecurityCenter,
  onOpenSummaryModal,
  onOpenCloudDb,
  onOpenCompanySelector,
  isCloudSyncing = false,
  onLogout,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const railRef = useRef<HTMLElement | null>(null);

  const isCloud = isSupabaseConfigured();
  const companyMeta = getCompanyWorkspaceMeta(company?.name);
  const isMelamine = companyMeta.kind === 'melamine';
  const totalAlerts = unreadNotificationsCount + overdueTasksCount;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (railRef.current && !railRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const navItems: Array<{
    id: MainTabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    {
      id: 'dashboard',
      label: 'داشبورد',
      icon: LayoutGrid,
    },
  ];

  if (canViewEntry) {
    navItems.push({
      id: 'entry',
      label: 'ورود کالا',
      icon: PackageCheck,
      count: entryCount,
    });
  }
  if (canViewExit) {
    navItems.push({
      id: 'exit',
      label: 'خروج کالا',
      icon: Truck,
      count: exitCount,
    });
  }
  if (canViewReports) {
    navItems.push({
      id: 'reports',
      label: 'گزارش‌ها',
      icon: BarChart3,
    });
  }
  if (canViewLetters) {
    navItems.push({
      id: 'letters',
      label: 'نامه‌ها',
      icon: FileSignature,
    });
  }

  const runAndClose = (fn?: () => void) => {
    if (!fn) return;
    setIsOpen(false);
    fn();
  };

  return (
    <aside
      ref={railRef}
      aria-label="ناوبری اصلی سامانه"
      className="hidden md:flex fixed top-2.5 right-3.5 z-40 w-[62px] flex-col items-center py-2 px-1.5 rounded-[24px] bg-white/95 dark:bg-[#17201C]/95 border border-[#E2E9E5] dark:border-white/10 shadow-[0_12px_36px_-14px_rgba(20,32,26,0.18)] dark:shadow-[0_16px_40px_-14px_rgba(0,0,0,0.72)] backdrop-blur-md select-none print:hidden"
    >
      {/* Top Floating Logo Trigger (Click to Unfurl / Collapse Downward) */}
      <div className="relative group w-full flex justify-center">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'بستن منوی سامانه' : 'باز کردن منوی سامانه'}
          className={`relative w-10 h-10 rounded-2xl overflow-hidden bg-[#1F2723] dark:bg-[#24322B] border-2 shadow-sm flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer shrink-0 ${
            isMelamine
              ? 'border-teal-400/65'
              : 'border-emerald-500/45'
          }`}
        >
          <img
            src={company?.logoUrl || 'pwa-192x192.png'}
            alt={company?.name || 'لوگو'}
            className="w-full h-full object-cover"
          />
        </button>

        {totalAlerts > 0 && !isOpen && (
          <span className="pointer-events-none absolute -top-1 -left-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono tabular-nums font-bold flex items-center justify-center shadow-sm">
            {fa(totalAlerts)}
          </span>
        )}

        <div className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] dark:bg-[#24322C] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
          {isOpen ? 'بستن منو' : 'باز کردن منو'}
        </div>
      </div>

      {/* Unfurling Slim Vertical Icon Rail (Compact Height ~580px Total — Fits 100% Without Zooming) */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="vertical-rail-body"
            initial={{ opacity: 0, y: -8, scaleY: 0.92 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -8, scaleY: 0.92 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'top center' }}
            className="w-full flex flex-col items-center"
          >
            <div className="w-7 h-px bg-[#E2E9E5] dark:bg-white/10 my-1.5" />

            {/* Primary Nav Icons */}
            <nav className="flex flex-col items-center gap-1 w-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <div key={item.id} className="relative group w-full flex justify-center">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => runAndClose(() => onSelectTab(item.id))}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={item.label}
                      className={`relative w-9 h-9 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'text-white dark:text-[#071F17]'
                          : 'text-[#5A6B62] dark:text-[#96A89E] hover:text-[#17201B] dark:hover:text-white hover:bg-[#EDF3EF] dark:hover:bg-white/8'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebarRailActivePill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-[#1F2723] dark:bg-[#34D399] shadow-[0_6px_16px_-6px_rgba(31,39,35,0.45)] dark:shadow-[0_6px_16px_-6px_rgba(52,211,153,0.45)]"
                        />
                      )}
                      <Icon className="relative z-10 w-[18px] h-[18px]" />
                    </motion.button>

                    {/* Crisp Hover Tooltip (RTL Left Side of Rail) */}
                    <div className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-3 py-1.5 rounded-xl bg-[#1F2723] dark:bg-[#24322C] text-white text-xs font-semibold whitespace-nowrap shadow-lg flex items-center gap-2">
                      <span>{item.label}</span>
                      {typeof item.count === 'number' && (
                        <span className="text-[11px] text-emerald-300 font-mono tabular-nums">
                          {fa(item.count)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </nav>

            <div className="w-7 h-px bg-[#E2E9E5] dark:bg-white/10 my-1.5" />

            {/* Compact Bottom Utility Dock */}
            <div className="flex flex-col items-center gap-0.5 w-full">
              {/* Theme Switcher */}
              <div className="relative group w-full flex justify-center">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={onToggleTheme}
                  aria-label={theme === 'light' ? 'تغییر به حالت تاریک' : 'تغییر به حالت روشن'}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#4B5B52] dark:text-[#B0BEB6] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white transition-colors cursor-pointer"
                >
                  {theme === 'light' ? (
                    <Moon className="w-4 h-4" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-300" />
                  )}
                </motion.button>
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                  {theme === 'light' ? 'حالت تاریک' : 'حالت روشن'}
                </div>
              </div>

              {/* Daily Tasks */}
              {onOpenDailyTasks && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenDailyTasks)}
                    aria-label="کارهای روزانه"
                    className="relative w-8 h-8 rounded-xl flex items-center justify-center text-[#4B5B52] dark:text-[#B0BEB6] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ClipboardList className="w-4 h-4" />
                    {(pendingTasksCount > 0 || overdueTasksCount > 0) && (
                      <span
                        className={`absolute -top-0.5 -left-0.5 min-w-[15px] h-[15px] px-0.5 rounded-full text-[9px] font-mono tabular-nums font-bold flex items-center justify-center ${
                          overdueTasksCount > 0
                            ? 'bg-rose-600 text-white'
                            : 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#052017]'
                        }`}
                      >
                        {fa(pendingTasksCount)}
                      </span>
                    )}
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    کارهای روزانه
                  </div>
                </div>
              )}

              {/* Notifications */}
              {onOpenNotifications && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenNotifications)}
                    aria-label="اعلان‌ها"
                    className="relative w-8 h-8 rounded-xl flex items-center justify-center text-[#4B5B52] dark:text-[#B0BEB6] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute -top-0.5 -left-0.5 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-600 text-white text-[9px] font-mono tabular-nums font-bold flex items-center justify-center">
                        {fa(unreadNotificationsCount)}
                      </span>
                    )}
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    مرکز اعلان‌ها
                  </div>
                </div>
              )}

              {/* Commodity Summary */}
              {onOpenSummaryModal && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenSummaryModal)}
                    aria-label="آمار تفکیکی کالاها"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#4B5B52] dark:text-[#B0BEB6] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <PieChart className="w-4 h-4" />
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    آمار تفکیکی کالاها
                  </div>
                </div>
              )}

              {/* Switch Workspace */}
              {onOpenCompanySelector && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenCompanySelector)}
                    aria-label="تغییر میزکار"
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      isMelamine
                        ? 'text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/15'
                        : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
                    }`}
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    تغییر میزکار
                  </div>
                </div>
              )}

              {/* Company Settings */}
              {onOpenCompanySettings && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenCompanySettings)}
                    aria-label="تنظیمات شرکت"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#4B5B52] dark:text-[#B0BEB6] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Building2 className="w-4 h-4" />
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    تنظیمات شرکت و اعضا
                  </div>
                </div>
              )}

              {/* Security Center */}
              {onOpenSecurityCenter && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenSecurityCenter)}
                    aria-label="مرکز امنیت"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#4B5B52] dark:text-[#B0BEB6] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    امنیت و گزارش فعالیت
                  </div>
                </div>
              )}

              {/* Cloud Sync */}
              {onOpenCloudDb && (
                <div className="relative group w-full flex justify-center">
                  <button
                    type="button"
                    onClick={() => runAndClose(onOpenCloudDb)}
                    aria-label="دیتابیس ابری"
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      !isCloud
                        ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                        : isCloudSyncing
                          ? 'text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15'
                          : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
                    }`}
                  >
                    {!isCloud ? (
                      <CloudOff className="w-4 h-4" />
                    ) : isCloudSyncing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <CloudCheck className="w-4 h-4" />
                    )}
                  </button>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F2723] text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                    {isCloud ? 'همگام‌سازی ابری متصل' : 'حالت آفلاین'}
                  </div>
                </div>
              )}

              {/* Logout */}
              <div className="relative group w-full flex justify-center pt-0.5">
                <button
                  type="button"
                  onClick={() => runAndClose(onLogout)}
                  aria-label="خروج از سامانه"
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold whitespace-nowrap shadow-md">
                  خروج از حساب
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
};
