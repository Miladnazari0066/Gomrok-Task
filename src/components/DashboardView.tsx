import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PackageCheck,
  Layers,
  Truck,
  FileSignature,
  Plus,
  ChevronRight,
  ChevronLeft,
  ArrowUpLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  Bell,
  Search,
  BarChart3,
  FolderKanban,
  LayoutGrid,
  Printer,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  EntryDoc,
  Batch,
  ExitDoc,
  LabRecord,
  PhysicalExitTransaction,
  DailyTask,
  AppNotification,
  CustomsLetter,
  CompanyProfile,
  CompanyMember,
  JalaliDate,
  MainTabType,
  EntrySubTab,
} from '../types';
import {
  fa,
  fmtJ,
  todayJ,
  j2d,
  d2g,
  jMonthLen,
  JMONTHS,
  pad2,
} from '../utils/jalali';
import type { UITheme } from '../hooks/useTheme';

function computeEntryStage(doc: EntryDoc, batches: Batch[]): number {
  const batch = batches.find((b) => b.docIds.includes(doc.id));
  if (batch?.finalized) return 6;
  if (batch) return 5;
  if (doc.unloaded < doc.trailers) return 1;
  if (!doc.invoicePaid || !doc.receipt?.number) return 2;
  if (!(doc.tasks?.bl && doc.tasks?.arr && doc.tasks?.tali)) return 3;
  return 4;
}

interface ArchiveCollectionItem {
  fileNo: string;
  goods: string;
  importer: string;
  entryDocs: EntryDoc[];
  batch?: Batch;
  exitDoc?: ExitDoc;
  totalPallets: number;
  exitedPallets: number;
  progressPct: number;
  category: Exclude<ArchiveCategory, 'all'>;
  statusLabel: string;
}

type DashboardSubView = 'overview' | 'analytics' | 'archive';
type ArchiveCategory = 'all' | 'pending_batch' | 'batched' | 'partial_9010' | 'completed';

interface CalendarEventItem {
  id: string;
  title: string;
  subtitle: string;
  kind: 'entry' | 'batch' | 'exit' | 'task';
  targetTab: MainTabType;
  targetSubTab?: EntrySubTab;
}

interface DashboardViewProps {
  theme: UITheme;
  company?: CompanyProfile | null;
  member?: CompanyMember | null;
  docs: EntryDoc[];
  batches: Batch[];
  exits: ExitDoc[];
  labRecords: LabRecord[];
  physicalExits: PhysicalExitTransaction[];
  dailyTasks: DailyTask[];
  notifications: AppNotification[];
  lettersCount: number;
  enableImport: boolean;
  enableExport: boolean;
  canCreateEntry: boolean;
  canCreateExit: boolean;
  onNavigate: (tab: MainTabType, entrySubTab?: EntrySubTab) => void;
  onQuickCreateEntry: () => void;
  onQuickCreateExit: () => void;
  onOpenDailyTasks: () => void;
  onOpenNotifications: () => void;
  onToggleTaskComplete?: (taskId: string) => void;
  onPrintBatch?: (batch: Batch, memberDocs: EntryDoc[], exitCottage?: string) => void;
}

const WEEKDAY_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

function dateKey(d: JalaliDate | null | undefined): string | null {
  if (!d || !d.jy || !d.jm || !d.jd) return null;
  return `${d.jy}-${pad2(d.jm)}-${pad2(d.jd)}`;
}

/** Returns Persian weekday index where Saturday = 0, Sunday = 1, ..., Friday = 6 */
function jalaliWeekdayIndex(jy: number, jm: number, jd: number): number {
  const g = d2g(j2d(jy, jm, jd));
  const jsDay = new Date(g.gy, g.gm - 1, g.gd).getDay(); // 0=Sun..6=Sat
  return (jsDay + 1) % 7;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  theme,
  company,
  member,
  docs,
  batches,
  exits,
  labRecords,
  physicalExits,
  dailyTasks,
  notifications,
  lettersCount,
  enableImport,
  enableExport,
  canCreateEntry,
  canCreateExit,
  onNavigate,
  onQuickCreateEntry,
  onQuickCreateExit,
  onOpenDailyTasks,
  onOpenNotifications,
  onToggleTaskComplete,
  onPrintBatch,
}) => {
  const today = useMemo(() => todayJ(), []);
  const [subView, setSubView] = useState<DashboardSubView>('overview');
  const [calYear, setCalYear] = useState(today.jy);
  const [calMonth, setCalMonth] = useState(today.jm);
  const [selectedDay, setSelectedDay] = useState<string>(() => dateKey(today) || '');
  const [archiveCategory, setArchiveCategory] = useState<ArchiveCategory>('all');
  const [archiveQuery, setArchiveQuery] = useState('');

  // Core Live Metrics
  const stats = useMemo(() => {
    const totalEntryPallets = docs.reduce((sum, d) => sum + (Number(d.pallets) || 0), 0);
    const totalExitPallets = exits.reduce((sum, x) => sum + (Number(x.pallets) || 0), 0);
    const totalPhysicalExited = physicalExits.reduce((sum, t) => sum + (Number(t.pallets) || 0), 0);
    const finalizedBatches = batches.filter((b) => b.finalized).length;
    const partialExitsCount = exits.filter((x) => x.partialExit?.isPartial).length;
    const completedExitsCount = exits.filter((x) => x.gate?.done || x.invoice?.paid).length;
    const entryStage4Plus = docs.filter((d) => computeEntryStage(d, batches) >= 4).length;

    const batchedDocIds = new Set(batches.flatMap((b) => b.docIds));
    const entryCompletionPct = docs.length > 0 ? Math.round((entryStage4Plus / docs.length) * 100) : 0;
    const consolidationPct = docs.length > 0 ? Math.round((batchedDocIds.size / docs.length) * 100) : 0;
    const effectiveClearedPallets = Math.max(totalPhysicalExited, totalExitPallets);
    const clearancePct =
      totalEntryPallets > 0
        ? Math.min(100, Math.round((effectiveClearedPallets / totalEntryPallets) * 100))
        : exits.length > 0
          ? Math.round((completedExitsCount / exits.length) * 100)
          : 0;

    const uniqueFiles = new Set<string>([
      ...docs.map((d) => String(d.file || '').trim()).filter(Boolean),
      ...batches.map((b) => String(b.file || '').trim()).filter(Boolean),
      ...exits.map((x) => String(x.file || '').trim()).filter(Boolean),
    ]);

    const pendingTasks = dailyTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');

    return {
      totalEntryPallets,
      totalExitPallets,
      totalPhysicalExited,
      effectiveClearedPallets,
      finalizedBatches,
      partialExitsCount,
      completedExitsCount,
      entryCompletionPct,
      consolidationPct,
      clearancePct,
      activeFilesCount: uniqueFiles.size,
      avgPalletsPerFile: uniqueFiles.size > 0 ? Math.round(totalEntryPallets / uniqueFiles.size) : 0,
      pendingTasks,
      batchedDocIds,
    };
  }, [docs, batches, exits, physicalExits, dailyTasks]);

  // Calendar Events Map by YYYY-MM-DD (Jalali)
  const calendarEventsMap = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    const push = (k: string | null, item: CalendarEventItem) => {
      if (!k) return;
      const list = map.get(k) || [];
      list.push(item);
      map.set(k, list);
    };

    docs.forEach((d) => {
      push(dateKey(d.unloadDate), {
        id: `entry-${d.id}`,
        title: `تخلیه کوتاژ ${fa(d.cottage)}`,
        subtitle: `${d.goods || 'کالا'} · ${fa(d.pallets)} پالت`,
        kind: 'entry',
        targetTab: 'entry',
        targetSubTab: 'docs',
      });
    });

    batches.forEach((b) => {
      push(dateKey(b.createdAt), {
        id: `batch-${b.id}`,
        title: `تجمیع پرونده ${fa(b.file)}`,
        subtitle: `${b.goods || 'تجمیع'} · ${fa(b.docIds.length)} قبض انبار`,
        kind: 'batch',
        targetTab: 'entry',
        targetSubTab: 'consolidation',
      });
    });

    physicalExits.forEach((tx) => {
      push(dateKey(tx.exitDate), {
        id: `phy-${tx.id}`,
        title: `خروج فیزیکی کوتاژ ${fa(tx.cottage)}`,
        subtitle: `${tx.stage === 'first_90' ? 'مرحله ۹۰٪' : 'مرحله ۱۰٪ ساتا'} · ${fa(tx.pallets)} پالت`,
        kind: 'exit',
        targetTab: 'exit',
      });
    });

    dailyTasks
      .filter((t) => t.status !== 'cancelled')
      .forEach((t) => {
        push(dateKey(t.dueDate), {
          id: `task-${t.id}`,
          title: t.title,
          subtitle: t.status === 'completed' ? 'تکمیل‌شده' : 'سررسید کار روزانه',
          kind: 'task',
          targetTab: 'dashboard',
        });
      });

    return map;
  }, [docs, batches, physicalExits, dailyTasks]);

  // Calendar Grid Days
  const calendarCells = useMemo(() => {
    const daysInMonth = jMonthLen(calYear, calMonth);
    const firstWeekday = jalaliWeekdayIndex(calYear, calMonth, 1);
    const cells: Array<{ day: number | null; key: string }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, key: `${calYear}-${pad2(calMonth)}-${pad2(d)}` });
    }
    return cells;
  }, [calYear, calMonth]);

  const selectedDayEvents = useMemo(
    () => calendarEventsMap.get(selectedDay) || [],
    [calendarEventsMap, selectedDay]
  );

  // Monthly Entry vs Exit Pallets Chart Data (Analytics View)
  const monthlyChartData = useMemo(() => {
    const buckets = new Map<string, { label: string; sortKey: number; entryPallets: number; exitPallets: number; count: number }>();

    const ensureBucket = (d: JalaliDate | null | undefined) => {
      if (!d || !d.jy || !d.jm) return null;
      const key = `${d.jy}-${pad2(d.jm)}`;
      if (!buckets.has(key)) {
        buckets.set(key, {
          label: `${JMONTHS[d.jm - 1] || fa(d.jm)} ${fa(String(d.jy).slice(-2))}`,
          sortKey: d.jy * 100 + d.jm,
          entryPallets: 0,
          exitPallets: 0,
          count: 0,
        });
      }
      return buckets.get(key)!;
    };

    docs.forEach((d) => {
      const b = ensureBucket(d.unloadDate);
      if (b) {
        b.entryPallets += Number(d.pallets) || 0;
        b.count += 1;
      }
    });

    exits.forEach((x) => {
      const b = ensureBucket(x.unloadDate);
      if (b) {
        b.exitPallets += Number(x.pallets) || 0;
      }
    });

    const sorted = Array.from(buckets.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(-6);

    if (sorted.length === 0) {
      // Show current + previous 5 Jalali months with 0 baseline so chart frame is clean
      const fallback = [];
      for (let offset = 5; offset >= 0; offset--) {
        let m = today.jm - offset;
        let y = today.jy;
        while (m <= 0) {
          m += 12;
          y -= 1;
        }
        fallback.push({
          label: `${JMONTHS[m - 1]} ${fa(String(y).slice(-2))}`,
          sortKey: y * 100 + m,
          entryPallets: 0,
          exitPallets: 0,
          count: 0,
        });
      }
      return fallback;
    }

    return sorted;
  }, [docs, exits, today]);

  // Stage Distribution for Analytics View
  const stageBreakdown = useMemo(() => {
    const counts = {
      initial: 0,
      unloading: 0,
      ready: 0,
      batched: 0,
      exiting: 0,
    };
    docs.forEach((d) => {
      const st = computeEntryStage(d, batches);
      if (st <= 1) counts.initial += 1;
      else if (st <= 3) counts.unloading += 1;
      else if (st === 4) counts.ready += 1;
      else counts.batched += 1;
    });
    counts.exiting = exits.length;
    const maxVal = Math.max(1, counts.initial, counts.unloading, counts.ready, counts.batched, counts.exiting);

    return [
      { label: 'ثبت اولیه و بارنامه', value: counts.initial, pct: Math.round((counts.initial / maxVal) * 100) },
      { label: 'در حال تخلیه و قبض انبار', value: counts.unloading, pct: Math.round((counts.unloading / maxVal) * 100) },
      { label: 'آماده تجمیع پرونده', value: counts.ready, pct: Math.round((counts.ready / maxVal) * 100) },
      { label: 'تجمیع‌شده در انبار', value: counts.batched, pct: Math.round((counts.batched / maxVal) * 100) },
      { label: 'پرونده‌های خروج و ۹۰/۱۰', value: counts.exiting, pct: Math.round((counts.exiting / maxVal) * 100) },
    ];
  }, [docs, batches, exits]);

  // Chronological Recent Activity Timeline
  const recentActivity = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      meta: string;
      timestamp: number;
      dateLabel: string;
      tab: MainTabType;
      subTab?: EntrySubTab;
    }> = [];

    docs.slice(0, 6).forEach((d) => {
      items.push({
        id: `act-doc-${d.id}`,
        title: `ثبت کوتاژ ورودی ${fa(d.cottage)}`,
        meta: `پرونده ${fa(d.file)} · ${d.goods || 'کالا'} · ${fa(d.pallets)} پالت`,
        timestamp: d.createdAt || 0,
        dateLabel: fmtJ(d.unloadDate),
        tab: 'entry',
        subTab: 'docs',
      });
    });

    batches.slice(0, 5).forEach((b) => {
      items.push({
        id: `act-batch-${b.id}`,
        title: `تجمیع پرونده ${fa(b.file)}`,
        meta: `${fa(b.docIds.length)} قبض انبار · ${b.finalized ? 'نهایی‌شده' : 'پیش‌نویس'}`,
        timestamp: j2d(b.createdAt.jy, b.createdAt.jm, b.createdAt.jd) * 1000,
        dateLabel: fmtJ(b.createdAt),
        tab: 'entry',
        subTab: 'consolidation',
      });
    });

    exits.slice(0, 6).forEach((x) => {
      items.push({
        id: `act-exit-${x.id}`,
        title: `ثبت کوتاژ خروجی ${fa(x.cottage)}`,
        meta: x.partialExit?.isPartial
          ? `خروج درصدی ${fa(x.partialExit.exitPercent)}٪ · ${fa(x.pallets)} پالت`
          : `خروج کامل · ${fa(x.pallets)} پالت`,
        timestamp: x.createdAt || 0,
        dateLabel: fmtJ(x.unloadDate),
        tab: 'exit',
      });
    });

    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 7);
  }, [docs, batches, exits]);

  // Archive / Collections Unified File Cards
  const archiveCollections = useMemo(() => {
    const fileMap = new Map<string, ArchiveCollectionItem>();

    const normalizeKey = (f: string) => String(f || '').trim() || 'بدون پرونده';

    docs.forEach((d) => {
      const key = normalizeKey(d.file);
      const existing: ArchiveCollectionItem = fileMap.get(key) || {
        fileNo: key,
        goods: d.goods || '—',
        importer: d.importer || '—',
        entryDocs: [],
        totalPallets: 0,
        exitedPallets: 0,
        progressPct: 25,
        category: 'pending_batch',
        statusLabel: 'در انتظار تجمیع',
      };
      existing.entryDocs.push(d);
      existing.totalPallets += Number(d.pallets) || 0;
      if (!existing.goods || existing.goods === '—') existing.goods = d.goods || '—';
      if (!existing.importer || existing.importer === '—') existing.importer = d.importer || '—';
      fileMap.set(key, existing);
    });

    batches.forEach((b) => {
      const key = normalizeKey(b.file);
      const existing: ArchiveCollectionItem = fileMap.get(key) || {
        fileNo: key,
        goods: b.goods || '—',
        importer: '—',
        entryDocs: docs.filter((d) => b.docIds.includes(d.id)),
        totalPallets: 0,
        exitedPallets: 0,
        progressPct: 60,
        category: 'batched',
        statusLabel: b.finalized ? 'تجمیع نهایی‌شده' : 'تجمیع در جریان',
      };
      existing.batch = b;
      if (existing.totalPallets === 0) {
        existing.totalPallets = docs
          .filter((d) => b.docIds.includes(d.id))
          .reduce((s, d) => s + (Number(d.pallets) || 0), 0);
      }
      existing.category = 'batched';
      existing.statusLabel = b.finalized ? 'تجمیع نهایی‌شده' : 'تجمیع در جریان';
      existing.progressPct = b.finalized ? 65 : 50;
      fileMap.set(key, existing);
    });

    exits.forEach((x) => {
      const key = normalizeKey(x.file);
      const existing: ArchiveCollectionItem = fileMap.get(key) || {
        fileNo: key,
        goods: x.goods || '—',
        importer: x.importer || '—',
        entryDocs: [],
        totalPallets: Number(x.pallets) || 0,
        exitedPallets: 0,
        progressPct: 80,
        category: 'completed',
        statusLabel: 'خروج ثبت‌شده',
      };
      existing.exitDoc = x;
      const relatedPhysical = physicalExits
        .filter((tx) => tx.exitDocId === x.id || tx.cottage === x.cottage)
        .reduce((s, tx) => s + (Number(tx.pallets) || 0), 0);
      existing.exitedPallets = Math.max(relatedPhysical, x.gate?.done ? Number(x.pallets) || 0 : 0);

      if (x.gate?.done || x.invoice?.paid) {
        existing.category = 'completed';
        existing.statusLabel = 'خروج کامل / مختومه';
        existing.progressPct = 100;
      } else if (x.partialExit?.isPartial) {
        existing.category = 'partial_9010';
        existing.statusLabel = `خروج درصدی (${fa(x.partialExit.exitPercent)}٪)`;
        existing.progressPct = Math.max(70, Math.min(95, x.partialExit.exitPercent));
      } else {
        existing.category = 'completed';
        existing.statusLabel = 'در مسیر ترخیص خروج';
        existing.progressPct = 85;
      }
      fileMap.set(key, existing);
    });

    return Array.from(fileMap.values());
  }, [docs, batches, exits, physicalExits]);

  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return archiveCollections.filter((item) => {
      if (archiveCategory !== 'all' && item.category !== archiveCategory) return false;
      if (!q) return true;
      return (
        item.fileNo.toLowerCase().includes(q) ||
        item.goods.toLowerCase().includes(q) ||
        item.importer.toLowerCase().includes(q) ||
        (item.exitDoc?.cottage || '').toLowerCase().includes(q) ||
        item.entryDocs.some((d) => d.cottage.toLowerCase().includes(q))
      );
    });
  }, [archiveCollections, archiveCategory, archiveQuery]);

  const archiveCounts = useMemo(() => {
    return {
      all: archiveCollections.length,
      pending_batch: archiveCollections.filter((i) => i.category === 'pending_batch').length,
      batched: archiveCollections.filter((i) => i.category === 'batched').length,
      partial_9010: archiveCollections.filter((i) => i.category === 'partial_9010').length,
      completed: archiveCollections.filter((i) => i.category === 'completed').length,
    };
  }, [archiveCollections]);

  const handlePrevMonth = () => {
    if (calMonth === 1) {
      setCalMonth(12);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 12) {
      setCalMonth(1);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setCalYear(today.jy);
    setCalMonth(today.jm);
    setSelectedDay(dateKey(today) || '');
  };

  const todayKey = dateKey(today);
  const firstName = (member?.fullName || 'کاربر').split(' ')[0];
  const memberInitials = (member?.fullName || company?.name || 'گ')
    .trim()
    .slice(0, 2);

  // Circular gauge math
  const gaugeRadius = 54;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    gaugeCircumference - (Math.min(100, Math.max(0, stats.clearancePct)) / 100) * gaugeCircumference;

  const isDark = theme === 'dark';

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Segmented 3-View Switcher (Smooth V22 Spring Indicator) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="نماهای داشبورد"
          className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-white dark:bg-[#17201C] border border-[#E2E9E5] dark:border-white/10 shadow-[0_2px_10px_-4px_rgba(20,32,26,0.06)] w-fit max-w-full overflow-x-auto no-scrollbar"
        >
          {(
            [
              { id: 'overview', label: 'نمای کلی', icon: LayoutGrid },
              { id: 'analytics', label: 'تحلیل و عملکرد', icon: BarChart3 },
              { id: 'archive', label: 'آرشیو پرونده‌ها', icon: FolderKanban },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSubView(tab.id)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-white dark:text-[#062017]'
                    : 'text-[#4B5B52] dark:text-[#9DB0A5] hover:text-[#17201B] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dashboardSubViewPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#1F2723] dark:bg-[#34D399]"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Quiet Context Metadata */}
        <div className="flex items-center gap-2 text-xs text-[#5A6B62] dark:text-[#96A89E]">
          <span>{company?.name || 'سامانه گمرک'}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{fa(stats.activeFilesCount)} پرونده فعال</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{fa(stats.totalEntryPallets)} پالت ثبت‌شده</span>
        </div>
      </div>

      {/* Animated 3-View Stage */}
      <AnimatePresence mode="wait">
        {/* ================================================================= */}
        {/* VIEW 1: BENTO OVERVIEW (Frame 00:01)                              */}
        {/* ================================================================= */}
        {subView === 'overview' && (
          <motion.div
            key="dashboard-view-overview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            {/* Primary Column (8 cols) */}
            <div className="lg:col-span-8 space-y-5">
              {/* Hero Banner Card (Deep Forest-Charcoal V22 Signature) */}
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="bento-hero-dark relative overflow-hidden p-6 sm:p-7"
              >
                {/* Clean Geometric Accent Lines */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-10 -bottom-10 w-64 h-64 opacity-[0.09] text-emerald-300"
                  viewBox="0 0 200 200"
                  fill="none"
                >
                  <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="62" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="100" cy="100" r="36" stroke="currentColor" strokeWidth="1" />
                </svg>

                <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div className="space-y-3 max-w-xl">
                    <p className="text-xs font-medium text-emerald-300/90">
                      سلام {firstName} · خلاصه عملیات امروز ({fmtJ(today)})
                    </p>
                    <h2 className="text-xl sm:text-2xl lg:text-[28px] font-bold leading-snug text-white [text-wrap:balance]">
                      مدیریت هوشمند جریان گمرک، منظم‌تر از همیشه
                    </h2>
                    <p className="text-xs sm:text-sm text-[#B7C7BE] leading-relaxed">
                      پیگیری یکپارچه کوتاژهای ورودی، تجمیع پرونده‌ها و ترخیص ۹۰/۱۰ با دسترسی سریع در یک نما.
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      {enableImport && canCreateEntry && (
                        <button
                          type="button"
                          onClick={onQuickCreateEntry}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#2AC38B] text-[#072017] text-xs sm:text-sm font-bold transition-all duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>ثبت کوتاژ ورودی جدید</span>
                        </button>
                      )}
                      {enableExport && canCreateExit && (
                        <button
                          type="button"
                          onClick={onQuickCreateExit}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white text-xs sm:text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                        >
                          <Truck className="w-4 h-4 text-emerald-300" />
                          <span>ثبت کوتاژ خروجی جدید</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Clean Numeric Pulse Strip inside Hero */}
                  <div className="flex md:flex-col gap-4 sm:gap-5 md:gap-3 border-t md:border-t-0 md:border-r border-white/10 pt-4 md:pt-0 md:pr-6 shrink-0">
                    <div>
                      <div className="text-[11px] text-[#9FB2A7]">کل پالت‌های ورودی</div>
                      <div className="text-xl sm:text-2xl font-bold text-white tabular-nums">
                        {fa(stats.totalEntryPallets)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#9FB2A7]">نرخ پیشرفت ترخیص</div>
                      <div className="text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
                        {fa(stats.clearancePct)}٪
                      </div>
                    </div>
                  </div>
                </div>
              </motion.section>

              {/* 4-Metric Interactive Bento Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
                {[
                  {
                    id: 'kpi-entry',
                    label: 'کوتاژهای ورودی',
                    value: fa(docs.length),
                    sub: `${fa(stats.totalEntryPallets)} پالت`,
                    icon: PackageCheck,
                    onClick: () => enableImport && onNavigate('entry', 'docs'),
                  },
                  {
                    id: 'kpi-batch',
                    label: 'تجمیع‌های انبار',
                    value: fa(batches.length),
                    sub: `${fa(stats.finalizedBatches)} نهایی‌شده`,
                    icon: Layers,
                    onClick: () => enableImport && onNavigate('entry', 'consolidation'),
                  },
                  {
                    id: 'kpi-exit',
                    label: 'کوتاژهای خروجی',
                    value: fa(exits.length),
                    sub: `${fa(stats.partialExitsCount)} خروج درصدی`,
                    icon: Truck,
                    onClick: () => enableExport && onNavigate('exit'),
                  },
                  {
                    id: 'kpi-letters',
                    label: 'نامه‌ها و آزمایشگاه',
                    value: fa(lettersCount + labRecords.length),
                    sub: `${fa(lettersCount)} نامه · ${fa(labRecords.length)} آزمون`,
                    icon: FileSignature,
                    onClick: () => onNavigate('letters'),
                  },
                ].map((kpi, idx) => {
                  const Icon = kpi.icon;
                  return (
                    <motion.button
                      key={kpi.id}
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={kpi.onClick}
                      className="bento-card p-4 sm:p-5 text-right flex flex-col justify-between gap-4 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-[#EDF5F1] dark:bg-emerald-500/15 text-[#0F766E] dark:text-emerald-300 flex items-center justify-center">
                          <Icon className="w-[18px] h-[18px]" />
                        </span>
                        <ArrowUpLeft className="w-4 h-4 text-[#8DA095] dark:text-white/30 group-hover:text-[#10B981] transition-colors" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-2xl sm:text-[26px] font-bold text-[#17201B] dark:text-white tabular-nums leading-none">
                          {kpi.value}
                        </div>
                        <div className="text-xs font-semibold text-[#3C4B43] dark:text-[#C8D5CE]">
                          {kpi.label}
                        </div>
                        <div className="text-[11px] text-[#72847A] dark:text-[#889B90] tabular-nums">
                          {kpi.sub}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Lower Split Bento Row: Progress Breakdown + Forest Highlight Card */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Progress Trackers Card (7 cols) */}
                <div className="md:col-span-7 bento-card p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#17201B] dark:text-white">
                        روند پیشرفت عملیات گمرک
                      </h3>
                      <p className="text-xs text-[#65776D] dark:text-[#8E9F95] mt-0.5">
                        وضعیت زنده مراحل ورود، تجمیع و خروج
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubView('analytics')}
                      className="text-xs font-semibold text-[#059669] dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      جزئیات بیشتر
                    </button>
                  </div>

                  <div className="space-y-4">
                    {[
                      {
                        label: 'تکمیل اسناد ورود و قبض انبار',
                        pct: stats.entryCompletionPct,
                        barClass: 'bg-[#10B981] dark:bg-[#34D399]',
                      },
                      {
                        label: 'پوشش تجمیع پرونده‌های ورودی',
                        pct: stats.consolidationPct,
                        barClass: 'bg-[#1F2723] dark:bg-emerald-500/80',
                      },
                      {
                        label: 'پیشرفت ترخیص و خروج ۹۰/۱۰',
                        pct: stats.clearancePct,
                        barClass: 'bg-[#0D9488] dark:bg-teal-400',
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#37463E] dark:text-[#CBD7D0]">
                            {row.label}
                          </span>
                          <span className="font-bold text-[#17201B] dark:text-white tabular-nums">
                            {fa(row.pct)}٪
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-[#E8EFEA] dark:bg-white/10 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${row.pct}%` }}
                            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                            className={`h-full rounded-full ${row.barClass}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Forest Dark Accent Metric Card (5 cols) */}
                <div className="md:col-span-5 bento-hero-dark p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#9FB2A7]">خروجی و ترخیص ثبت‌شده</p>
                      <div className="text-3xl font-bold text-white tabular-nums mt-1.5">
                        {fa(stats.effectiveClearedPallets)}
                        <span className="text-sm font-medium text-emerald-300 mr-1.5">پالت</span>
                      </div>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-emerald-400/15 text-emerald-300 flex items-center justify-center">
                      <BarChart3 className="w-[18px] h-[18px]" />
                    </span>
                  </div>

                  {/* Mini Bar Sparkline driven by real monthly chart data */}
                  <div className="flex items-end gap-1.5 h-16 pt-2">
                    {monthlyChartData.map((m, idx) => {
                      const maxP = Math.max(
                        1,
                        ...monthlyChartData.map((x) => Math.max(x.entryPallets, x.exitPallets))
                      );
                      const hPct = Math.max(16, Math.round((Math.max(m.entryPallets, m.exitPallets) / maxP) * 100));
                      return (
                        <div key={m.label + idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                          <div
                            style={{ height: `${hPct}%` }}
                            className={`w-full rounded-md transition-all duration-300 ${
                              idx === monthlyChartData.length - 1
                                ? 'bg-[#34D399]'
                                : 'bg-white/18'
                            }`}
                            title={`${m.label}: ${fa(m.entryPallets)} ورود / ${fa(m.exitPallets)} خروج`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSubView('analytics')}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>مشاهده نمودارها و تحلیل کامل</span>
                    <ArrowUpLeft className="w-3.5 h-3.5 text-emerald-300" />
                  </button>
                </div>
              </div>
            </div>

            {/* Secondary Column (4 cols): Jalali Calendar + Daily Tasks + Notifications */}
            <div className="lg:col-span-4 space-y-5">
              {/* Interactive Jalali Calendar Card */}
              <section className="bento-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
                    <h3 className="text-sm font-bold text-[#17201B] dark:text-white">
                      {JMONTHS[calMonth - 1]} {fa(calYear)}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleJumpToday}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold text-[#4B5B52] dark:text-[#9DB0A5] hover:bg-[#EDF3EF] dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      امروز
                    </button>
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      aria-label="ماه قبل"
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#4B5B52] dark:text-[#9DB0A5] hover:bg-[#EDF3EF] dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      aria-label="ماه بعد"
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#4B5B52] dark:text-[#9DB0A5] hover:bg-[#EDF3EF] dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Weekday Header */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAY_SHORT.map((wd) => (
                    <span
                      key={wd}
                      className="text-[11px] font-semibold text-[#7A8C82] dark:text-[#7E9287] py-1"
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell) => {
                    if (!cell.day) {
                      return <div key={cell.key} className="h-8" />;
                    }
                    const isToday = cell.key === todayKey;
                    const isSelected = cell.key === selectedDay;
                    const dayEvents = calendarEventsMap.get(cell.key);
                    const hasEvents = Boolean(dayEvents && dayEvents.length > 0);

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setSelectedDay(cell.key)}
                        className={`relative h-8 rounded-xl text-xs font-semibold tabular-nums flex flex-col items-center justify-center transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-[#1F2723] text-white dark:bg-[#34D399] dark:text-[#052017] shadow-sm'
                            : isToday
                              ? 'bg-[#E4F5ED] text-[#065F46] dark:bg-emerald-500/20 dark:text-emerald-300 font-bold'
                              : 'text-[#2B3730] dark:text-[#D1DDD6] hover:bg-[#EDF3EF] dark:hover:bg-white/8'
                        }`}
                      >
                        <span>{fa(cell.day)}</span>
                        {hasEvents && (
                          <span
                            className={`w-1 h-1 rounded-full mt-0.5 ${
                              isSelected
                                ? 'bg-emerald-300 dark:bg-[#052017]'
                                : 'bg-[#10B981] dark:bg-emerald-400'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Day Events Preview */}
                <div className="pt-3 border-t border-[#E8EFEA] dark:border-white/8 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#65776D] dark:text-[#8E9F95]">
                    <span>رویدادهای روز انتخاب‌شده</span>
                    <span className="tabular-nums font-semibold">
                      {fa(selectedDayEvents.length)} مورد
                    </span>
                  </div>
                  {selectedDayEvents.length === 0 ? (
                    <p className="text-xs text-[#7A8C82] dark:text-[#7E9287] py-1">
                      رویداد یا سررسیدی برای این تاریخ ثبت نشده است.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-[150px] overflow-y-auto pl-0.5">
                      {selectedDayEvents.slice(0, 4).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() =>
                            ev.kind === 'task'
                              ? onOpenDailyTasks()
                              : onNavigate(ev.targetTab, ev.targetSubTab)
                          }
                          className="w-full text-right px-3 py-2 rounded-xl bg-[#F5F8F6] dark:bg-white/5 hover:bg-[#E9F2ED] dark:hover:bg-white/10 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#17201B] dark:text-white truncate">
                              {ev.title}
                            </div>
                            <div className="text-[11px] text-[#65776D] dark:text-[#8E9F95] truncate">
                              {ev.subtitle}
                            </div>
                          </div>
                          <ArrowUpLeft className="w-3.5 h-3.5 text-[#7A8C82] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Daily Tasks Quick Card */}
              <section className="bento-card p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#17201B] dark:text-white">
                    کارهای در جریان
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenDailyTasks}
                    className="text-xs font-semibold text-[#059669] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    مدیریت همه ({fa(stats.pendingTasks.length)})
                  </button>
                </div>

                {stats.pendingTasks.length === 0 ? (
                  <div className="py-3 text-xs text-[#6D7E75] dark:text-[#8E9F95] flex items-center justify-between gap-2">
                    <span>همه کارهای روزانه انجام شده است.</span>
                    <button
                      type="button"
                      onClick={onOpenDailyTasks}
                      className="text-[#059669] dark:text-emerald-400 font-semibold cursor-pointer whitespace-nowrap"
                    >
                      افزودن کار
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {stats.pendingTasks.slice(0, 3).map((task) => (
                      <div
                        key={task.id}
                        className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F6F9F7] dark:bg-white/5 border border-transparent hover:border-[#DCE5E0] dark:hover:border-white/10 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onToggleTaskComplete
                              ? onToggleTaskComplete(task.id)
                              : onOpenDailyTasks()
                          }
                          aria-label="تکمیل کار"
                          className="mt-0.5 text-[#6D7E75] hover:text-[#10B981] transition-colors cursor-pointer shrink-0"
                        >
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={onOpenDailyTasks}
                          className="min-w-0 flex-1 text-right cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#17201B] dark:text-white truncate">
                            {task.title}
                          </div>
                          <div className="text-[11px] text-[#6D7E75] dark:text-[#8E9F95] flex items-center gap-1.5 mt-0.5">
                            <span>سررسید {fmtJ(task.dueDate)}</span>
                            {task.cottage && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>کوتاژ {fa(task.cottage)}</span>
                              </>
                            )}
                          </div>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Notifications & Alerts Feed Card */}
              <section className="bento-card p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
                    <h3 className="text-sm font-bold text-[#17201B] dark:text-white">
                      اعلان‌های اخیر
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    className="text-xs font-semibold text-[#059669] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    مشاهده همه
                  </button>
                </div>

                {notifications.filter((n) => !n.archived).length === 0 ? (
                  <p className="text-xs text-[#6D7E75] dark:text-[#8E9F95] py-2">
                    در حال حاضر اعلان جدیدی ثبت نشده است.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E9EFEA] dark:divide-white/8">
                    {notifications
                      .filter((n) => !n.archived)
                      .slice(0, 3)
                      .map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={onOpenNotifications}
                          className="w-full text-right py-2.5 first:pt-0 last:pb-0 hover:opacity-85 transition-opacity cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#17201B] dark:text-white truncate">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-[#7A8C82] dark:text-[#8E9F95] tabular-nums shrink-0">
                              {fmtJ(n.jalaliDate)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#65776D] dark:text-[#8E9F95] truncate mt-0.5">
                            {n.description}
                          </p>
                        </button>
                      ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}

        {/* ================================================================= */}
        {/* VIEW 2: ANALYTICS & METRICS (Frame 00:03)                         */}
        {/* ================================================================= */}
        {subView === 'analytics' && (
          <motion.div
            key="dashboard-view-analytics"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Performance Profile Header */}
            <section className="bento-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-[#1F2723] dark:bg-[#34D399] text-white dark:text-[#062017] font-bold text-lg flex items-center justify-center shrink-0">
                  {memberInitials}
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-[#17201B] dark:text-white truncate">
                    {company?.name || 'عملکرد عملیات گمرک'}
                  </h2>
                  <p className="text-xs text-[#65776D] dark:text-[#8E9F95] mt-0.5">
                    {member?.fullName || 'کاربر سامانه'} · گزارش زنده ورود، تجمیع و خروج ۹۰/۱۰
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 sm:gap-8 border-t md:border-t-0 md:border-r border-[#E6ECE8] dark:border-white/10 pt-4 md:pt-0 md:pr-6 shrink-0">
                <div>
                  <div className="text-[11px] text-[#6D7E75] dark:text-[#8E9F95]">نرخ خروج</div>
                  <div className="text-lg sm:text-xl font-bold text-[#059669] dark:text-emerald-400 tabular-nums">
                    {fa(stats.clearancePct)}٪
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6D7E75] dark:text-[#8E9F95]">پالت ترخیص‌شده</div>
                  <div className="text-lg sm:text-xl font-bold text-[#17201B] dark:text-white tabular-nums">
                    {fa(stats.effectiveClearedPallets)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6D7E75] dark:text-[#8E9F95]">میانگین هر پرونده</div>
                  <div className="text-lg sm:text-xl font-bold text-[#17201B] dark:text-white tabular-nums">
                    {fa(stats.avgPalletsPerFile)} پالت
                  </div>
                </div>
              </div>
            </section>

            {/* Charts Bento Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Monthly Entry vs Exit Bar Chart (8 cols) */}
              <section className="lg:col-span-8 bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#17201B] dark:text-white">
                      روند ماهانه پالت‌های ورود در برابر خروج
                    </h3>
                    <p className="text-xs text-[#65776D] dark:text-[#8E9F95] mt-0.5">
                      مقایسه حجم عملیات در ماه‌های اخیر شمسی
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#4B5B52] dark:text-[#9DB0A5]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#1F2723] dark:bg-[#94A3B8]" />
                      ورود پالت
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981] dark:bg-[#34D399]" />
                      خروج پالت
                    </span>
                  </div>
                </div>

                <div className="h-[260px] w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyChartData} barGap={6}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E5ECE8'}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: isDark ? '#9DB0A5' : '#5A6B62' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: isDark ? '#9DB0A5' : '#5A6B62' }}
                        axisLine={false}
                        tickLine={false}
                        width={36}
                      />
                      <Tooltip
                        cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(16,185,129,0.06)' }}
                        contentStyle={{
                          backgroundColor: isDark ? '#17201C' : '#FFFFFF',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#DCE5E0',
                          borderRadius: '14px',
                          fontSize: '12px',
                          color: isDark ? '#EEF3F0' : '#17201B',
                          direction: 'rtl',
                        }}
                        formatter={(value: unknown, name: unknown) => [
                          `${fa(Number(value) || 0)} پالت`,
                          name === 'entryPallets' ? 'ورود' : 'خروج',
                        ]}
                      />
                      <Bar
                        dataKey="entryPallets"
                        fill={isDark ? '#64748B' : '#1F2723'}
                        radius={[8, 8, 2, 2]}
                        maxBarSize={32}
                      />
                      <Bar
                        dataKey="exitPallets"
                        fill={isDark ? '#34D399' : '#10B981'}
                        radius={[8, 8, 2, 2]}
                        maxBarSize={32}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Circular 90/10 Clearance Gauge (4 cols) */}
              <section className="lg:col-span-4 bento-card p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="text-base font-bold text-[#17201B] dark:text-white">
                    شاخص پیشرفت ترخیص
                  </h3>
                  <p className="text-xs text-[#65776D] dark:text-[#8E9F95] mt-0.5">
                    نسبت پالت‌های خارج‌شده به کل موجودی ورود
                  </p>
                </div>

                <div className="flex items-center justify-center py-2">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
                      <circle
                        cx="66"
                        cy="66"
                        r={gaugeRadius}
                        strokeWidth="12"
                        fill="none"
                        className="stroke-[#E8EFEA] dark:stroke-white/10"
                      />
                      <motion.circle
                        cx="66"
                        cy="66"
                        r={gaugeRadius}
                        strokeWidth="12"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={gaugeCircumference}
                        initial={{ strokeDashoffset: gaugeCircumference }}
                        animate={{ strokeDashoffset: gaugeOffset }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        className="stroke-[#10B981] dark:stroke-[#34D399]"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-[#17201B] dark:text-white tabular-nums">
                        {fa(stats.clearancePct)}٪
                      </span>
                      <span className="text-[11px] text-[#65776D] dark:text-[#8E9F95]">
                        ترخیص کل
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E8EFEA] dark:border-white/8 text-xs">
                  <div>
                    <div className="text-[#6D7E75] dark:text-[#8E9F95]">خروج درصدی ۹۰/۱۰</div>
                    <div className="font-bold text-[#17201B] dark:text-white tabular-nums mt-0.5">
                      {fa(stats.partialExitsCount)} پرونده
                    </div>
                  </div>
                  <div>
                    <div className="text-[#6D7E75] dark:text-[#8E9F95]">خروج کامل</div>
                    <div className="font-bold text-[#059669] dark:text-emerald-400 tabular-nums mt-0.5">
                      {fa(stats.completedExitsCount)} پرونده
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Bottom Row: Stage Breakdown + Chronological Activity Timeline */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Stage Breakdown */}
              <section className="lg:col-span-6 bento-card p-5 sm:p-6 space-y-4">
                <h3 className="text-base font-bold text-[#17201B] dark:text-white">
                  تفکیک مراحل اسناد
                </h3>
                <div className="space-y-3.5">
                  {stageBreakdown.map((item) => (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#37463E] dark:text-[#C8D5CE]">
                          {item.label}
                        </span>
                        <span className="font-bold text-[#17201B] dark:text-white tabular-nums">
                          {fa(item.value)} مورد
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E8EFEA] dark:bg-white/10 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.pct}%` }}
                          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[#10B981] dark:bg-[#34D399]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Recent Activity Timeline */}
              <section className="lg:col-span-6 bento-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#17201B] dark:text-white">
                    فعالیت‌های اخیر سامانه
                  </h3>
                  <Clock className="w-4 h-4 text-[#7A8C82]" />
                </div>

                {recentActivity.length === 0 ? (
                  <p className="text-xs text-[#6D7E75] dark:text-[#8E9F95] py-4">
                    هنوز فعالیتی ثبت نشده است. با ثبت اولین کوتاژ، خط زمانی تکمیل می‌شود.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E9EFEA] dark:divide-white/8">
                    {recentActivity.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => onNavigate(act.tab, act.subTab)}
                        className="w-full text-right py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 hover:opacity-80 transition-opacity cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-[#17201B] dark:text-white truncate">
                            {act.title}
                          </div>
                          <div className="text-[11px] text-[#65776D] dark:text-[#8E9F95] truncate mt-0.5">
                            {act.meta}
                          </div>
                        </div>
                        <span className="text-[11px] text-[#7A8C82] dark:text-[#8E9F95] tabular-nums whitespace-nowrap shrink-0">
                          {act.dateLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}

        {/* ================================================================= */}
        {/* VIEW 3: COLLECTIONS & FILE ARCHIVE (Frame 00:04)                  */}
        {/* ================================================================= */}
        {subView === 'archive' && (
          <motion.div
            key="dashboard-view-archive"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            {/* Collections Category Filter Sidebar (3 cols) */}
            <aside className="lg:col-span-3 bento-card p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#17201B] dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
                <span>دسته‌بندی پرونده‌ها</span>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#7A8C82] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={archiveQuery}
                  onChange={(e) => setArchiveQuery(e.target.value)}
                  placeholder="جستجوی پرونده، کالا یا کوتاژ..."
                  className="w-full glass-input rounded-xl pr-9 pl-3 py-2 text-xs"
                />
              </div>

              {/* Category Filter Buttons */}
              <div className="space-y-1">
                {(
                  [
                    { id: 'all', label: 'همه پرونده‌ها', count: archiveCounts.all },
                    { id: 'pending_batch', label: 'در انتظار تجمیع', count: archiveCounts.pending_batch },
                    { id: 'batched', label: 'تجمیع‌شده', count: archiveCounts.batched },
                    { id: 'partial_9010', label: 'خروج درصدی ۹۰/۱۰', count: archiveCounts.partial_9010 },
                    { id: 'completed', label: 'خروج کامل / مختومه', count: archiveCounts.completed },
                  ] as const
                ).map((cat) => {
                  const active = archiveCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setArchiveCategory(cat.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1F2723] text-white dark:bg-[#34D399] dark:text-[#052017]'
                          : 'text-[#3C4B43] dark:text-[#B5C4BC] hover:bg-[#EDF3EF] dark:hover:bg-white/8'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className="tabular-nums opacity-85">{fa(cat.count)}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Visual Archive Cards Grid (9 cols) */}
            <div className="lg:col-span-9">
              {filteredArchive.length === 0 ? (
                <div className="bento-card p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#17201B] dark:text-white">
                    پرونده‌ای مطابق فیلتر انتخابی یافت نشد
                  </p>
                  <p className="text-xs text-[#65776D] dark:text-[#8E9F95]">
                    فیلتر دسته‌بندی را تغییر دهید یا کوتاژ جدیدی ثبت کنید.
                  </p>
                  {enableImport && canCreateEntry && (
                    <button
                      type="button"
                      onClick={onQuickCreateEntry}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F2723] dark:bg-[#34D399] text-white dark:text-[#052017] text-xs font-bold cursor-pointer mt-2"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ثبت کوتاژ ورودی جدید</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredArchive.map((item, idx) => (
                    <motion.article
                      key={item.fileNo}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.24) }}
                      whileHover={{ y: -3 }}
                      className="bento-card p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        {/* Header Visual Strip */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-[#65776D] dark:text-[#8E9F95]">
                              شماره پرونده
                            </div>
                            <h4 className="text-base font-bold text-[#17201B] dark:text-white truncate tabular-nums">
                              {fa(item.fileNo)}
                            </h4>
                          </div>
                          <span className="text-[11px] font-semibold text-[#059669] dark:text-emerald-400 whitespace-nowrap">
                            {item.statusLabel}
                          </span>
                        </div>

                        {/* Unboxed Metadata */}
                        <div className="space-y-1 text-xs text-[#4B5B52] dark:text-[#A9B9B0]">
                          <div className="font-semibold text-[#17201B] dark:text-[#EEF3F0] truncate">
                            {item.goods}
                          </div>
                          <div className="truncate">{item.importer}</div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#6D7E75] dark:text-[#8E9F95] tabular-nums">
                            <span>{fa(item.entryDocs.length)} کوتاژ</span>
                            <span aria-hidden="true">·</span>
                            <span>{fa(item.totalPallets)} پالت</span>
                            {item.exitDoc?.cottage && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>خروج {fa(item.exitDoc.cottage)}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Clean Progress Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#6D7E75] dark:text-[#8E9F95]">
                            <span>پیشرفت پرونده</span>
                            <span className="font-semibold tabular-nums">{fa(item.progressPct)}٪</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E8EFEA] dark:bg-white/10 overflow-hidden">
                            <div
                              style={{ width: `${item.progressPct}%` }}
                              className="h-full rounded-full bg-[#10B981] dark:bg-[#34D399]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="flex items-center gap-2 pt-3 border-t border-[#EAEFEA] dark:border-white/8">
                        <button
                          type="button"
                          onClick={() =>
                            item.exitDoc
                              ? onNavigate('exit')
                              : onNavigate('entry', item.batch ? 'consolidation' : 'docs')
                          }
                          className="flex-1 py-2 px-3 rounded-xl bg-[#F2F6F4] hover:bg-[#E4EEE9] dark:bg-white/8 dark:hover:bg-white/14 text-[#17201B] dark:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {item.exitDoc ? 'مشاهده در خروج' : item.batch ? 'مشاهده تجمیع' : 'مشاهده در ورود'}
                        </button>
                        {item.batch && onPrintBatch && (
                          <button
                            type="button"
                            onClick={() =>
                              onPrintBatch(
                                item.batch!,
                                docs.filter((d) => item.batch!.docIds.includes(d.id)),
                                item.exitDoc?.cottage
                              )
                            }
                            title="چاپ قبض‌های انبار تجمیع‌شده"
                            className="p-2 rounded-xl bg-[#E6F4EE] hover:bg-[#D4EDE2] dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-[#065F46] dark:text-emerald-300 transition-colors cursor-pointer shrink-0"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
