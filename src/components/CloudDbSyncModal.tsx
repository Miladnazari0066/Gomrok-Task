import React, { useState } from 'react';
import {
  Cloud,
  CloudCheck,
  CloudOff,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  Key,
  Globe,
  X,
  FileCode,
  Copy,
  Check,
  Clock,
  HardDrive,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Activity,
} from 'lucide-react';
import {
  getSavedSupabaseCredentials,
  hasCustomSupabaseOverride,
  saveSupabaseCredentialsDetailed,
  clearSupabaseCredentials,
  isSupabaseConfigured,
  testSupabaseConnectionLive,
  SupabaseLiveTestResult,
} from '../lib/supabase';
import {
  fetchAllDataFromCloud,
  fetchCustomsLettersCloud,
  migrateLocalDataToCloud,
  saveCustomsLetterCloud,
  AllAppData,
} from '../services/db';
import { SUPABASE_SQL_SCHEMA } from '../utils/sqlSchema';
import { fa, pad2, toJalali, WDN, JMONTHS } from '../utils/jalali';
import { CustomsLetter } from '../types';
import { parseBackupForRestore } from '../utils/backup';

interface CloudDbSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId?: string;
  companyName?: string;
  enableImport?: boolean;
  enableExport?: boolean;
  localData?: AllAppData;
  lastCloudSyncTime?: Date | null;
  onSyncComplete?: (cloudData: AllAppData) => void;
  onDataReload?: (cloudData: AllAppData) => void;
  addToast?: (msg: string, type: 'ok' | 'err') => void;
}

export const CloudDbSyncModal: React.FC<CloudDbSyncModalProps> = ({
  isOpen,
  onClose,
  companyId,
  companyName,
  enableImport = true,
  enableExport = true,
  localData,
  lastCloudSyncTime,
  onSyncComplete,
  onDataReload,
  addToast,
}) => {
  const credentials = getSavedSupabaseCredentials();
  const [urlInput, setUrlInput] = useState<string>(credentials.url);
  const [keyInput, setKeyInput] = useState<string>(credentials.key);
  const [loading, setLoading] = useState<boolean>(false);
  const [testing, setTesting] = useState<boolean>(false);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);
  const [tableMissing, setTableMissing] = useState<boolean>(false);
  const [liveTestResult, setLiveTestResult] = useState<SupabaseLiveTestResult | null>(null);
  const [hasCustomOverride, setHasCustomOverride] = useState<boolean>(() => hasCustomSupabaseOverride());
  const [activeTab, setActiveTab] = useState<'connection' | 'backup' | 'sql'>('connection');
  const [pendingRestore, setPendingRestore] = useState<{
    data: AllAppData;
    letters: CustomsLetter[];
    fileName: string;
    includesLetters: boolean;
    hasCompanyScope: boolean;
  } | null>(null);

  if (!isOpen) return null;

  const isConfigured = isSupabaseConfigured();

  const safeLocalData: AllAppData = {
    docs: localData?.docs || [],
    batches: localData?.batches || [],
    exits: localData?.exits || [],
    labRecords: localData?.labRecords || [],
    physicalExits: localData?.physicalExits || [],
    dailyTasks: localData?.dailyTasks || [],
    notificationStates: localData?.notificationStates || [],
    importers: localData?.importers || [],
    carriers: localData?.carriers || [],
    goodsList: localData?.goodsList || [],
    brands: localData?.brands || [],
  };

  const notify = (msg: string, type: 'ok' | 'err') => {
    if (addToast) addToast(msg, type);
  };

  const triggerSyncComplete = (cloudData: AllAppData) => {
    if (onSyncComplete) onSyncComplete(cloudData);
    if (onDataReload) onDataReload(cloudData);
  };

  const formatTimestamp = (d: Date | null | undefined) => {
    if (!d) return 'هنوز ذخیره نشده است';
    const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const datePart = `${WDN[d.getDay()]} ${fa(j.jd)} ${JMONTHS[j.jm - 1]} ${fa(j.jy)}`;
    const timePart = fa(`${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`);
    return `${timePart} — ${datePart}`;
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    notify('اسکریپت SQL ساخت جداول کپی شد', 'ok');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleSaveConnection = async () => {
    if (!urlInput.trim() || !keyInput.trim()) {
      notify('لطفاً آدرس پروژه Supabase (Project URL) و کلید عمومی Publishable / Anon Key را وارد کنید', 'err');
      return;
    }

    setTesting(true);
    setTableMissing(false);
    const saved = saveSupabaseCredentialsDetailed(urlInput, keyInput);

    if (!saved.ok) {
      setTesting(false);
      notify(saved.error || 'آدرس پروژه یا کلید عمومی معتبر نیست', 'err');
      return;
    }

    const normalizedUrl = saved.normalizedUrl || urlInput.trim();
    const normalizedKey = saved.normalizedKey || keyInput.trim();
    setUrlInput(normalizedUrl);
    setKeyInput(normalizedKey);
    setHasCustomOverride(hasCustomSupabaseOverride());

    const liveRes = await testSupabaseConnectionLive(normalizedUrl, normalizedKey);
    setLiveTestResult(liveRes);
    if (!liveRes.connectionOk) {
      setTesting(false);
      notify(liveRes.steps.connection.message, 'err');
      return;
    }
    if (!liveRes.schemaReady) {
      setTesting(false);
      setTableMissing(true);
      notify('اتصال برقرار شد اما اسکریپت SQL چندشرکتی (v5.1) هنوز اجرا نشده است. از تب اسکریپت SQL کد را کپی و اجرا کنید.', 'err');
      return;
    }

    if (!companyId) {
      setTesting(false);
      notify('اتصال امن به Supabase برقرار شد. جهت همگام‌سازی ابتدا وارد فضای کاری شرکت شوید.', 'ok');
      return;
    }

    try {
      const data = await fetchAllDataFromCloud({ companyId, enableImport, enableExport });
      setTesting(false);
      notify('اتصال به دیتابیس ابری Supabase برقرار شد', 'ok');
      if (data) {
        triggerSyncComplete(data);
      }
    } catch (err: any) {
      setTesting(false);
      if (err?.code === 'PGRST205' || err?.isTableMissing) {
        setTableMissing(true);
        notify('اتصال برقرار شد اما جداول در Supabase ایجاد نشده‌اند. اسکریپت SQL را اجرا کنید.', 'err');
      } else if (err?.isNetworkError || err?.code === 'NETWORK_ERROR') {
        notify('عدم امکان برقراری ارتباط با سرور ابری Supabase (بررسی وضعیت اینترنت، تحریم‌شکن یا درستی آدرس پروژه)', 'err');
      } else {
        notify(`خطا در برقراری ارتباط: ${err.message || 'نامشخص'}`, 'err');
      }
    }
  };

  const handleRunLiveDiagnostic = async () => {
    setTesting(true);
    setTableMissing(false);
    try {
      const liveRes = await testSupabaseConnectionLive(urlInput, keyInput);
      setLiveTestResult(liveRes);
      if (!liveRes.connectionOk) {
        notify(liveRes.steps.connection.message, 'err');
      } else if (!liveRes.schemaReady) {
        setTableMissing(true);
        notify('اتصال سالم است، اما اسکریپت SQL چندشرکتی (v5.1) نیاز به اجرا دارد.', 'err');
      } else {
        notify('تست زنده اتصال Supabase با موفقیت تایید شد.', 'ok');
      }
    } finally {
      setTesting(false);
    }
  };

  const handleResetToDefault = async () => {
    clearSupabaseCredentials();
    const fallback = getSavedSupabaseCredentials();
    setUrlInput(fallback.url);
    setKeyInput(fallback.key);
    setHasCustomOverride(false);
    setTableMissing(false);
    setLiveTestResult(null);
    notify(
      fallback.url
        ? 'اتصال به تنظیمات پیش‌فرض پروژه بازنشانی شد'
        : 'اطلاعات اتصال ابری پاک‌سازی شد',
      'ok'
    );
  };

  const handleFetchLatest = async () => {
    if (!companyId) {
      notify('فضای کاری شرکت فعال نیست', 'err');
      return;
    }
    setLoading(true);
    setTableMissing(false);
    try {
      const cloudData = await fetchAllDataFromCloud({
        companyId,
        enableImport,
        enableExport,
        requireCompleteRead: true,
      });
      setLoading(false);
      if (cloudData) {
        triggerSyncComplete(cloudData);
        notify('آخرین داده‌ها با موفقیت دریافت شدند', 'ok');
      } else {
        notify('دیتابیس ابری متصل نیست', 'err');
      }
    } catch (err: any) {
      setLoading(false);
      if (err?.code === 'PGRST205' || err?.isTableMissing) {
        setTableMissing(true);
        notify('جداول هنوز در Supabase ساخته نشده‌اند', 'err');
      } else if (err?.isNetworkError || err?.code === 'NETWORK_ERROR') {
        notify('عدم دسترسی به سرور Supabase — داده‌های آفلاین شما بدون تغییر حفظ شده‌اند', 'err');
      } else {
        notify(`خطا در دریافت داده‌ها: ${err.message || 'مشکل در شبکه'}`, 'err');
      }
    }
  };

  const handleManualPushCloud = async () => {
    if (!isConfigured || !companyId) {
      notify('ابتدا دیتابیس ابری و فضای کاری شرکت را متصل کنید', 'err');
      return;
    }

    setLoading(true);
    try {
      await migrateLocalDataToCloud(safeLocalData, { companyId, enableImport, enableExport });
      setLoading(false);
      notify('تمام داده‌های محلی با موفقیت به دیتابیس ابری منتقل گردیدند', 'ok');
    } catch (err: any) {
      setLoading(false);
      if (err?.isNetworkError || err?.code === 'NETWORK_ERROR') {
        notify('عدم برقراری ارتباط با سرور Supabase. داده‌ها به شکل محلی در مرورگر شما امن ذخیره هستند.', 'err');
      } else {
        notify(`خطا در ذخیره داده‌ها: ${err.message || 'مشکل در شبکه'}`, 'err');
      }
    }
  };

  const handleExportBackup = async () => {
    setLoading(true);
    try {
      let exportData: AllAppData = safeLocalData;
      let customsLetters: CustomsLetter[] = [];

      if (companyId) {
        const lettersKey = `gm_t_${companyId}_customs_letters`;
        try {
          const cachedLetters = JSON.parse(localStorage.getItem(lettersKey) || '[]');
          if (Array.isArray(cachedLetters)) customsLetters = cachedLetters;
        } catch {
          throw new Error('خواندن نامه‌های ذخیره‌شده برای پشتیبان‌گیری ممکن نشد.');
        }

        if (isConfigured) {
          const cloudData = await fetchAllDataFromCloud({ companyId, enableImport, enableExport });
          if (!cloudData) throw new Error('دریافت اطلاعات شرکت از Supabase ممکن نشد.');
          exportData = cloudData;
          customsLetters = await fetchCustomsLettersCloud(companyId);
        }
      }

      const backupObj = {
        app: 'CustomsTerminal',
        version: '5.0',
        exportedAt: new Date().toISOString(),
        companyId: companyId || null,
        companyName: companyName || '',
        data: { ...exportData, customsLetters },
      };
      const blob = new Blob([JSON.stringify(backupObj, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const objectUrl = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', objectUrl);
      downloadAnchor.setAttribute(
        'download',
        `customs_terminal_backup_${companyId || 'local'}_${new Date().toISOString().slice(0, 10)}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      notify('فایل پشتیبان شرکت دانلود شد. فایل را در محل امن نگهداری کنید.', 'ok');
    } catch (err: any) {
      notify(`دانلود پشتیبان انجام نشد: ${err?.message || 'خطای نامشخص'}`, 'err');
    } finally {
      setLoading(false);
    }
  };

  const handleImportBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      notify('حجم فایل پشتیبان بیشتر از حد مجاز ۵۰ مگابایت است.', 'err');
      e.target.value = '';
      return;
    }
    if (!companyId) {
      notify('برای بازیابی، ابتدا باید وارد فضای کاری یک شرکت شوید.', 'err');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target?.result as string;
        const parsed = JSON.parse(text);
        let currentLetters: CustomsLetter[];
        try {
          const cached = JSON.parse(
            localStorage.getItem(`gm_t_${companyId}_customs_letters`) || '[]'
          );
          currentLetters = Array.isArray(cached) ? cached : [];
        } catch {
          throw new Error('خواندن نامه‌های فعلی شرکت ممکن نشد؛ بازیابی متوقف شد.');
        }
        const restore = parseBackupForRestore(parsed, companyId, currentLetters);
        setPendingRestore({
          data: restore.data,
          letters: restore.letters,
          fileName: file.name,
          includesLetters: restore.includesLetters,
          hasCompanyScope: restore.hasCompanyScope,
        });
      } catch (err: any) {
        notify(`خطا در ایمپورت فایل پشتیبان: ${err.message || 'فایل نامعتبر است'}`, 'err');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || !companyId) return;
    setLoading(true);
    try {
      const lettersKey = `gm_t_${companyId}_customs_letters`;
      localStorage.setItem(lettersKey, JSON.stringify(pendingRestore.letters));
      triggerSyncComplete(pendingRestore.data);

      if (isConfigured) {
        await migrateLocalDataToCloud(pendingRestore.data, { companyId, enableImport, enableExport });
        for (const letter of pendingRestore.letters) {
          await saveCustomsLetterCloud(letter, companyId);
        }
      }

      setPendingRestore(null);
      notify(
        isConfigured
          ? 'اطلاعات پشتیبان به‌صورت ادغامی بازیابی شد؛ داده‌های دیگر حذف نشدند.'
          : 'اطلاعات پشتیبان روی این دستگاه بازیابی شد. برای ارسال به Supabase، ابتدا اتصال را برقرار کنید.',
        'ok'
      );
    } catch (err: any) {
      notify(`بازیابی کامل نشد: ${err?.message || 'بخشی از داده‌ها ممکن است ذخیره نشده باشند.'}`, 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop sm:p-4 bg-black/75 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl rounded-3xl ios-glass-modal border border-[#CFDCD5] dark:border-white/20 shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90dvh]"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E2E9E5] dark:border-white/10 flex items-center justify-between bg-white/[0.03] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500/25 to-blue-500/20 border border-cyan-400/40 flex items-center justify-center text-teal-700 dark:text-cyan-300 shadow-lg shadow-cyan-500/20 backdrop-blur-xl">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#17201B] dark:text-slate-100 flex items-center gap-2">
                مدیریت دیتابیس ابری و پشتیبان‌گیری
                {isConfigured ? (
                  <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-400/40 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    ذخیره‌سازی خودکار (هر ۲ ثانیه)
                  </span>
                ) : (
                  <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-400/40">
                    آفلاین (حافظه محلی)
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#5D6E64] dark:text-slate-400">
                همگام‌سازی ابری سریع، دانلود فایل پشتیبان کامل و ساخت اسکریپت SQL
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2.5 rounded-xl text-[#5D6E64] dark:text-slate-400 hover:text-[#17201B] dark:hover:text-slate-100 hover:bg-[#E4EEE8] dark:hover:bg-white/10 border border-[#E2E9E5] dark:border-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#E2E9E5] dark:border-white/10 bg-[#F7FAF8] dark:bg-[#111916]/40 px-6 gap-2 pt-2 backdrop-blur-md">
          <button
            onClick={() => setActiveTab('connection')}
            className={`px-4 py-3 text-xs font-bold rounded-t-2xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'connection'
                ? 'border-cyan-400 text-teal-800 dark:text-cyan-200 bg-[#E9F1EC] dark:bg-white/10 shadow-sm backdrop-blur-md'
                : 'border-transparent text-[#5D6E64] dark:text-slate-400 hover:text-[#17201B] dark:hover:text-slate-200'
            }`}
          >
            {isConfigured ? (
              <CloudCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            )}
            <span>اتصال و وضعیت ابری</span>
          </button>

          <button
            onClick={() => setActiveTab('backup')}
            className={`px-4 py-3 text-xs font-bold rounded-t-2xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'backup'
                ? 'border-cyan-400 text-teal-800 dark:text-cyan-200 bg-[#E9F1EC] dark:bg-white/10 shadow-sm backdrop-blur-md'
                : 'border-transparent text-[#5D6E64] dark:text-slate-400 hover:text-[#17201B] dark:hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-4 h-4 text-purple-400" />
            <span>پشتیبان‌گیری و بازیابی (JSON)</span>
          </button>

          <button
            onClick={() => setActiveTab('sql')}
            className={`px-4 py-3 text-xs font-bold rounded-t-2xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'sql'
                ? 'border-cyan-400 text-teal-800 dark:text-cyan-200 bg-[#E9F1EC] dark:bg-white/10 shadow-sm backdrop-blur-md'
                : 'border-transparent text-[#5D6E64] dark:text-slate-400 hover:text-[#17201B] dark:hover:text-slate-200'
            }`}
          >
            <FileCode className="w-4 h-4 text-sky-600 dark:text-blue-400" />
            <span>اسکریپت SQL جداول</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-[#222E28] dark:text-slate-200">
          {/* TAB 1: Connection & Auto Sync Status */}
          {activeTab === 'connection' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Last Auto-Save Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between ${
                  isConfigured
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isConfigured ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-[#3B4B42] dark:text-slate-300 block">آخرین زمان ذخیره‌سازی اطلاعات:</span>
                    <strong className="text-sm font-mono text-teal-700 dark:text-cyan-300">
                      {formatTimestamp(lastCloudSyncTime)}
                    </strong>
                  </div>
                </div>

                <div className="text-left text-xs">
                  {isConfigured ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold">
                      ذخیره خودکار ابری فعال
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      ذخیره‌سازی روی حافظه مرورگر
                    </span>
                  )}
                </div>
              </div>

              {/* Data Statistics Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center text-xs">
                <div className="bg-[#EDF3EF] dark:bg-[#1E2A25]/85 p-3 rounded-2xl border border-[#E9EFEA] dark:border-white/5 space-y-1">
                  <span className="text-[#5D6E64] dark:text-slate-400 text-[11px]">اسناد ورود:</span>
                  <b className="text-teal-700 dark:text-cyan-300 text-base block font-mono">{fa(safeLocalData.docs.length)}</b>
                </div>
                <div className="bg-[#EDF3EF] dark:bg-[#1E2A25]/85 p-3 rounded-2xl border border-[#E9EFEA] dark:border-white/5 space-y-1">
                  <span className="text-[#5D6E64] dark:text-slate-400 text-[11px]">اسناد خروج:</span>
                  <b className="text-emerald-700 dark:text-emerald-300 text-base block font-mono">{fa(safeLocalData.exits.length)}</b>
                </div>
                <div className="bg-[#EDF3EF] dark:bg-[#1E2A25]/85 p-3 rounded-2xl border border-[#E9EFEA] dark:border-white/5 space-y-1">
                  <span className="text-[#5D6E64] dark:text-slate-400 text-[11px]">کدهای تجمیع:</span>
                  <b className="text-amber-700 dark:text-amber-300 text-base block font-mono">{fa(safeLocalData.batches.length)}</b>
                </div>
                <div className="bg-[#EDF3EF] dark:bg-[#1E2A25]/85 p-3 rounded-2xl border border-[#E9EFEA] dark:border-white/5 space-y-1">
                  <span className="text-[#5D6E64] dark:text-slate-400 text-[11px]">آزمایشگاه:</span>
                  <b className="text-purple-700 dark:text-purple-300 text-base block font-mono">{fa(safeLocalData.labRecords.length)}</b>
                </div>
                <div className="bg-[#EDF3EF] dark:bg-[#1E2A25]/85 p-3 rounded-2xl border border-[#E9EFEA] dark:border-white/5 space-y-1">
                  <span className="text-[#5D6E64] dark:text-slate-400 text-[11px]">خروج فیزیکی:</span>
                  <b className="text-teal-300 text-base block font-mono">{fa(safeLocalData.physicalExits?.length || 0)}</b>
                </div>
                <div className="bg-[#EDF3EF] dark:bg-[#1E2A25]/85 p-3 rounded-2xl border border-[#E9EFEA] dark:border-white/5 space-y-1">
                  <span className="text-[#5D6E64] dark:text-slate-400 text-[11px]">کارهای روزانه:</span>
                  <b className="text-indigo-700 dark:text-indigo-300 text-base block font-mono">{fa(safeLocalData.dailyTasks?.length || 0)}</b>
                </div>
              </div>

              {/* Table Missing Warning */}
              {tableMissing && (
                <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>جداول Supabase هنوز ساخت‌یافته نیستند!</span>
                  </div>
                  <p>
                    اتصال برقرار است اما جداول اطلاعاتی یافت نشدند. به تب «اسکریپت SQL جداول» بروید و
                    کد آماده را در Supabase SQL Editor اجرا کنید.
                  </p>
                </div>
              )}

              {/* Credentials Form */}
              <div className="p-5 rounded-2xl bg-[#F2F6F4] dark:bg-[#1E2A25]/55 border border-[#E2E9E5] dark:border-white/10 space-y-4">
                <h3 className="text-xs font-bold text-[#222E28] dark:text-slate-200 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-teal-600 dark:text-cyan-400" />
                  تنظیمات اتصال به Supabase
                </h3>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[#5D6E64] dark:text-slate-400 mb-1 font-medium">Supabase Project URL:</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://xyzcompany.supabase.co"
                        className="w-full glass-input pr-9 pl-3 py-2.5 text-xs font-mono text-teal-700 dark:text-cyan-300"
                        dir="ltr"
                      />
                      <Globe className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#5D6E64] dark:text-slate-400 mb-1 font-medium">
                      Publishable Key (جدید) یا Anon Public Key:
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        value={keyInput}
                        onChange={(e) => setKeyInput(e.target.value)}
                        placeholder="sb_publishable_... یا eyJhbGciOi..."
                        className="w-full glass-input pr-9 pl-3 py-2.5 text-xs font-mono text-amber-700 dark:text-amber-300"
                        dir="ltr"
                      />
                      <Key className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveConnection}
                    disabled={testing}
                    className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-xs rounded-xl hover:from-cyan-400 hover:to-blue-500 transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {testing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <CloudCheck className="w-4 h-4" />
                    )}
                    <span>{isConfigured ? 'ذخیره و بروزرسانی اتصال' : 'اتصال به Supabase'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRunLiveDiagnostic}
                    disabled={testing}
                    className="px-4 py-2.5 bg-cyan-500/15 hover:bg-cyan-500/25 text-teal-800 dark:text-cyan-200 border border-cyan-400/35 font-bold text-xs rounded-xl transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Activity className="w-4 h-4" />
                    <span>تست زنده اتصال</span>
                  </button>

                  {isConfigured && (
                    <>
                      <button
                        type="button"
                        onClick={handleFetchLatest}
                        disabled={loading}
                        className="px-4 py-2.5 bg-[#E9F1EC] dark:bg-white/10 hover:bg-white/20 text-[#222E28] dark:text-slate-200 font-bold text-xs rounded-xl transition-all border border-[#E2E9E5] dark:border-white/10 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        <span>دریافت آخرین اطلاعات از ابر</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleManualPushCloud}
                        disabled={loading}
                        className="px-4 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 font-bold text-xs rounded-xl transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>ذخیره دستی سریع به ابر</span>
                      </button>

                      {hasCustomOverride && (
                        <button
                          type="button"
                          onClick={handleResetToDefault}
                          className="px-3 py-2.5 text-[#3B4B42] dark:text-slate-300 hover:text-[#17201B] dark:hover:text-white hover:bg-[#E4EEE8] dark:hover:bg-white/10 rounded-xl transition-colors text-xs mr-auto flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>بازگشت به پیش‌فرض</span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* Live 3-Stage Diagnostic Result inside Cloud DB panel */}
                {liveTestResult && (
                  <div className="pt-3 border-t border-[#E2E9E5] dark:border-white/10 space-y-2">
                    {[
                      liveTestResult.steps.connection,
                      liveTestResult.steps.authConfig,
                      liveTestResult.steps.schema,
                    ].map((step, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl p-3 border text-xs flex items-start gap-2 ${
                          step.status === 'ok'
                            ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-900 dark:text-emerald-100'
                            : step.status === 'warn'
                              ? 'bg-amber-500/10 border-amber-400/35 text-amber-900 dark:text-amber-100'
                              : step.status === 'error'
                                ? 'bg-rose-500/12 border-rose-500/40 text-rose-900 dark:text-rose-100'
                                : 'bg-white/[0.02] border-[#E2E9E5] dark:border-white/10 text-[#5D6E64] dark:text-slate-400'
                        }`}
                      >
                        {step.status === 'ok' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : step.status === 'warn' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold">{step.title}</p>
                          <p className="text-[11px] opacity-90 leading-relaxed">{step.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Backup & Restore */}
          {activeTab === 'backup' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-[#EDF3EF] dark:bg-[#1E2A25]/65 border border-[#E2E9E5] dark:border-white/10 space-y-2 text-xs">
                <h3 className="font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2 text-sm">
                  <HardDrive className="w-4 h-4" />
                  پشتیبان‌گیری کامل و بازیابی اطلاعات سامانه
                </h3>
                <p className="text-[#3B4B42] dark:text-slate-300">
                  پشتیبان فقط برای شرکت انتخاب‌شده ساخته می‌شود و نامه‌های گمرکی را هم دربرمی‌گیرد. بازیابی
                  پس از نمایش خلاصه و تأیید شما انجام می‌شود و داده‌های موجود در فضای ابری را حذف نمی‌کند.
                </p>
              </div>

              {pendingRestore && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-3 text-xs">
                  <div className="font-bold text-amber-800 dark:text-amber-200">
                    بررسی بازیابی فایل «{pendingRestore.fileName}»
                  </div>
                  <p className="text-[#3B4B42] dark:text-slate-300 leading-relaxed">
                    مقصد: «{companyName || 'شرکت فعلی'}». این فایل شامل {fa(pendingRestore.data.docs.length)} سند ورود،
                    {' '}{fa(pendingRestore.data.exits.length)} سند خروج، {fa(pendingRestore.data.batches.length)} تجمیع،
                    {' '}{fa(pendingRestore.data.dailyTasks?.length || 0)} کار روزانه و
                    {' '}{fa(pendingRestore.letters.length)} نامه گمرکی است.
                    {!pendingRestore.includesLetters && ' فایل قدیمی نامه‌های گمرکی را ندارد؛ نامه‌های فعلی دستگاه حفظ می‌شوند.'}
                    {!pendingRestore.hasCompanyScope && ' این فایل شناسه شرکت ندارد؛ مقصد را با دقت بررسی کنید.'}
                  </p>
                  <p className="font-semibold text-amber-800 dark:text-amber-200">
                    تأیید بازیابی، داده‌های محلی فعلی این دستگاه را با محتوای فایل جایگزین می‌کند؛ در فضای ابری فقط ادغام انجام می‌شود و ردیفی حذف نخواهد شد.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleConfirmRestore}
                      className="flex-1 rounded-xl bg-amber-500 px-4 py-2.5 font-bold text-slate-950 disabled:opacity-50"
                    >
                      {loading ? 'در حال بازیابی...' : 'تأیید و بازیابی'}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setPendingRestore(null)}
                      className="rounded-xl border border-white/15 px-4 py-2.5 font-semibold disabled:opacity-50"
                    >
                      انصراف
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Export Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-b from-purple-500/10 to-slate-800/80 border border-purple-500/30 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                      <DownloadCloud className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-sm text-purple-800 dark:text-purple-200">دانلود فایل بکاپ کامل (JSON)</h4>
                    <p className="text-xs text-[#5D6E64] dark:text-slate-400 leading-relaxed">
                      دانلود اطلاعات قابل‌دسترسی شرکت انتخاب‌شده، همراه با نامه‌های گمرکی، در یک فایل JSON.
                      اگر اتصال ابری فعال باشد، داده‌ها مستقیماً از Supabase خوانده می‌شوند.
                    </p>
                  </div>

                  <button
                    onClick={handleExportBackup}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <DownloadCloud className="w-4 h-4" />
                    <span>{loading ? 'در حال تهیه پشتیبان...' : 'دانلود فایل بکاپ کامل (JSON)'}</span>
                  </button>
                </div>

                {/* Import Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-b from-cyan-500/10 to-slate-800/80 border border-cyan-500/30 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-teal-600 dark:text-cyan-400 flex items-center justify-center">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-sm text-teal-800 dark:text-cyan-200">بازیابی و ایمپورت بکاپ</h4>
                    <p className="text-xs text-[#5D6E64] dark:text-slate-400 leading-relaxed">
                      بارگذاری فایل بکاپ قبلی جهت بازگردانی آنی تمام داده‌ها به سامانه و دیتابیس ابری.
                    </p>
                  </div>

                  <label className="w-full py-3 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer text-center">
                    <UploadCloud className="w-4 h-4" />
                    <span>انتخاب فایل بکاپ (JSON) جهت بازیابی</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportBackupFile}
                      disabled={loading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SQL Script Setup */}
          {activeTab === 'sql' && (
            <div className="space-y-4 animate-in fade-in duration-200 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[#222E28] dark:text-slate-200 text-sm">اسکریپت کد ساخت جداول در Supabase</h3>
                  <p className="text-[#5D6E64] dark:text-slate-400 text-[11px]">
                    این کد را کپی کرده و در بخش SQL Editor پنل Supabase اجرا کنید.
                  </p>
                </div>

                <button
                  onClick={handleCopySql}
                  className="px-3.5 py-2 bg-amber-400 text-slate-950 font-bold rounded-xl hover:bg-amber-300 transition-colors flex items-center gap-2 shadow-sm"
                >
                  {copiedSql ? <Check className="w-4 h-4 text-emerald-950" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedSql ? 'کپی شد!' : 'کپی اسکریپت SQL'}</span>
                </button>
              </div>

              <div className="relative rounded-2xl bg-[#F5F8F6] dark:bg-[#111916] border border-[#E2E9E5] dark:border-white/10 p-4 font-mono text-[11px] text-teal-700 dark:text-cyan-300 max-h-80 overflow-y-auto leading-relaxed dir-ltr">
                <pre>{SUPABASE_SQL_SCHEMA}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E2E9E5] dark:border-white/10 bg-white/[0.03] backdrop-blur-md flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-[#5D6E64] dark:text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>سامانه گمرک — همگام‌سازی و ذخیره‌سازی اطلاعات</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2.5 ios-glass-btn text-[#222E28] dark:text-slate-200 font-bold rounded-xl cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
