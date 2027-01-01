import React, { useMemo, useState } from 'react';
import { ClipboardList, FileSpreadsheet, Layers, Package, Printer, Receipt, Search, Truck, X } from 'lucide-react';
import { EntryDoc, ExitDoc, Batch } from '../types';
import { fa } from '../utils/jalali';
import { printBatchReceipts } from '../utils/print';
import { fileReport, FileReportKind } from '../utils/report/builders';
import { Cell, ReportColumn, ReportSection } from '../utils/report/model';
import { downloadXlsx, openReport } from '../utils/report/view';
import { MonthlyCottageBarChart } from './MonthlyCottageBarChart';

interface ReportsSectionProps {
  docs: EntryDoc[];
  exits: ExitDoc[];
  batches: Batch[];
  getStageOf: (d: EntryDoc) => number;
  onClose?: () => void;
}

const KINDS: { id: FileReportKind; label: string; hint: string; icon: typeof Layers }[] = [
  { id: 'full', label: 'گزارش کامل', hint: 'ورود و خروج', icon: Layers },
  { id: 'entry', label: 'اسناد ورود', hint: 'کوتاژ و تخلیه', icon: Package },
  { id: 'exit', label: 'اسناد خروج', hint: 'مراحل ترخیص', icon: Truck },
  { id: 'receipts', label: 'قبض انبار', hint: 'صورت قبض‌ها', icon: Receipt },
];

const card = 'glass-panel rounded-2xl border border-[#E2E9E5] dark:border-white/10 p-3 sm:p-4';
const muted = 'text-[#5D6E64] dark:text-slate-400';

const show = (v: Cell, col: ReportColumn) => {
  if (v === null || v === undefined || v === '') return '—';
  if (col.type === 'code') return <bdi dir="ltr">{v}</bdi>;
  return <bdi>{fa(v)}</bdi>;
};

/** On-screen version of a report section: cards on phones, a table on wider screens. */
const SectionView: React.FC<{ section: ReportSection }> = ({ section }) => {
  const { columns, rows } = section;
  // column 0 is the row number; column 1 is the main identifier of the row
  return (
    <div className={`${card} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-lalezar text-base text-[#17201B] dark:text-slate-100">{section.title}</h3>
        <span className={`text-[11px] ${muted}`}>{fa(rows.length)} ردیف</span>
      </div>

      {!rows.length && <p className={`py-6 text-center text-xs ${muted}`}>{section.emptyText}</p>}

      <div className="space-y-2 md:hidden">
        {rows.map((row, r) => (
          <div key={r} className="rounded-xl border border-[#E2E9E5] dark:border-white/10 bg-[#F7FAF8] dark:bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E2E9E5] dark:border-white/10">
              <b className="text-sm text-teal-700 dark:text-cyan-300 break-all">{show(row[1], columns[1])}</b>
              <span className={`text-[10px] ${muted} shrink-0`}>{columns[1].header}</span>
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {columns.slice(2).map((col, i) => (
                <div key={col.header} className="min-w-0">
                  <dt className={`text-[10px] ${muted}`}>{col.header}</dt>
                  <dd className="text-xs font-semibold text-[#222E28] dark:text-slate-200 break-words">{show(row[i + 2], col)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {rows.length > 0 && (
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-center text-xs text-[#222E28] dark:text-slate-200">
            <thead className={`bg-[#F3F7F5] dark:bg-white/5 text-[11px] ${muted}`}>
              <tr>
                {columns.map((c) => (
                  <th key={c.header} className="p-2 font-bold whitespace-nowrap">{c.header}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EFEA] dark:divide-white/5">
              {rows.map((row, r) => (
                <tr key={r} className="hover:bg-[#EDF3EF] dark:hover:bg-white/5">
                  {columns.map((c, i) => (
                    <td key={c.header} className="p-2">{show(row[i], c)}</td>
                  ))}
                </tr>
              ))}
              {section.totals && (
                <tr className="font-bold bg-emerald-500/10">
                  {columns.map((c, i) => (
                    <td key={c.header} className="p-2">{section.totals![i] == null ? '' : show(section.totals![i], c)}</td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const ReportsSection: React.FC<ReportsSectionProps> = ({
  docs = [],
  exits = [],
  batches = [],
  getStageOf,
  onClose,
}) => {
  const [kind, setKind] = useState<FileReportKind>('full');
  const [fileNo, setFileNo] = useState('ALL');
  const [search, setSearch] = useState('');

  const fileNos = useMemo(() => {
    const set = new Set<string>();
    [...docs, ...exits, ...batches].forEach((d) => d.file?.trim() && set.add(d.file.trim()));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa', { numeric: true }));
  }, [docs, exits, batches]);

  const inFile = <T extends { file: string }>(list: T[]) =>
    fileNo === 'ALL' ? list : list.filter((d) => d.file?.trim() === fileNo);

  const fileDocs = inFile(docs);
  const q = search.trim().toLowerCase();
  const matches = (values: unknown[]) => !q || values.join(' ').toLowerCase().includes(q);
  const shownDocs = fileDocs.filter((d) =>
    matches([d.cottage, d.bl, d.file, d.importer, d.carrier, d.goods, d.brand, d.receipt?.number])
  );
  const shownExits = inFile(exits).filter((x) =>
    matches([x.cottage, x.bl, x.file, x.importer, x.carrier, x.goods, x.brand, x.batchId])
  );

  // The screen, the printed page and the Excel file are all made from this one object.
  const report = fileReport({ kind, fileNo, docs: shownDocs, exits: shownExits, getStageOf });
  if (search.trim()) report.meta.push(['فیلتر جست‌وجو', search.trim()]);
  const hasRows = report.sections.some((s) => s.rows.length > 0);

  const fileBatches = inFile(batches);
  const printBatch = (batch: Batch) => {
    const members = batch.docIds.map((id) => docs.find((d) => d.id === id)).filter(Boolean) as EntryDoc[];
    const exit = exits.find((x) => String(x.batchId || '') === String(batch.id));
    printBatchReceipts(batch, members, { exitCottage: exit?.cottage });
  };

  const chip = (active: boolean) =>
    `shrink-0 min-h-[40px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
      active
        ? 'bg-emerald-700 border-emerald-700 text-white'
        : 'bg-[#F3F7F5] dark:bg-white/5 border-[#D7E2DC] dark:border-white/15 text-[#3B4B42] dark:text-slate-300'
    }`;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-lalezar text-lg text-[#17201B] dark:text-slate-100">گزارش‌گیری</h2>
            <p className={`text-[11px] ${muted}`}>چاپ، PDF و اکسل</p>
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className={`${chip(false)} flex items-center gap-1.5`}>
            <X className="w-4 h-4" />
            <span>بستن</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {KINDS.map(({ id, label, hint, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
            className={`flex items-center gap-2.5 text-right p-3 rounded-2xl border cursor-pointer transition-all ${
              kind === id
                ? 'bg-emerald-700 border-emerald-700 text-white shadow-lg shadow-emerald-900/20'
                : 'glass-panel border-[#E2E9E5] dark:border-white/10 text-[#222E28] dark:text-slate-200'
            }`}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="min-w-0">
              <span className="block text-xs font-extrabold">{label}</span>
              <span className="block text-[10px] opacity-75">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      <div className={`${card} space-y-2.5`}>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['ALL', ...fileNos].map((f) => (
            <button key={f} type="button" onClick={() => setFileNo(f)} className={chip(fileNo === f)}>
              {f === 'ALL' ? 'همه پرونده‌ها' : `پرونده ${fa(f)}`}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 ${muted}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جست‌وجو: کوتاژ، بارنامه، کالا، برند، قبض…"
            className="w-full glass-input rounded-xl py-2.5 pr-9 pl-3 text-xs outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!hasRows}
            onClick={() => openReport(report)}
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-cyan-700 text-white text-xs font-extrabold cursor-pointer active:scale-[.98] disabled:opacity-40"
          >
            <Printer className="w-4 h-4" />
            <span>پیش‌نمایش و چاپ / PDF</span>
          </button>
          <button
            type="button"
            disabled={!hasRows}
            onClick={() => void downloadXlsx(report)}
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-xs font-extrabold cursor-pointer active:scale-[.98] disabled:opacity-40"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>خروجی اکسل</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {report.stats?.map(([label, value]) => (
          <div key={label} className={`${card} text-center`}>
            <div className="font-lalezar text-2xl text-emerald-800 dark:text-emerald-300">{fa(value)}</div>
            <div className={`text-[11px] ${muted}`}>{label}</div>
          </div>
        ))}
      </div>

      {kind === 'receipts' && fileBatches.length > 0 && (
        <div className={`${card} space-y-2`}>
          <h3 className="font-lalezar text-base text-[#17201B] dark:text-slate-100">قبض انبار هر تجمیع</h3>
          {fileBatches.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E9E5] dark:border-white/10 p-2.5">
              <div className="min-w-0">
                <bdi dir="ltr" className="block text-xs font-bold break-all text-[#222E28] dark:text-slate-200">{b.id}</bdi>
                <span className={`text-[10px] ${muted}`}>
                  {b.goods} · {fa(b.docIds.length)} سند
                </span>
              </div>
              <button type="button" onClick={() => printBatch(b)} className={`${chip(false)} flex items-center gap-1.5`}>
                <Printer className="w-4 h-4" />
                <span>چاپ</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {report.sections.map((s) => (
        <SectionView key={s.title} section={s} />
      ))}
      {report.notes?.map((n) => (
        <p key={n} className={`text-[11px] ${muted}`}>{fa(n)}</p>
      ))}

      {(kind === 'full' || kind === 'entry') && (
        <MonthlyCottageBarChart docs={docs} currentFileDocs={fileDocs} selectedFileNo={fileNo} />
      )}
    </div>
  );
};
