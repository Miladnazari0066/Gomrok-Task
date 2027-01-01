/** Turns app data into Report objects. */
import { Batch, EntryDoc, ExitDoc, JalaliDate } from '../../types';
import { en, pad2, todayJ } from '../jalali';
import { Cell, Report, ReportSection } from './model';

const text = (v: unknown) => String(v ?? '').trim();
const int = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const uniq = (values: unknown[]) => Array.from(new Set(values.map(text).filter(Boolean)));
const date = (d?: JalaliDate | null) => (d ? `${d.jy}/${pad2(d.jm)}/${pad2(d.jd)}` : '');
const stamp = () => date(todayJ()).replace(/\//g, '-');
const goodsBrand = (goods: unknown, brand: unknown) =>
  [text(goods), text(brand) ? `(${text(brand)})` : ''].filter(Boolean).join(' ');

/** Item count typed by the user; only a clean whole number takes part in totals. */
const itemCount = (v: unknown): Cell => {
  const raw = en(text(v));
  return /^\d+$/.test(raw) ? Number(raw) : text(v);
};
const totalOf = (values: Cell[]): Cell =>
  values.every((v) => typeof v === 'number' || v === '') ? sum(values.map((v) => Number(v) || 0)) : null;

export const STAGE_LABELS: Record<number, string> = {
  1: 'در حال تخلیه',
  2: 'در انتظار صورت‌حساب و قبض انبار',
  3: 'در حال تکمیل مدارک',
  4: 'کامل',
  5: 'در تجمیع',
  6: 'آماده خروج',
};

export function exitStatus(x: ExitDoc): string {
  const labDone = Boolean(x.lab?.reusedFrom || x.lab?.tested);
  if (!x.route) return 'تعیین مسیر نشده';
  if (x.route === 'red' && !x.evaluator?.done) return 'در انتظار ارزیاب';
  if (!x.jihad?.done) return 'در انتظار جهاد';
  if (x.lab?.needed && !labDone) return 'در انتظار آزمایشگاه';
  if (!x.expert?.done) return 'در انتظار کارشناس';
  if (!x.gate?.done) return 'آماده درب خروج';
  if (!x.invoice?.paid) return 'خارج شده، تسویه نشده';
  return 'مختومه';
}

export function entrySection(docs: EntryDoc[], getStageOf: (d: EntryDoc) => number, title = 'اسناد ورود'): ReportSection {
  return {
    title,
    emptyText: 'هیچ سند ورودی ثبت نشده است',
    columns: [
      { header: 'ردیف', type: 'id', width: 5 },
      { header: 'کوتاژ', type: 'id', width: 9 },
      { header: 'بارنامه', type: 'code', width: 13 },
      { header: 'پرونده', type: 'id', width: 6 },
      { header: 'صاحب کالا', type: 'text', width: 21 },
      { header: 'کالا (برند)', type: 'text', width: 21 },
      { header: 'تریلی', type: 'num', width: 5 },
      { header: 'تخلیه‌شده', type: 'num', width: 7 },
      { header: 'پالت', type: 'num', width: 5 },
      { header: 'تاریخ تخلیه', type: 'date', width: 10 },
      { header: 'وضعیت', type: 'text', width: 9 },
    ],
    rows: docs.map((d, i) => [
      i + 1,
      text(d.cottage),
      text(d.bl),
      text(d.file),
      text(d.importer),
      goodsBrand(d.goods, d.brand),
      int(d.trailers),
      int(d.unloaded),
      int(d.pallets),
      date(d.unloadDate),
      STAGE_LABELS[getStageOf(d)] || '',
    ]),
    totals: [
      'جمع', null, null, null, null, null,
      sum(docs.map((d) => int(d.trailers))),
      sum(docs.map((d) => int(d.unloaded))),
      sum(docs.map((d) => int(d.pallets))),
      null, null,
    ],
  };
}

export function exitSection(exits: ExitDoc[], title = 'اسناد خروج'): ReportSection {
  const mark = (done?: boolean) => (done ? '✓' : '✗');
  return {
    title,
    emptyText: 'هیچ سند خروجی ثبت نشده است',
    columns: [
      { header: 'ردیف', type: 'id', width: 5 },
      { header: 'کوتاژ خروج', type: 'id', width: 9 },
      { header: 'کد تجمیع', type: 'code', width: 21 },
      { header: 'صاحب کالا', type: 'text', width: 17 },
      { header: 'کالا (برند)', type: 'text', width: 15 },
      { header: 'تریلی', type: 'num', width: 5 },
      { header: 'پالت', type: 'num', width: 5 },
      { header: 'مسیر', type: 'text', width: 5 },
      { header: 'ارزیاب', type: 'text', width: 6 },
      { header: 'جهاد', type: 'text', width: 5 },
      { header: 'آزمایشگاه', type: 'text', width: 8 },
      { header: 'کارشناس', type: 'text', width: 7 },
      { header: 'درب خروج', type: 'text', width: 7 },
      { header: 'تسویه مالی', type: 'text', width: 7 },
      { header: 'وضعیت', type: 'text', width: 11 },
    ],
    rows: exits.map((x, i) => [
      i + 1,
      text(x.cottage),
      text(x.batchId),
      text(x.importer),
      goodsBrand(x.goods, x.brand),
      int(x.trailers),
      int(x.pallets),
      x.route === 'red' ? 'قرمز' : x.route === 'yellow' ? 'زرد' : '',
      x.route === 'yellow' ? 'عدم نیاز' : mark(x.evaluator?.done),
      mark(x.jihad?.done),
      !x.lab?.needed ? 'عدم نیاز' : x.lab.tested || x.lab.reusedFrom ? 'تأیید' : 'در انتظار',
      mark(x.expert?.done),
      x.gate?.done ? 'خارج شد' : 'منتظر',
      x.invoice?.paid ? 'تسویه' : 'بدهکار',
      exitStatus(x) + (x.partialExit?.isPartial ? ` — خروج ${x.partialExit.exitPercent}٪` : ''),
    ]),
    totals: [
      'جمع', null, null, null, null,
      sum(exits.map((x) => int(x.trailers))),
      sum(exits.map((x) => int(x.pallets))),
      null, null, null, null, null, null, null, null,
    ],
  };
}

export function receiptSection(docs: EntryDoc[], title = 'صورت قبض‌های انبار'): ReportSection {
  const counts = docs.map((d) => itemCount(d.receipt?.count));
  return {
    title,
    emptyText: 'هیچ قبض انباری ثبت نشده است',
    columns: [
      { header: 'ردیف', type: 'id', width: 7 },
      { header: 'شماره قبض انبار', type: 'code', width: 17 },
      { header: 'کوتاژ ورود', type: 'id', width: 12 },
      { header: 'بارنامه', type: 'code', width: 16 },
      { header: 'کالا (برند)', type: 'text', width: 22 },
      { header: 'تعداد اقلام', type: 'num', width: 9 },
      { header: 'تعداد پالت', type: 'num', width: 9 },
      { header: 'تاریخ تخلیه', type: 'date', width: 11 },
    ],
    rows: docs.map((d, i) => [
      i + 1,
      text(d.receipt?.number),
      text(d.cottage),
      text(d.bl),
      goodsBrand(d.goods, d.brand),
      counts[i],
      int(d.pallets),
      date(d.unloadDate),
    ]),
    totals: ['جمع', null, null, null, null, totalOf(counts), sum(docs.map((d) => int(d.pallets))), null],
  };
}

export type FileReportKind = 'full' | 'entry' | 'exit' | 'receipts';

export function fileReport(options: {
  kind: FileReportKind;
  fileNo: string; // 'ALL' for every file
  docs: EntryDoc[];
  exits: ExitDoc[];
  getStageOf: (d: EntryDoc) => number;
}): Report {
  const { kind, fileNo, docs, exits, getStageOf } = options;
  const fileLabel = fileNo === 'ALL' ? 'همه پرونده‌ها' : fileNo;
  const titles: Record<FileReportKind, string> = {
    full: 'گزارش کامل ورود و خروج کالا',
    entry: 'گزارش اسناد ورود کالا',
    exit: 'گزارش اسناد خروج کالا',
    receipts: 'صورت قبض‌های انبار',
  };
  const showEntry = kind === 'full' || kind === 'entry';
  const showExit = kind === 'full' || kind === 'exit';
  const source: { importer: string; goods: string }[] =
    kind === 'exit' ? exits : kind === 'full' ? [...docs, ...exits] : docs;
  const withReceipt = docs.filter((d) => text(d.receipt?.number));

  const sections: ReportSection[] = [];
  if (showEntry) sections.push(entrySection(docs, getStageOf));
  if (showExit) sections.push(exitSection(exits));
  if (kind === 'receipts') sections.push(receiptSection(withReceipt));

  const stats: [string, number][] = [];
  if (showEntry) {
    stats.push(['سند ورود', docs.length], ['پالت ورودی', sum(docs.map((d) => int(d.pallets)))]);
  }
  if (showExit) {
    stats.push(['سند خروج', exits.length], ['پالت خروجی', sum(exits.map((x) => int(x.pallets)))]);
  }
  if (kind === 'receipts') {
    stats.push(['قبض انبار', withReceipt.length], ['پالت', sum(withReceipt.map((d) => int(d.pallets)))]);
  }

  const missing = docs.length - withReceipt.length;
  return {
    title: titles[kind],
    subtitle: fileNo === 'ALL' ? 'همه پرونده‌ها' : `پرونده شماره ${fileNo}`,
    fileName: `${titles[kind]} - ${fileLabel} - ${stamp()}`,
    landscape: kind !== 'receipts',
    meta: [
      ['شماره پرونده', fileLabel],
      ['صاحب کالا', uniq(source.map((d) => d.importer)).join('، ')],
      ['نوع کالا', uniq(source.map((d) => d.goods)).join('، ')],
    ],
    stats,
    sections,
    notes: kind === 'receipts' && missing > 0 ? [`${missing} سند ورود هنوز قبض انبار ندارد و در این صورت نیامده است.`] : undefined,
    signatures: ['تهیه‌کننده', 'مسئول انبار', 'تأیید مدیر'],
  };
}

export function batchReceiptsReport(
  batch: Batch,
  memberDocs: EntryDoc[],
  options: { exitCottage?: string; ownerCompany?: string } = {}
): Report {
  const owner = text(options.ownerCompany) || uniq(memberDocs.map((d) => d.importer)).join(' / ');
  const goods = text(batch.goods) || uniq(memberDocs.map((d) => d.goods)).join(' / ');
  const pallets = sum(memberDocs.map((d) => int(d.pallets)));
  const section = receiptSection(memberDocs, 'قبض‌های انبار تجمیع');
  return {
    title: 'قبض‌های انبار تجمیع‌شده',
    subtitle: owner,
    fileName: `قبض انبار - ${text(batch.id)}`,
    meta: [
      ['کد تجمیع', text(batch.id), 'code'],
      ['کوتاژ خروج', text(options.exitCottage)],
      ['صاحب کالا', owner],
      ['نوع کالا', goods],
      ['شماره پرونده', text(batch.file)],
      ['تاریخ تجمیع', date(batch.createdAt)],
    ],
    stats: [['تعداد قبض انبار', memberDocs.filter((d) => text(d.receipt?.number)).length], ['تعداد پالت', pallets]],
    sections: [section],
    signatures: ['تحویل‌دهنده (انبار)', 'تحویل‌گیرنده', 'تأیید مدیر'],
  };
}

export function exitPermitReport(exitDoc: ExitDoc, batch: Batch | undefined, memberDocs: EntryDoc[]): Report {
  // The permit is only stamped as approved once the customs steps before the gate are complete.
  const ready = ['آماده درب خروج', 'خارج شده، تسویه نشده', 'مختومه'].includes(exitStatus(exitDoc));
  const p = exitDoc.partialExit;
  return {
    title: 'مجوز خروج کالا',
    subtitle: 'پروانه و قبض‌های خروج کالا از پایانه گمرک',
    fileName: `مجوز خروج - ${text(exitDoc.cottage)}`,
    meta: [
      ['کوتاژ خروج', text(exitDoc.cottage)],
      ['بارنامه خروج', text(exitDoc.bl), 'code'],
      ['شماره پرونده', text(exitDoc.file)],
      ['کد تجمیع', text(exitDoc.batchId || batch?.id), 'code'],
      ['شرکت واردکننده', text(exitDoc.importer)],
      ['شرکت حمل‌ونقل', text(exitDoc.carrier)],
      ['نوع کالا', text(exitDoc.goods)],
      ['برند', text(exitDoc.brand)],
    ],
    stats: [['تریلی', int(exitDoc.trailers)], ['پالت این مجوز', int(exitDoc.pallets)], ['قبض انبار', memberDocs.length]],
    status: ready
      ? { ok: true, text: '✓ تشریفات گمرکی خروج تأیید شده است' }
      : { ok: false, text: `پیش‌نویس — فاقد اعتبار خروج (${exitStatus(exitDoc)})` },
    sections: [receiptSection(memberDocs, 'اقلام و قبض‌های انبار')],
    notes: p?.isPartial
      ? [
          `خروج درصدی: سهم این مجوز ${p.exitPercent}٪ (${p.exitPallets} پالت)؛ باقی‌مانده در انبار ${p.remainingPercent}٪ (${p.remainingPallets} پالت) از مجموع ${p.totalPallets} پالت.`,
          'جمع جدول مربوط به کل اقلام تجمیع است.',
        ]
      : undefined,
    signatures: ['مسئول انبار', 'راننده / نماینده حمل', 'مأمور درب خروج'],
  };
}

export interface CommodityRow {
  /** every distinct goods (brand) and owner that fell into the group */
  goodsList: string[];
  importerList: string[];
  files: string[];
  entryDocsCount: number;
  totalTrailers: number;
  unloadedTrailers: number;
  totalPallets: number;
  exitDocsCount: number;
  gateExitedCount: number;
}

export function commodityReport(items: CommodityRow[], groupBy: 'goods_brand' | 'importer' | 'file', search = ''): Report {
  const label = { goods_brand: 'نوع کالا و برند', importer: 'صاحب کالا', file: 'شماره پرونده' }[groupBy];
  const total = (pick: (i: CommodityRow) => number) => sum(items.map(pick));
  const name = (i: CommodityRow) =>
    (groupBy === 'goods_brand' ? i.goodsList : groupBy === 'importer' ? i.importerList : i.files).join('، ') ||
    'بدون پرونده';
  return {
    title: 'خلاصه تفکیکی کالاها',
    subtitle: `به تفکیک ${label}`,
    fileName: `خلاصه کالاها - ${label} - ${stamp()}`,
    landscape: true,
    meta: search.trim() ? [['فیلتر جست‌وجو', search.trim()]] : [],
    stats: [
      ['گروه', items.length],
      ['سند ورود', total((i) => i.entryDocsCount)],
      ['سند خروج', total((i) => i.exitDocsCount)],
      ['پالت ورودی', total((i) => i.totalPallets)],
    ],
    sections: [
      {
        title: 'خلاصه کالاها',
        columns: [
          { header: 'ردیف', type: 'id', width: 4 },
          { header: label, type: groupBy === 'file' ? 'id' : 'text', width: 18 },
          // the grouping key is not repeated in the detail columns
          { header: groupBy === 'importer' ? 'کالا' : 'صاحب کالا', type: 'text', width: 18 },
          { header: 'پرونده‌ها', type: 'id', width: 12 },
          { header: 'سند ورود', type: 'num', width: 7 },
          { header: 'تریلی', type: 'num', width: 7 },
          { header: 'تخلیه‌شده', type: 'num', width: 7 },
          { header: 'پالت ورودی', type: 'num', width: 8 },
          { header: 'سند خروج', type: 'num', width: 7 },
          { header: 'خارج‌شده', type: 'num', width: 7 },
        ],
        rows: items.map((i, n) => [
          n + 1,
          name(i),
          (groupBy === 'importer' ? i.goodsList : i.importerList).join('، '),
          i.files.join('، '),
          i.entryDocsCount,
          i.totalTrailers,
          i.unloadedTrailers,
          i.totalPallets,
          i.exitDocsCount,
          i.gateExitedCount,
        ]),
        totals: [
          'جمع', null, null, null,
          total((i) => i.entryDocsCount),
          total((i) => i.totalTrailers),
          total((i) => i.unloadedTrailers),
          total((i) => i.totalPallets),
          total((i) => i.exitDocsCount),
          total((i) => i.gateExitedCount),
        ],
      },
    ],
  };
}
