import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Lock,
  Mail,
  LogIn,
  Eye,
  EyeOff,
  Building2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import {
  clearSupabaseCredentials,
  getSavedSupabaseCredentials,
  getSupabase,
  hasCustomSupabaseOverride,
  isSupabaseConfigured,
  testSupabaseConnectionLive,
  SupabaseLiveTestResult,
} from '../lib/supabase';
import { loginWithIdentifier } from '../services/workspaceApi';
import { SUPABASE_SQL_SCHEMA } from '../utils/sqlSchema';

export type UserRole = 'admin' | 'viewer';

interface LoginGateProps {
  onSuccess: () => void;
  onStartOnboarding: (mode: 'create' | 'claim_legacy') => void;
  isLoggingOut?: boolean;
  onLogoutComplete?: () => void;
  externalError?: string;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  onSuccess,
  onStartOnboarding,
  isLoggingOut,
  onLogoutComplete,
  externalError,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(externalError || '');
  const [isAccessGranted, setIsAccessGranted] = useState(false);

  const [checkingLive, setCheckingLive] = useState(false);
  const [liveStatus, setLiveStatus] = useState<SupabaseLiveTestResult | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [sqlCopyError, setSqlCopyError] = useState('');

  useEffect(() => {
    if (externalError) setError(externalError);
  }, [externalError]);

  useEffect(() => {
    if (isLoggingOut) {
      const timer = setTimeout(() => {
        if (onLogoutComplete) onLogoutComplete();
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [isLoggingOut, onLogoutComplete]);

  const runBackgroundCheck = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLiveStatus(null);
      return;
    }
    const { url, key } = getSavedSupabaseCredentials();
    setCheckingLive(true);
    try {
      const res = await testSupabaseConnectionLive(url, key);
      setLiveStatus(res);
    } catch {
      setLiveStatus(null);
    } finally {
      setCheckingLive(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggingOut && !isAccessGranted) {
      runBackgroundCheck();
    }
  }, [isLoggingOut, isAccessGranted, runBackgroundCheck]);

  const handleStartNewCompany = () => {
    if (!isSupabaseConfigured()) {
      setError('اتصال به پایگاه‌داده برقرار نیست.');
      return;
    }
    if (liveStatus && !liveStatus.connectionOk) {
      setError('در حال حاضر امکان برقراری ارتباط با پایگاه‌داده وجود ندارد.');
      return;
    }
    onStartOnboarding('create');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError('لطفاً ایمیل و رمز عبور خود را وارد کنید.');
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setError('اتصال به پایگاه‌داده برقرار نیست.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await loginWithIdentifier(cleanId, password);
      setIsAccessGranted(true);
      setTimeout(() => {
        onSuccess();
      }, 650);
    } catch (err: any) {
      setError(err?.message || 'خطا در احراز هویت. لطفاً اطلاعات ورود را بررسی کنید.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopySql = async () => {
    setSqlCopyError('');
    try {
      await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 3000);
      return;
    } catch {
      // Fallback for iOS Safari / embedded iframe clipboard restrictions
      try {
        const textarea = document.createElement('textarea');
        textarea.value = SUPABASE_SQL_SCHEMA;
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        textarea.style.left = '-9999px';
        textarea.setAttribute('readonly', '');
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (ok) {
          setCopiedSql(true);
          setTimeout(() => setCopiedSql(false), 3000);
          return;
        }
      } catch {
        // fall through
      }
      setSqlCopyError('کپی خودکار انجام نشد؛ لطفاً دوباره امتحان کنید.');
    }
  };

  const handleResetToDefaultConnection = () => {
    clearSupabaseCredentials();
    setError('');
    runBackgroundCheck();
  };

  const hasUnclaimedLegacy = Boolean(liveStatus?.hasUnclaimedLegacyCompany);
  const legacyCompanyName = liveStatus?.legacyCompanyName || '';
  const isConnectedToSupabase = Boolean(liveStatus?.connectionOk);
  const isConnectionError = Boolean(liveStatus && !liveStatus.connectionOk);
  const needsSchemaInstall = Boolean(liveStatus && liveStatus.connectionOk && !liveStatus.schemaReady);
  const savedCreds = getSavedSupabaseCredentials();
  const projectRefMatch = savedCreds.url.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
  const sqlEditorUrl = projectRefMatch
    ? `https://supabase.com/dashboard/project/${projectRefMatch[1]}/sql/new`
    : 'https://supabase.com/dashboard/project/_/sql/new';
  const showResetOverrideBtn = isConnectionError && hasCustomSupabaseOverride();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-clip p-3 sm:p-6 pt-safe pb-safe bg-[#0b1d33] select-none text-[#17201B] dark:text-slate-100 font-vazir dir-rtl">
      {/* Animated customs port scene */}
      <img
        src={`${import.meta.env.BASE_URL}customs-scene.svg`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover object-bottom"
      />
      <div className="relative z-10 w-full max-w-[480px] my-auto space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="ios-glass-card p-6 sm:p-8 border border-[#D7E2DC] dark:border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.85)] space-y-6 relative"
        >
          {/* Minimal Supabase Connection Indicator Light Only (No Text) */}
          <div className="absolute top-5 left-5 flex items-center justify-center">
            {isConnectedToSupabase ? (
              <span
                className="relative flex h-2.5 w-2.5"
                role="status"
                aria-label="متصل به Supabase"
                title="متصل"
              >
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              </span>
            ) : checkingLive ? (
              <span
                className="relative flex h-2.5 w-2.5"
                role="status"
                aria-label="در حال بررسی اتصال"
              >
                <span className="animate-pulse inline-flex rounded-full h-2.5 w-2.5 bg-amber-400/80" />
              </span>
            ) : isConnectionError ? (
              <span
                className="relative flex h-2.5 w-2.5"
                role="status"
                aria-label="قطع اتصال"
              >
                <span className="inline-flex rounded-full h-2.5 w-2.5 bg-rose-500/90" />
              </span>
            ) : null}
          </div>

          {/* Brand Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-cyan-400/45 bg-white dark:bg-[#17201C] shadow-lg shadow-cyan-500/15 flex items-center justify-center">
              <img
                src="pwa-192x192.png"
                alt="لوگوی مدیریت کارهای گمرک"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="font-lalezar text-2xl sm:text-3xl text-[#17201B] dark:text-slate-100 tracking-wide">
                مدیریت کارهای گمرک
              </h1>
            </div>
          </div>

          {isLoggingOut ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 text-teal-600 dark:text-cyan-400 animate-spin" />
              <p className="text-sm font-bold text-[#222E28] dark:text-slate-200">در حال خروج امن از فضای کاری...</p>
            </div>
          ) : isAccessGranted ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="font-lalezar text-xl text-emerald-700 dark:text-emerald-300">ورود تایید شد</p>
              <p className="text-xs text-[#5D6E64] dark:text-slate-400">در حال بارگذاری فضای کاری شرکت شما...</p>
            </div>
          ) : (
            <>
              {/* Stale Custom Override Recovery Callout */}
              {showResetOverrideBtn && (
                <div className="rounded-2xl bg-rose-500/12 border border-rose-400/40 p-4 space-y-2.5">
                  <p className="text-xs font-bold text-rose-800 dark:text-rose-200 leading-relaxed">
                    مرورگر شما هنوز به آدرس قدیمی سوپابیس متصل است. برای اتصال به دیتابیس جدید دکمه زیر را بزنید:
                  </p>
                  <button
                    type="button"
                    onClick={handleResetToDefaultConnection}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>اتصال به سوپابیس جدید</span>
                  </button>
                </div>
              )}

              {/* One-Tap Database Schema Setup Callout (Visible ONLY until SQL is run once) */}
              {needsSchemaInstall && (
                <div className="rounded-2xl bg-cyan-500/12 border border-cyan-500/40 p-4 space-y-3">
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-teal-900 dark:text-cyan-200">
                      گام آخر راه‌اندازی دیتابیس جدید
                    </p>
                    <p className="text-[#3B4B42] dark:text-slate-300 leading-relaxed">
                      دکمه کپی را بزنید، در صفحه SQL Editor سوپابیس Paste کنید و دکمه سبز Run را بزنید.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl ios-glass-btn-cyan text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiedSql ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>کد SQL کپی شد!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>کپی کد SQL</span>
                      </>
                    )}
                  </button>

                  {sqlCopyError && (
                    <p className="text-[11px] text-rose-700 dark:text-rose-300">{sqlCopyError}</p>
                  )}

                  <div className="flex gap-2">
                    <a
                      href={sqlEditorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>باز کردن SQL Editor</span>
                    </a>
                    <button
                      type="button"
                      onClick={runBackgroundCheck}
                      disabled={checkingLive}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-white/80 dark:bg-white/10 border border-[#D7E2DC] dark:border-white/15 text-[#17201B] dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingLive ? 'animate-spin' : ''}`} />
                      <span>تست مجدد</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Unclaimed Legacy Company Migration Callout */}
              {hasUnclaimedLegacy && (
                <div className="rounded-2xl bg-amber-500/12 border border-amber-400/40 p-4 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-amber-800 dark:text-amber-200">
                        داده‌های قبلی سامانه شناسایی شد
                      </p>
                      <p className="text-[#3B4B42] dark:text-slate-300 leading-relaxed">
                        سوابق موجود به فضای کاری «{legacyCompanyName || 'شرکت اولیه'}» منتقل شده‌اند. برای حفظ و دسترسی به تمام اسناد قبلی، حساب مالک شرکت را تکمیل کنید.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartOnboarding('claim_legacy')}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl ios-glass-btn-primary text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>تکمیل راه‌اندازی و ثبت مالک شرکت قبلی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#3B4B42] dark:text-slate-300">
                    ایمیل
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5D6E64] dark:text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (error) setError('');
                      }}
                      autoComplete="email"
                      placeholder="name@company.com"
                      dir="ltr"
                      className="w-full min-h-[46px] pr-10 pl-3.5 py-2.5 rounded-xl glass-input text-sm text-left outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#3B4B42] dark:text-slate-300">
                    رمز عبور
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5D6E64] dark:text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      dir="ltr"
                      className="w-full min-h-[46px] pr-10 pl-11 py-2.5 rounded-xl glass-input text-sm text-left outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5D6E64] dark:text-slate-400 hover:text-[#17201B] dark:hover:text-slate-200 cursor-pointer"
                      aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl ios-glass-btn-cyan text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ورود...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>ورود به فضای کاری</span>
                    </>
                  )}
                </button>
              </form>

              {liveStatus && !liveStatus.registrationClosed && (
                <>
                {/* Divider */}
                <div className="relative py-1">
                  <div className="h-px bg-[#E9F1EC] dark:bg-white/10" />
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-3 bg-white dark:bg-[#17201C] text-[11px] text-[#5D6E64] dark:text-slate-400 whitespace-nowrap">
                    شرکت جدید هستید؟
                  </span>
                </div>

                {/* Register New Company CTA */}
                <button
                  type="button"
                  onClick={handleStartNewCompany}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-cyan-400/35 text-teal-800 dark:text-cyan-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-teal-600 dark:text-cyan-400 shrink-0" />
                  <span>ثبت شرکت جدید و راه‌اندازی فضای کاری</span>
                </button>
                </>
              )}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
};
