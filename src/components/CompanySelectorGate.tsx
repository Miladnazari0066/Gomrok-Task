import React from 'react';
import { motion } from 'motion/react';
import {
  Building2,
  Layers,
  Grid2x2,
  ArrowLeft,
  ShieldCheck,
  Sun,
  Moon,
  LogOut,
  Crown,
  UserCheck,
  Lock,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type { WorkspaceMembershipSummary } from '../types';
import type { UITheme } from '../hooks/useTheme';
import {
  getCompanyWorkspaceMeta,
  sortCompanyMemberships,
} from '../utils/companyWorkspaces';

interface CompanySelectorGateProps {
  memberships: WorkspaceMembershipSummary[];
  userName: string;
  userEmail?: string;
  theme: UITheme;
  onToggleTheme: () => void;
  onSelectCompany: (companyId: string) => void;
  onLogout: () => void;
  selectingCompanyId?: string | null;
  notice?: string;
}

export const CompanySelectorGate: React.FC<CompanySelectorGateProps> = ({
  memberships,
  userName,
  userEmail,
  theme,
  onToggleTheme,
  onSelectCompany,
  onLogout,
  selectingCompanyId = null,
  notice = '',
}) => {
  const orderedMemberships = React.useMemo(
    () => sortCompanyMemberships(memberships),
    [memberships]
  );

  const isBusy = Boolean(selectingCompanyId);

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#EEF3F0] dark:bg-[#0D1311] text-[#17201B] dark:text-[#EEF3F0] font-vazir dir-rtl relative overflow-x-clip px-4 sm:px-6 py-5 sm:py-8"
    >
      {/* Subtle Ambient Background Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 right-[-10%] w-[420px] h-[420px] rounded-full bg-emerald-400/12 dark:bg-emerald-500/8 blur-3xl" />
        <div className="absolute -bottom-32 left-[-10%] w-[420px] h-[420px] rounded-full bg-teal-400/12 dark:bg-teal-500/8 blur-3xl" />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-[980px] mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#1F2723] dark:bg-[#1E2B25] border border-emerald-500/25 flex items-center justify-center shrink-0 shadow-sm">
            <Building2 className="w-5 h-5 text-[#34D399]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold text-[#17201B] dark:text-[#EEF3F0] truncate">
              خوش آمدید، {userName || 'کاربر گرامی'}
            </p>
            {userEmail && (
              <p
                className="text-[11px] text-[#5A6B62] dark:text-[#96A89E] font-mono truncate"
                dir="ltr"
              >
                {userEmail}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'تغییر به حالت تاریک' : 'تغییر به حالت روشن'}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#17201C] border border-[#DCE5E0] dark:border-white/10 flex items-center justify-center text-[#3D4E45] dark:text-[#C4D3CB] hover:bg-[#F5F9F7] dark:hover:bg-[#1E2A25] transition-colors cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-white dark:bg-[#17201C] border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">خروج از حساب</span>
          </button>
        </div>
      </header>

      {/* Main Selection Canvas */}
      <main className="relative z-10 w-full max-w-[980px] mx-auto my-auto py-8 sm:py-10 space-y-7">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-2.5 max-w-xl mx-auto"
        >
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17201B] dark:text-[#F4F8F6] tracking-tight">
            انتخاب پنل شرکت
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5B52] dark:text-[#96A89E] leading-relaxed">
            لطفاً مشخص کنید قصد کار در پنل کدام شرکت را دارید. تمامی اسناد ورود، تجمیع‌ها، خروج‌ها و تنظیمات هر شرکت به‌صورت کاملاً مجزا نگهداری می‌شوند.
          </p>
        </motion.div>

        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto px-4 py-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-center gap-2 text-center"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{notice}</span>
          </motion.div>
        )}

        {/* Company Cards Grid */}
        <div
          className={`grid grid-cols-1 ${
            orderedMemberships.length >= 2 ? 'md:grid-cols-2' : 'max-w-lg mx-auto'
          } gap-5 sm:gap-6`}
        >
          {orderedMemberships.map((ms, index) => {
            const meta = getCompanyWorkspaceMeta(ms.companyName);
            const isDisabled = ms.status === 'disabled';
            const isSelectingThis = selectingCompanyId === ms.companyId;
            const isMelamine = meta.kind === 'melamine';

            const accentIconBg = isMelamine
              ? 'bg-teal-600/12 dark:bg-teal-400/15 border-teal-500/30 text-teal-700 dark:text-teal-300'
              : 'bg-emerald-600/12 dark:bg-emerald-400/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300';

            const accentDivider = isMelamine
              ? 'bg-gradient-to-l from-teal-500/60 via-cyan-500/35 to-transparent'
              : 'bg-gradient-to-l from-emerald-500/60 via-green-500/35 to-transparent';

            const accentCta = isMelamine
              ? 'bg-[#0F4C5C] group-hover:bg-[#0D3E4B] dark:bg-teal-400 dark:group-hover:bg-teal-300 text-white dark:text-[#04232A]'
              : 'bg-[#1F2723] group-hover:bg-[#2B3731] dark:bg-[#34D399] dark:group-hover:bg-[#2CC48D] text-white dark:text-[#052017]';

            const accentTag = isMelamine
              ? 'text-teal-800 dark:text-teal-300 bg-teal-500/12 border-teal-500/25'
              : 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/25';

            return (
              <motion.button
                key={ms.companyId}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={!isDisabled && !isBusy ? { y: -4 } : undefined}
                whileTap={!isDisabled && !isBusy ? { scale: 0.985 } : undefined}
                disabled={isDisabled || isBusy}
                onClick={() => onSelectCompany(ms.companyId)}
                className={`group relative text-right rounded-[28px] p-6 sm:p-7 bg-white dark:bg-[#17201C] border transition-all duration-200 shadow-[0_14px_38px_-18px_rgba(20,32,26,0.16)] dark:shadow-[0_18px_44px_-16px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col justify-between gap-6 ${
                  isDisabled
                    ? 'opacity-60 border-[#DCE5E0] dark:border-white/10 cursor-not-allowed'
                    : isSelectingThis
                      ? 'border-emerald-500 ring-2 ring-emerald-500/25 cursor-wait'
                      : 'border-[#DCE5E0] dark:border-white/10 hover:border-emerald-500/45 dark:hover:border-emerald-400/40 cursor-pointer'
                }`}
              >
                {/* Top Accent Bar */}
                <div className={`absolute top-0 right-0 left-0 h-1 ${accentDivider}`} />

                <div className="space-y-4">
                  {/* Card Top Row: Emblem + Division Tag */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${accentIconBg}`}
                    >
                      {isMelamine ? (
                        <Grid2x2 className="w-7 h-7" />
                      ) : (
                        <Layers className="w-7 h-7" />
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-[11px] font-bold ${accentTag}`}
                    >
                      {isDisabled ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>دسترسی غیرفعال</span>
                        </>
                      ) : (
                        <span>واحد {meta.divisionLabel}</span>
                      )}
                    </span>
                  </div>

                  {/* Company Name & Description */}
                  <div className="space-y-1.5">
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#17201B] dark:text-[#F4F8F6] leading-snug">
                      {ms.companyName}
                    </h2>
                    <p className="text-xs text-[#55675D] dark:text-[#98AAA0] leading-relaxed">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>

                {/* Footer Row: User Role + Enter Button */}
                <div className="pt-4 border-t border-[#E6EEE9] dark:border-white/8 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#4B5B52] dark:text-[#A4B5AC] min-w-0">
                    {ms.isOwner ? (
                      <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate font-medium">
                      نقش شما: <strong className="text-[#17201B] dark:text-[#EEF3F0]">{ms.roleName || 'عضو'}</strong>
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                      isDisabled
                        ? 'bg-[#E6EEE9] dark:bg-white/10 text-[#65776D] dark:text-slate-400'
                        : accentCta
                    }`}
                  >
                    {isSelectingThis ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>در حال ورود...</span>
                      </>
                    ) : isDisabled ? (
                      <span>مسدود</span>
                    ) : (
                      <>
                        <span>ورود به پنل</span>
                        <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                      </>
                    )}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </main>

      {/* Bottom Isolation Assurance Strip */}
      <footer className="relative z-10 w-full max-w-[980px] mx-auto pt-4 flex items-center justify-center">
        <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs text-[#55675D] dark:text-[#8EA096] text-center">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            اطلاعات هر شرکت به‌صورت ۱۰۰٪ مجزا ذخیره می‌شود و در هر لحظه می‌توانید از داخل پنل شرکت فعال را تغییر دهید.
          </span>
        </div>
      </footer>
    </div>
  );
};
