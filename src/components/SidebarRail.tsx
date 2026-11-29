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
  const closeTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isCloud = isSupabaseConfigured();
  const companyMeta = getCompanyWorkspaceMeta(company?.name);
  const isMelamine = companyMeta.kind === 'melamine';

  const totalAlerts = unreadNotificationsCount + overdueTasksCount;

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleOpen = () => {
    clearCloseTimer();
    setIsOpen(true);
  };

  const handleScheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 180);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      clearCloseTimer();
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
      ref={containerRef}
      aria-label="منوی شناور سامانه"
      onMouseEnter={handleOpen}
      onMouseLeave={handleScheduleClose}
      className="hidden md:block fixed top-2.5 right-3.5 z-40 select-none print:hidden"
    >
      {/* Collapsed Floating Logo Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        onFocus={handleOpen}
        aria-expanded={isOpen}
        aria-label="باز کردن منوی سامانه"
        title={company?.name || 'منوی سامانه'}
        className={`relative w-12 h-12 rounded-2xl overflow-visible bg-white/95 dark:bg-[#17201C]/95 border-2 shadow-[0_10px_28px_-10px_rgba(20,32,26,0.22)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.7)] flex items-center justify-center transition-transform duration-150 hover:scale-[1.04] active:scale-95 cursor-pointer ${
          isMelamine
            ? 'border-teal-500/55 dark:border-teal-400/55'
            : 'border-emerald-600/45 dark:border-emerald-400/50'
        }`}
      >
        <span className="w-10 h-10 rounded-xl overflow-hidden bg-[#1F2723] dark:bg-[#24322B] flex items-center justify-center">
          <img
            src={company?.logoUrl || 'pwa-192x192.png'}
            alt={company?.name || 'لوگوی سامانه'}
            className="w-full h-full object-cover"
          />
        </span>

        {totalAlerts > 0 && !isOpen && (
          <span className="absolute -top-1.5 -left-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center shadow-sm">
            {fa(totalAlerts)}
          </span>
        )}
      </button>

      {/* Hover / Focus Expanded Compact Floating Navigation Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'top right' }}
            className="absolute top-12 right-0 pt-2 w-[264px]"
          >
            <div className="max-h-[calc(100dvh-76px)] overflow-y-auto rounded-[24px] bg-white/98 dark:bg-[#151E1A]/98 border border-[#DCE5E0] dark:border-white/12 shadow-[0_22px_50px_-14px_rgba(16,28,22,0.24)] dark:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.78)] backdrop-blur-xl p-3 space-y-2.5">
            {/* Active Workspace Header */}
            <div className="flex items-center gap-2.5 px-2 pb-2 border-b border-[#E8EFEA] dark:border-white/8">
              <div
                className={`w-9 h-9 rounded-xl overflow-hidden bg-[#1F2723] border shrink-0 flex items-center justify-center ${
                  isMelamine ? 'border-teal-400/50' : 'border-emerald-500/40'
                }`}
              >
                <img
                  src={company?.logoUrl || 'pwa-192x192.png'}
                  alt={company?.name || 'لوگو'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#17201B] dark:text-[#EEF3F0] truncate">
                  {company?.name || 'مدیریت کارهای گمرک'}
                </p>
                <p className="text-[11px] text-[#5A6B62] dark:text-[#96A89E] truncate">
                  منوی دسترسی سریع
                </p>
              </div>
            </div>

            {/* Primary Navigation Links */}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => runAndClose(() => onSelectTab(item.id))}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full h-10 px-3 rounded-xl flex items-center justify-between gap-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1F2723] text-white dark:bg-[#34D399] dark:text-[#052017] shadow-sm'
                        : 'text-[#394A41] dark:text-[#C5D4CC] hover:bg-[#EDF3EF] dark:hover:bg-white/8 hover:text-[#17201B] dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-[17px] h-[17px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          isActive
                            ? 'text-emerald-300 dark:text-[#052017]/80'
                            : 'text-[#65776D] dark:text-[#8FA298]'
                        }`}
                      >
                        {fa(item.count)}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Compact 2-Column Utility Tools Grid (Fits 100% on Every Laptop Height) */}
            <div className="pt-2 border-t border-[#E8EFEA] dark:border-white/8 grid grid-cols-2 gap-1.5">
              {onOpenDailyTasks && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenDailyTasks)}
                  className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <ClipboardList className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate">کارها</span>
                  </span>
                  {(pendingTasksCount > 0 || overdueTasksCount > 0) && (
                    <span
                      className={`text-[10px] font-mono tabular-nums font-bold ${
                        overdueTasksCount > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {fa(pendingTasksCount)}
                    </span>
                  )}
                </button>
              )}

              {onOpenNotifications && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenNotifications)}
                  className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Bell className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span className="truncate">اعلان‌ها</span>
                  </span>
                  {unreadNotificationsCount > 0 && (
                    <span className="text-[10px] font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                      {fa(unreadNotificationsCount)}
                    </span>
                  )}
                </button>
              )}

              {onOpenCompanySelector && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenCompanySelector)}
                  className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeftRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isMelamine
                        ? 'text-teal-600 dark:text-teal-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                  <span className="truncate">تغییر میزکار</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 shrink-0 text-slate-600" />
                    <span className="truncate">حالت تاریک</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                    <span className="truncate">حالت روشن</span>
                  </>
                )}
              </button>

              {onOpenSummaryModal && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenSummaryModal)}
                  className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PieChart className="w-3.5 h-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  <span className="truncate">آمار کالاها</span>
                </button>
              )}

              {onOpenCompanySettings && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenCompanySettings)}
                  className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span className="truncate">تنظیمات</span>
                </button>
              )}

              {onOpenSecurityCenter && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenSecurityCenter)}
                  className="h-9 px-2.5 rounded-xl bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-[#2E3E36] dark:text-[#CEDBD4] text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate">مرکز امنیت</span>
                </button>
              )}

              {onOpenCloudDb && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenCloudDb)}
                  className={`h-9 px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    !isCloud
                      ? 'bg-rose-50 dark:bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      : isCloudSyncing
                        ? 'bg-amber-50 dark:bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        : 'bg-[#F5F8F6] dark:bg-white/[0.04] hover:bg-[#E7F0EB] dark:hover:bg-white/10 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {!isCloud ? (
                    <CloudOff className="w-3.5 h-3.5 shrink-0" />
                  ) : isCloudSyncing ? (
                    <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
                  ) : (
                    <CloudCheck className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {!isCloud ? 'حالت آفلاین' : isCloudSyncing ? 'همگام‌سازی' : 'دیتابیس ابری'}
                  </span>
                </button>
              )}
            </div>

            {/* Sign Out Row */}
            <div className="pt-2 border-t border-[#E8EFEA] dark:border-white/8">
              <button
                type="button"
                onClick={() => runAndClose(onLogout)}
                className="w-full h-9 px-3 rounded-xl bg-rose-50/90 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>خروج از حساب</span>
              </button>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
};
