/** Minimal, dependency-free .xlsx writer for Report objects (right-to-left, print ready). */
import { Cell, Report, ReportColumn } from './model';

const xml = (v: unknown) =>
  String(v ?? '')
    // characters XML 1.0 cannot carry would make Excel reject the whole file
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const colName = (i: number): string =>
  (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

// Style ids: index into cellXfs below
const S = { title: 1, subtitle: 2, metaLabel: 3, metaValue: 4, section: 5, head: 6, cell: 7, num: 8, totalText: 9, totalNum: 10, note: 11, rtlCell: 12 };

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="7">
<font><sz val="11"/><name val="Tahoma"/></font>
<font><b/><sz val="16"/><color rgb="FF14532D"/><name val="Tahoma"/></font>
<font><sz val="10"/><color rgb="FF475569"/><name val="Tahoma"/></font>
<font><b/><sz val="10"/><color rgb="FF334155"/><name val="Tahoma"/></font>
<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Tahoma"/></font>
<font><sz val="10"/><name val="Tahoma"/></font>
<font><b/><sz val="12"/><color rgb="FF14532D"/><name val="Tahoma"/></font>
</fonts>
<fills count="5">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF14532D"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE8F1EC"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FF94A3B8"/></left><right style="thin"><color rgb="FF94A3B8"/></right><top style="thin"><color rgb="FF94A3B8"/></top><bottom style="thin"><color rgb="FF94A3B8"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="13">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="49" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
<xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="49" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="3" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="3" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right" vertical="top" wrapText="1" readingOrder="2"/></xf>
<xf numFmtId="49" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

/** One worksheet per report section, so every table keeps its own column widths and header. */
function sheetXml(report: Report, sectionIndex: number) {
  const section = report.sections[sectionIndex];
  const columns: ReportColumn[] = section.columns;
  const n = columns.length;
  const last = colName(n - 1);
  const rows: string[] = [];
  const merges: string[] = [];
  let r = 0;

  const textCell = (c: number, v: Cell, s: number) =>
    `<c r="${colName(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
  const blank = (c: number, s: number) => `<c r="${colName(c)}${r}" s="${s}"/>`;
  const push = (cells: string, height?: number) =>
    rows.push(`<row r="${r}"${height ? ` ht="${height}" customHeight="1"` : ''}>${cells}</row>`);
  const banner = (text: string, style: number, height: number) => {
    r++;
    push(textCell(0, text, style) + columns.slice(1).map((_, i) => blank(i + 1, style)).join(''), height);
    if (n > 1) merges.push(`A${r}:${last}${r}`);
  };

  banner(report.title, S.title, 30);
  if (report.subtitle) banner(report.subtitle, S.subtitle, 18);
  if (report.status) banner(report.status.text, S.subtitle, 18);

  const meta: [string, string][] = [
    ...report.meta.map(([k, v]) => [k, v] as [string, string]),
    ...(report.stats || []).map(([k, v]) => [k, String(v)] as [string, string]),
  ];
  const labelSpan = n >= 6 ? 2 : 1;
  meta.forEach(([label, value]) => {
    r++;
    let cells = '';
    for (let c = 0; c < n; c++) {
      if (c === 0) cells += textCell(0, label, S.metaLabel);
      else if (c < labelSpan) cells += blank(c, S.metaLabel);
      else if (c === labelSpan) cells += textCell(c, value, S.metaValue);
      else cells += blank(c, S.metaValue);
    }
    push(cells, 20);
    if (labelSpan > 1) merges.push(`A${r}:${colName(labelSpan - 1)}${r}`);
    if (n - 1 > labelSpan) merges.push(`${colName(labelSpan)}${r}:${last}${r}`);
  });

  r++;
  if (section.title) banner(section.title, S.section, 24);

  r++;
  const totalWeight = columns.reduce((a, c) => a + c.width, 0);
  const sheetWidth = report.landscape ? 170 : 105; // characters
  const widths = columns.map((c) => Math.max(8, Math.round((c.width / totalWeight) * sheetWidth * 10) / 10));
  const headRow = r;
  push(columns.map((col, c) => textCell(c, col.header, S.head)).join(''), 30);

  section.rows.forEach((row) => {
    r++;
    // Excel does not grow rows for wrapped text by itself, so estimate the lines needed
    const lines = Math.max(1, ...row.map((v, c) => Math.ceil(String(v ?? '').length / Math.max(1, widths[c] - 1))));
    push(
      columns
        .map((col, c) => {
          const v = row[c];
          return col.type === 'num' && typeof v === 'number'
            ? `<c r="${colName(c)}${r}" s="${S.num}"><v>${v}</v></c>`
            : textCell(c, v === null || v === undefined || v === '' ? '—' : v, col.type === 'text' ? S.rtlCell : S.cell);
        })
        .join(''),
      Math.max(20, lines * 16)
    );
  });
  const lastDataRow = r;

  if (!section.rows.length) banner(section.emptyText || 'موردی ثبت نشده است', S.cell, 22);

  if (section.totals && section.rows.length) {
    r++;
    push(
      columns
        .map((col, c) => {
          const v = section.totals![c];
          if (col.type === 'num' && typeof v === 'number') {
            // live formula, with the computed value cached for viewers that do not recalculate
            return `<c r="${colName(c)}${r}" s="${S.totalNum}"><f>SUM(${colName(c)}${headRow + 1}:${colName(c)}${lastDataRow})</f><v>${v}</v></c>`;
          }
          return v === null || v === undefined ? blank(c, S.totalText) : textCell(c, v, S.totalText);
        })
        .join(''),
      22
    );
  }

  if (report.notes?.length) {
    r++;
    report.notes.forEach((note) => banner(note, S.note, 32));
  }

  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');

  const body = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0"><pane ySplit="${headRow}" topLeftCell="A${headRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="18"/>
<cols>${cols}</cols>
<sheetData>${rows.join('')}</sheetData>
${merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}
<printOptions horizontalCentered="1"/>
<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="${report.landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>
<headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter>
</worksheet>`;
  return { body, headRow };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Uncompressed ZIP container */
function zip(files: [string, string][]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  files.forEach(([name, content]) => {
    const nameBytes = enc.encode(name);
    const data = enc.encode(content);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(12, 0x21, true); // 1980-01-01
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(14, 0x21, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, nameBytes.length, true);
    dir.setUint32(42, offset, true);

    chunks.push(new Uint8Array(local.buffer), nameBytes, data);
    central.push(new Uint8Array(dir.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  });

  const centralSize = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let p = 0;
  all.forEach((c) => {
    out.set(c, p);
    p += c.length;
  });
  return out;
}

export function buildXlsx(report: Report): Uint8Array {
  const used = new Set<string>();
  const names = report.sections.map((s, i) => {
    const base = (s.title || report.title).replace(/[\[\]:*?/\\]/g, ' ').trim().slice(0, 28) || `برگه ${i + 1}`;
    let name = base;
    for (let k = 2; used.has(name); k++) name = `${base.slice(0, 26)} ${k}`;
    used.add(name);
    return name;
  });
  const sheets = report.sections.map((_, i) => sheetXml(report, i));
  const NS = 'http://schemas.openxmlformats.org';

  return zip([
    [
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
        .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
        .join('')}</Types>`,
    ],
    [
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      'xl/workbook.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${names
        .map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join('')}</sheets><definedNames>${sheets
        .map((s, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${xml(names[i].replace(/'/g, "''"))}'!$${s.headRow}:$${s.headRow}</definedName>`)
        .join('')}</definedNames></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${NS}/package/2006/relationships">${sheets
        .map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
        .join('')}<Relationship Id="rId${sheets.length + 1}" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s.body] as [string, string]),
  ]);
}
