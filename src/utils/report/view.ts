/** Full-screen A4 preview with "print / save as PDF" and "Excel" actions. */
import { esc, fa, fmtJ, todayJ } from '../jalali';
import { Cell, Report, ReportColumn, ReportSection } from './model';
import { buildXlsx } from './xlsx';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const group = (n: number) => fa(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));

function formatCell(v: Cell, col: ReportColumn): string {
  if (v === null || v === undefined || v === '') return '—';
  if (col.type === 'num' && typeof v === 'number') return group(v);
  if (col.type === 'code') return `<bdi dir="ltr">${esc(String(v))}</bdi>`;
  if (col.type === 'id' || col.type === 'date') return `<bdi>${fa(esc(String(v)))}</bdi>`;
  return fa(esc(String(v)));
}

function sectionHtml(s: ReportSection): string {
  const total = s.columns.reduce((a, c) => a + c.width, 0);
  const cols = s.columns.map((c) => `<col style="width:${((c.width / total) * 100).toFixed(2)}%">`).join('');
  const rows = s.rows.length
    ? s.rows
        .map((row) => `<tr>${s.columns.map((c, i) => `<td class="t-${c.type}">${formatCell(row[i], c)}</td>`).join('')}</tr>`)
        .join('')
    : `<tr><td colspan="${s.columns.length}" class="rpt-empty">${esc(s.emptyText || 'موردی ثبت نشده است')}</td></tr>`;
  // Totals live in tbody: a <tfoot> would be repeated on every printed page.
  const totals =
    s.totals && s.rows.length
      ? `<tr class="rpt-total">${s.columns
          .map((c, i) => {
            const v = s.totals![i];
            return `<td>${v === null || v === undefined ? '' : formatCell(v, c)}</td>`;
          })
          .join('')}</tr>`
      : '';
  return `<table class="rpt-table"><colgroup>${cols}</colgroup>
    <thead>
      ${s.title ? `<tr class="rpt-section"><th colspan="${s.columns.length}">${fa(esc(s.title))}</th></tr>` : ''}
      <tr class="rpt-head">${s.columns.map((c) => `<th>${esc(c.header)}</th>`).join('')}</tr>
    </thead>
    <tbody>${rows}${totals}</tbody>
  </table>`;
}

export function reportSheetHtml(report: Report): string {
  return `<div class="rpt-sheet${report.landscape ? ' rpt-landscape' : ''}" dir="rtl">
    <div class="rpt-top">
      <div>
        <div class="rpt-title">${fa(esc(report.title))}</div>
        ${report.subtitle ? `<div class="rpt-subtitle">${fa(esc(report.subtitle))}</div>` : ''}
      </div>
      <div class="rpt-date">تاریخ تهیه<b>${fmtJ(todayJ())}</b></div>
    </div>
    ${report.meta.length ? `<div class="rpt-meta">${report.meta
      .map(([k, v, type]) => `<div><span>${esc(k)}</span><b>${type === 'code' && v ? `<bdi dir="ltr">${esc(v)}</bdi>` : fa(esc(v || '—'))}</b></div>`)
      .join('')}</div>` : ''}
    ${report.stats?.length ? `<div class="rpt-stats">${report.stats.map(([k, v]) => `<div><b>${group(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>` : ''}
    ${report.status ? `<div class="rpt-status ${report.status.ok ? 'ok' : 'warn'}">${fa(esc(report.status.text))}</div>` : ''}
    ${report.sections.map(sectionHtml).join('')}
    ${report.notes?.length ? `<div class="rpt-notes">${report.notes.map((x) => `<p>${fa(esc(x))}</p>`).join('')}</div>` : ''}
    ${report.signatures?.length ? `<div class="rpt-signs">${report.signatures.map((x) => `<div><span>${esc(x)}</span><i>نام، امضا و تاریخ</i></div>`).join('')}</div>` : ''}
    <div class="rpt-foot">سامانه مدیریت کارهای گمرک</div>
  </div>`;
}

const CSS = `
#rpt-overlay{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#334155;font-family:'Vazirmatn',Tahoma,sans-serif}
#rpt-overlay .rpt-bar{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;background:#0f172a}
#rpt-overlay .rpt-bar div{display:flex;gap:8px}
#rpt-overlay .rpt-bar button{min-height:44px;padding:0 14px;border:0;border-radius:12px;font:700 13px 'Vazirmatn',Tahoma,sans-serif;color:#fff;background:#475569;cursor:pointer}
#rpt-overlay .rpt-bar button.pdf{background:#0e7490}
#rpt-overlay .rpt-bar button.xls{background:#15803d}
#rpt-overlay .rpt-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y pinch-zoom;padding:12px 8px calc(env(safe-area-inset-bottom,0px) + 24px)}
.rpt-sheet{width:794px;margin:0 auto;padding:40px;box-sizing:border-box;background:#fff;color:#0f172a;box-shadow:0 10px 40px rgba(0,0,0,.35);font-size:12px;line-height:1.7;text-align:right}
.rpt-sheet.rpt-landscape{width:1123px}
.rpt-sheet *{box-sizing:border-box}
.rpt-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:10px;border-bottom:3px solid #14532d}
.rpt-title{font-size:20px;font-weight:800;color:#14532d}
.rpt-subtitle{font-size:12px;color:#475569}
.rpt-date{text-align:left;font-size:10px;color:#64748b;white-space:nowrap}
.rpt-date b{display:block;font-size:13px;color:#0f172a}
.rpt-meta{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;margin-top:10px}
.rpt-meta div{display:flex;gap:8px;padding:3px 0;border-bottom:1px solid #e2e8f0}
.rpt-meta span{color:#64748b;white-space:nowrap}
.rpt-meta b{overflow-wrap:anywhere}
.rpt-stats{display:flex;gap:8px;margin-top:12px}
.rpt-stats div{flex:1;text-align:center;padding:6px 4px;border:1px solid #cbd5e1;border-radius:8px;break-inside:avoid}
.rpt-stats b{display:block;font-size:18px;color:#14532d}
.rpt-stats span{font-size:10px;color:#475569}
.rpt-status{margin-top:12px;padding:7px 12px;border-radius:8px;border:2px solid;font-weight:800;text-align:center}
.rpt-status.ok{color:#166534;border-color:#16a34a}
.rpt-status.warn{color:#92400e;border-color:#d97706;border-style:dashed}
.rpt-table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:14px}
.rpt-sheet .rpt-table th,.rpt-sheet .rpt-table td{border:1px solid #94a3b8;padding:5px 6px;text-align:center;vertical-align:middle;overflow-wrap:anywhere;color:#0f172a}
.rpt-sheet .rpt-table thead{display:table-header-group}
.rpt-sheet .rpt-table .rpt-section th{border:0;border-bottom:1px solid #94a3b8;text-align:right;font-size:13px;font-weight:800;color:#14532d;padding:4px 0}
.rpt-sheet .rpt-table .rpt-head th{background:#14532d;color:#fff;font-size:11px;font-weight:700}
.rpt-table td{font-size:11px}
.rpt-landscape .rpt-table td{font-size:10px}
.rpt-sheet.rpt-landscape .rpt-table th,.rpt-sheet.rpt-landscape .rpt-table td{padding:4px 2px}
.rpt-sheet.rpt-landscape .rpt-table .rpt-head th{font-size:10px}
.rpt-sheet.rpt-landscape .rpt-table .rpt-section th{padding:4px 0}
.rpt-table tbody tr{break-inside:avoid;page-break-inside:avoid}
.rpt-table tbody tr:nth-child(even) td{background:#f8fafc}
.rpt-table tbody tr.rpt-total td{background:#e8f1ec;font-weight:800}
.rpt-table td.t-code,.rpt-table td.t-id{font-weight:700}
.rpt-table td.rpt-empty{padding:18px;color:#64748b}
.rpt-notes{margin-top:12px;font-size:11px;color:#334155}
.rpt-notes p{margin:2px 0}
.rpt-signs{display:flex;gap:16px;margin-top:28px;break-inside:avoid;page-break-inside:avoid}
.rpt-signs div{flex:1;height:84px;border:1px solid #94a3b8;border-radius:8px;padding:6px;text-align:center;display:flex;flex-direction:column;justify-content:space-between}
.rpt-signs span{font-weight:800}
.rpt-signs i{font-style:normal;font-size:9px;color:#94a3b8}
.rpt-foot{margin-top:18px;padding-top:6px;border-top:1px solid #cbd5e1;font-size:9px;color:#94a3b8;text-align:center}
@media print{
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  html,body{height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important}
  body::before,body::after{display:none!important}
  body>*:not(#rpt-overlay){display:none!important}
  #rpt-overlay{position:static;display:block;background:#fff}
  #rpt-overlay .rpt-bar{display:none!important}
  #rpt-overlay .rpt-scroll{overflow:visible;padding:0}
  #rpt-overlay .rpt-sheet{zoom:1!important;width:auto;margin:0;padding:0;box-shadow:none}
}
`;

function pageCss(landscape?: boolean) {
  return `@media print{@page{size:A4 ${landscape ? 'landscape' : 'portrait'};margin:11mm 10mm 14mm;
    @bottom-center{content:"صفحه " counter(page,persian) " از " counter(pages,persian);font:9px Tahoma,sans-serif;color:#64748b}}}`;
}

export async function downloadXlsx(report: Report) {
  const name = `${report.fileName.replace(/[\\/:*?"<>|]+/g, '-')}.xlsx`;
  const blob = new Blob([buildXlsx(report) as BlobPart], { type: XLSX_MIME });

  // On phones the share sheet is the reliable way to save or send a file (also inside an installed PWA).
  if (window.matchMedia?.('(pointer: coarse)').matches && typeof File === 'function' && navigator.canShare) {
    const file = new File([blob], name, { type: XLSX_MIME });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: report.title });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return; // user closed the sheet
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function openReport(report: Report) {
  document.getElementById('rpt-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'rpt-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', report.title);
  overlay.dir = 'rtl';
  overlay.innerHTML = `<style>${CSS}${pageCss(report.landscape)}</style>
    <div class="rpt-bar">
      <button type="button" data-act="close">✕ بستن</button>
      <div>
        <button type="button" class="xls" data-act="xlsx">اکسل</button>
        <button type="button" class="pdf" data-act="print">چاپ / PDF</button>
      </div>
    </div>
    <div class="rpt-scroll">${reportSheetHtml(report)}</div>`;

  const sheet = overlay.querySelector<HTMLElement>('.rpt-sheet')!;
  const fit = () => {
    const pageWidth = report.landscape ? 1123 : 794;
    sheet.style.zoom = String(Math.min(1, (window.innerWidth - 16) / pageWidth));
  };

  const previousTitle = document.title;
  const close = () => {
    overlay.remove();
    document.title = previousTitle;
    document.body.style.overflow = previousOverflow;
    window.removeEventListener('resize', fit);
    window.removeEventListener('keydown', onKey, true);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };

  overlay.addEventListener('click', (e) => {
    e.stopPropagation();
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'close') close();
    if (act === 'print') window.print();
    if (act === 'xlsx') void downloadXlsx(report);
  });

  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.title = report.fileName; // suggested file name when saving as PDF
  document.body.appendChild(overlay);
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', onKey, true);
}
