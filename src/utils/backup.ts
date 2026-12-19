import { AllAppData } from '../services/db';
import { CustomsLetter } from '../types';
import { normalizeAllDataPayload } from './storage';

export interface ParsedBackupRestore {
  data: AllAppData;
  letters: CustomsLetter[];
  includesLetters: boolean;
  hasCompanyScope: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function parseBackupForRestore(
  input: unknown,
  companyId: string,
  currentLetters: CustomsLetter[]
): ParsedBackupRestore {
  if (!isRecord(input)) {
    throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  }
  if (input.app && input.app !== 'CustomsTerminal') {
    throw new Error('این فایل پشتیبان متعلق به برنامهٔ مدیریت کارهای گمرک نیست.');
  }
  if (input.companyId && input.companyId !== companyId) {
    throw new Error('این پشتیبان متعلق به شرکت دیگری است و برای شرکت فعلی بازیابی نمی‌شود.');
  }
  if (input.data !== undefined && !isRecord(input.data)) {
    throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  }

  const payload = (input.data ?? input) as Record<string, unknown>;
  if (
    !Array.isArray(payload.docs) &&
    !Array.isArray(payload.exits) &&
    !Array.isArray(payload.batches)
  ) {
    throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  }

  const data = normalizeAllDataPayload({
    docs: Array.isArray(payload.docs) ? payload.docs : [],
    batches: Array.isArray(payload.batches) ? payload.batches : [],
    exits: Array.isArray(payload.exits) ? payload.exits : [],
    labRecords: Array.isArray(payload.labRecords) ? payload.labRecords : [],
    physicalExits: Array.isArray(payload.physicalExits) ? payload.physicalExits : [],
    dailyTasks: Array.isArray(payload.dailyTasks) ? payload.dailyTasks : [],
    notificationStates: Array.isArray(payload.notificationStates) ? payload.notificationStates : [],
    importers: Array.isArray(payload.importers) ? payload.importers : [],
    carriers: Array.isArray(payload.carriers) ? payload.carriers : [],
    goodsList: Array.isArray(payload.goodsList) ? payload.goodsList : [],
    brands: Array.isArray(payload.brands) ? payload.brands : [],
  });
  const includesLetters = Array.isArray(payload.customsLetters);
  let letters = currentLetters;
  if (Array.isArray(payload.customsLetters)) {
    letters = payload.customsLetters.filter(
      (letter: unknown): letter is CustomsLetter =>
        isRecord(letter) &&
        typeof letter.id === 'string' &&
        typeof letter.title === 'string' &&
        typeof letter.imageUrl === 'string' &&
        typeof letter.createdAt === 'number'
    );
  }

  return {
    data,
    letters,
    includesLetters,
    hasCompanyScope: Boolean(input.companyId),
  };
}
