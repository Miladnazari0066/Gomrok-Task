/** One description of a report, used by the on-screen preview, the printed page and the Excel file. */
export type ColumnType =
  | 'text' // Persian text
  | 'id' // customs / file numbers: Persian digits on paper
  | 'code' // BL, receipt and batch codes: kept exactly as typed
  | 'num' // real numbers (summable in Excel)
  | 'date';

export interface ReportColumn {
  header: string;
  type: ColumnType;
  /** relative width */
  width: number;
}

export type Cell = string | number | null | undefined;

export interface ReportSection {
  title?: string;
  columns: ReportColumn[];
  rows: Cell[][];
  /** one value per column; null leaves the cell empty */
  totals?: Cell[];
  emptyText?: string;
}

export interface Report {
  title: string;
  subtitle?: string;
  fileName: string;
  landscape?: boolean;
  /** 'code' keeps BL / consolidation codes exactly as typed */
  meta: [label: string, value: string, type?: 'code'][];
  stats?: [string, number][];
  status?: { text: string; ok: boolean };
  sections: ReportSection[];
  notes?: string[];
  signatures?: string[];
}
