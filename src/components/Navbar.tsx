import React, { useState, useEffect } from 'react';
import {
  Building2,
  ArrowLeftRight,
  Sun,
  Moon,
  Bell,
  ClipboardList,
  Plus,
  UserCheck,
  Crown,
} from 'lucide-react';
import { toJalali, WDN, JMONTHS, fa, pad2 } from '../utils/jalali';
import {
  getCompanyWorkspaceMeta,
  sortCompanyMemberships,
} from '../utils/companyWorkspaces';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  CompanyMember,
  CompanyProfile,
  MainTabType,
  WorkspaceMembershipSummary,
} from '../types';
import type { UITheme } from '../hooks/useTheme';

interface NavbarProps {
  activeTab: MainTabType;
  theme: UITheme;
  onToggleTheme: () => void;
  onLogout: () => void;
  onClearAllData?: () => void;
  onOpenCloudDb?: () => void;
  onManualSync?: () => void;
  onOpenSummaryModal?: () => void;
  onOpenSecurityCenter?: () => void;
  onOpenCompanySettings?: () => void;
  onOpenNotifications?: () => void;
  onOpenDailyTasks?: () => void;
  onQuickCreateEntry?: () => void;
  onQuickCreateExit?: () => void;
  unreadNotificationsCount?: number;
  pendingTasksCount?: number;
  overdueTasksCount?: number;
  company?: CompanyProfile | null;
  member?: CompanyMember | null;
  roleName?: string;
  allMemberships?: WorkspaceMembershipSummary[];
  onSwitchCompany?: (companyId: string) => void;
  onOpenCompanySelector?: () => void;
  lastCloudSyncTime?: Date | null;
  isCloudSyncing?: boolean;
}

const TAB_TITLES: Record<MainTabType, string> = {
  dashboard: 'داشبورد مدیریت گمرک',
  entry: 'ورود کالا و تجمیع',
  exit: 'خروج کالا و ترخیص ۹۰/۱۰',
  reports: 'گزارش‌های تحلیلی',
  letters: 'آرشیو تصاویر نامه‌ها',
  tools: 'ابزارها و تنظیمات',
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  theme,
  onToggleTheme,
  onOpenNotifications,
  onOpenDailyTasks,
  onQuickCreateEntry,
  onQuickCreateExit,
  unreadNotificationsCount = 0,
  pendingTasksCount = 0,
  overdueTasksCount = 0,
  company,
  member,
  allMemberships = [],
  onSwitchCompany,
  onOpenCompanySelector,
}) => {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [shortDateStr, setShortDateStr] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const j = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
      setDateStr(`${WDN[now.getDay()]} ${fa(j.jd)} ${JMONTHS[j.jm - 1]} ${fa(j.jy)}`);
      setShortDateStr(`${fa(j.jd)} ${JMONTHS[j.jm - 1]}`);
      setTimeStr(fa(`${pad2(now.getHours())}:${pad2(now.getMinutes())}`));
    };
    tick();
    const interval = setInterval(tick, 15000);
    return () => clearInterval(interval);
  }, []);

  const displayTitle = company?.name || 'مدیریت کارهای گمرک';
  const sectionLabel = TAB_TITLES[activeTab] || 'داشبورد';
  const companyMeta = getCompanyWorkspaceMeta(company?.name);
  const isMelamine = companyMeta.kind === 'melamine';
  const activeMemberships = React.useMemo(
    () =>
      sortCompanyMemberships(allMemberships).filter(
        (m) => m.status === 'active' || m.companyId === company?.id
      ),
    [allMemberships, company?.id]
  );

  const primaryAction =
    activeTab === 'exit' && onQuickCreateExit
      ? { label: 'ثبت کوتاژ خروجی جدید', onClick: onQuickCreateExit }
      : onQuickCreateEntry
        ? { label: 'ثبت کوتاژ ورودی جدید', onClick: onQuickCreateEntry }
        : null;

  return (
    <header className="sticky top-0 z-30 pt-safe-header bg-[#F2F5F3]/90 dark:bg-[#0E1412]/90 backdrop-blur-md border-b border-[#E2E9E5] dark:border-white/8 select-none print:hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-[56px] md:h-[68px] flex items-center justify-between gap-3 sm:gap-4">
        {/* Zone 1: Brand / Active Workspace Breadcrumb */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            className={`md:hidden w-8 h-8 rounded-xl overflow-hidden bg-[#1F2723] border shrink-0 flex items-center justify-center ${
              isMelamine ? 'border-teal-400/50' : 'border-emerald-500/35'
            }`}
          >
            <img
              src={company?.logoUrl || 'pwa-192x192.png'}
              alt={`لوگوی ${displayTitle}`}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isMelamine
                  ? 'bg-teal-500 dark:bg-teal-400'
                  : 'bg-emerald-600 dark:bg-emerald-400'
              }`}
            />
            <h1 className="text-[14px] sm:text-[17px] font-bold text-[#17201B] dark:text-[#EEF3F0] whitespace-nowrap truncate">
              {displayTitle}
            </h1>
            <span aria-hidden="true" className="hidden lg:inline text-[#9EB0A6] dark:text-white/25">
              /
            </span>
            <span className="hidden lg:inline text-sm font-medium text-[#4B5B52] dark:text-[#96A89E] whitespace-nowrap truncate">
              {sectionLabel}
            </span>
          </div>
        </div>

        {/* Zone 2: Clean Date & Time Metadata (Unboxed Typography) */}
        <div className="hidden xl:flex items-center gap-2.5 text-xs text-[#4B5B52] dark:text-[#96A89E] whitespace-nowrap shrink-0">
          <span>{dateStr}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#17201B] dark:text-emerald-300 tabular-nums">
            {timeStr}
          </span>
        </div>

        {/* Zone 3: Company Switcher, Primary Action & Compact Utilities */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {activeMemberships.length > 1 && onSwitchCompany && company && (
            <div
              className={`hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl border bg-white dark:bg-[#17201C] text-[#17201B] dark:text-[#EEF3F0] ${
                isMelamine
                  ? 'border-teal-500/35 dark:border-teal-400/30'
                  : 'border-[#DCE5E0] dark:border-white/12'
              }`}
            >
              <Building2
                className={`w-3.5 h-3.5 shrink-0 ${
                  isMelamine
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              />
              <select
                value={company.id}
                onChange={(e) => onSwitchCompany(e.target.value)}
                className="bg-transparent font-semibold outline-none cursor-pointer text-xs max-w-[215px]"
                title="تغییر سریع شرکت فعال"
                aria-label="تغییر سریع شرکت فعال"
              >
                {activeMemberships.map((ms) => (
                  <option
                    key={ms.companyId}
                    value={ms.companyId}
                    className="bg-white dark:bg-[#17201C] text-[#17201B] dark:text-white"
                  >
                    {ms.companyName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onOpenCompanySelector && activeMemberships.length > 1 && (
            <button
              type="button"
              onClick={onOpenCompanySelector}
              title="بازگشت به صفحه انتخاب شرکت"
              aria-label="تغییر شرکت"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-white dark:bg-[#17201C] border border-[#DCE5E0] dark:border-white/12 hover:border-emerald-500/40 text-[#17201B] dark:text-[#EEF3F0] text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeftRight
                className={`w-3.5 h-3.5 shrink-0 ${
                  isMelamine
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              />
              <span className="hidden sm:inline">تغییر شرکت</span>
            </button>
          )}

          <div className="hidden 2xl:flex items-center gap-1.5 text-xs text-[#4B5B52] dark:text-[#B0BEB6] px-2 py-1.5">
            {member?.isOwner ? (
              <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span className="font-semibold text-[#17201B] dark:text-[#EEF3F0] whitespace-nowrap max-w-[140px] truncate">
              {member?.fullName || 'کاربر'}
            </span>
          </div>

          <PWAInstallButton />

          {/* Mobile Quick Theme + Date */}
          <div className="flex md:hidden items-center gap-1.5">
            <span className="hidden xs:inline text-[11px] font-medium text-[#5A6B62] dark:text-[#96A89E] tabular-nums whitespace-nowrap">
              {shortDateStr}
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'حالت تاریک' : 'حالت روشن'}
              className="w-9 h-9 rounded-xl bg-white dark:bg-[#17201C] border border-[#E2E9E5] dark:border-white/10 flex items-center justify-center text-[#17201B] dark:text-[#EEF3F0] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-300" />}
            </button>
          </div>

          {/* Mobile/Tablet Quick Notifications & Tasks if sidebar hidden */}
          {onOpenDailyTasks && (
            <button
              type="button"
              onClick={onOpenDailyTasks}
              aria-label="کارهای روزانه"
              className="md:hidden relative w-9 h-9 rounded-xl bg-white dark:bg-[#17201C] border border-[#E2E9E5] dark:border-white/10 flex items-center justify-center text-[#17201B] dark:text-[#EEF3F0] cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" />
              {(pendingTasksCount > 0 || overdueTasksCount > 0) && (
                <span className={`absolute -top-1 -left-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${overdueTasksCount > 0 ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
                  {fa(pendingTasksCount)}
                </span>
              )}
            </button>
          )}
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="اعلان‌ها"
              className="md:hidden relative w-9 h-9 rounded-xl bg-white dark:bg-[#17201C] border border-[#E2E9E5] dark:border-white/10 flex items-center justify-center text-[#17201B] dark:text-[#EEF3F0] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono font-bold flex items-center justify-center">
                  {fa(unreadNotificationsCount)}
                </span>
              )}
            </button>
          )}

          {/* Single Primary CTA (Desktop) */}
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F2723] hover:bg-[#2A3630] dark:bg-[#34D399] dark:hover:bg-[#2CC48D] text-white dark:text-[#062017] text-xs font-bold transition-all duration-150 active:scale-[0.98] shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{primaryAction.label}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
