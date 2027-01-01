import { EntryDoc, Batch, ExitDoc } from '../types';
import { batchReceiptsReport, exitPermitReport } from './report/builders';
import { openReport } from './report/view';

export interface BatchPrintOptions {
  exitCottage?: string;
  ownerCompany?: string;
}

/** Opens the warehouse receipts of a consolidation (preview, print/PDF, Excel). */
export function printBatchReceipts(batch: Batch, memberDocs: EntryDoc[], options: BatchPrintOptions = {}) {
  openReport(batchReceiptsReport(batch, memberDocs, options));
}

/** Opens the exit permit of an exit document (preview, print/PDF, Excel). */
export function printExitReceipts(exitDoc: ExitDoc, batch: Batch | undefined, memberDocs: EntryDoc[]) {
  openReport(exitPermitReport(exitDoc, batch, memberDocs));
}
