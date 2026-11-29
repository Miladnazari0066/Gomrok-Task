import type { WorkspaceMembershipSummary } from '../types';

export const COMPANY_HIGHGLOSS_NAME = 'سی تک پارسیان (هایگلاس)';
export const COMPANY_MELAMINE_NAME = 'کفپوش سی تک پارسیان (ملامینه)';

export type CompanyWorkspaceKind = 'highgloss' | 'melamine' | 'other';

export interface CompanyWorkspaceMeta {
  kind: CompanyWorkspaceKind;
  displayName: string;
  shortName: string;
  divisionLabel: string;
  subtitle: string;
  accent: 'emerald' | 'teal' | 'slate';
}

/**
 * Normalizes Persian/Arabic characters and whitespace so company names can be
 * matched reliably regardless of Arabic/Persian keyboard variants.
 */
export function normalizeCompanyName(name: string): string {
  if (!name) return '';
  return name
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, ' ')
    .replace(/[يئ]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[ةۀ]/g, 'ه')
    .replace(/[آأإ]/g, 'ا')
    .replace(/[()\[\]«»\-–—_،,.:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function classifyCompanyWorkspace(name: string): CompanyWorkspaceKind {
  const norm = normalizeCompanyName(name);
  if (!norm) return 'other';

  if (
    norm.includes('کفپوش') ||
    norm.includes('ملامینه') ||
    norm.includes('melamine') ||
    norm.includes('flooring')
  ) {
    return 'melamine';
  }

  if (
    norm.includes('هایگلاس') ||
    norm.includes('های گلاس') ||
    norm.includes('سی تک') ||
    norm.includes('سیتک') ||
    norm.includes('highgloss') ||
    norm.includes('seetec')
  ) {
    return 'highgloss';
  }

  return 'other';
}

export function getCompanyWorkspaceMeta(name?: string | null): CompanyWorkspaceMeta {
  const cleanName = (name || '').trim();
  const kind = classifyCompanyWorkspace(cleanName);

  if (kind === 'highgloss') {
    return {
      kind: 'highgloss',
      displayName: cleanName || COMPANY_HIGHGLOSS_NAME,
      shortName: 'سی تک پارسیان',
      divisionLabel: 'هایگلاس',
      subtitle: 'پنل مستقل اسناد ورود، تجمیع، خروج و ترخیص واحد هایگلاس',
      accent: 'emerald',
    };
  }

  if (kind === 'melamine') {
    return {
      kind: 'melamine',
      displayName: cleanName || COMPANY_MELAMINE_NAME,
      shortName: 'کفپوش سی تک پارسیان',
      divisionLabel: 'ملامینه',
      subtitle: 'پنل مستقل اسناد ورود، تجمیع، خروج و ترخیص واحد کفپوش ملامینه',
      accent: 'teal',
    };
  }

  return {
    kind: 'other',
    displayName: cleanName || 'فضای کاری شرکت',
    shortName: cleanName || 'شرکت',
    divisionLabel: 'پنل مجزا',
    subtitle: 'فضای کاری مستقل با اطلاعات و تنظیمات اختصاصی',
    accent: 'slate',
  };
}

const KIND_ORDER: Record<CompanyWorkspaceKind, number> = {
  highgloss: 0,
  melamine: 1,
  other: 2,
};

export function sortCompanyMemberships(
  memberships: WorkspaceMembershipSummary[]
): WorkspaceMembershipSummary[] {
  return [...memberships].sort((a, b) => {
    const aKind = classifyCompanyWorkspace(a.companyName);
    const bKind = classifyCompanyWorkspace(b.companyName);
    const orderDiff = KIND_ORDER[aKind] - KIND_ORDER[bKind];
    if (orderDiff !== 0) return orderDiff;
    return a.companyName.localeCompare(b.companyName, 'fa');
  });
}

export interface DualCompanyAnalysis {
  hasHighgloss: boolean;
  hasMelamine: boolean;
  highglossMembership: WorkspaceMembershipSummary | null;
  melamineMembership: WorkspaceMembershipSummary | null;
  needsRenamePrimary: boolean;
  primaryCompanyIdToRename: string | null;
  needsCreateMelamine: boolean;
}

/**
 * Pure idempotent decision helper determining whether the dual Seetec Parsian
 * workspaces already exist or need initial automated setup.
 */
export function analyzeDualCompanyState(
  memberships: WorkspaceMembershipSummary[]
): DualCompanyAnalysis {
  const list = Array.isArray(memberships) ? memberships : [];
  const melamineMembership =
    list.find((m) => classifyCompanyWorkspace(m.companyName) === 'melamine') || null;
  const highglossMembership =
    list.find(
      (m) =>
        m.companyId !== melamineMembership?.companyId &&
        classifyCompanyWorkspace(m.companyName) === 'highgloss'
    ) || null;

  // If the account currently has a single legacy company with another name,
  // treat it as the primary company holding existing data so zero records are moved.
  const fallbackPrimary =
    !highglossMembership && list.length === 1 && list[0].companyId !== melamineMembership?.companyId
      ? list[0]
      : null;

  const effectivePrimary = highglossMembership || fallbackPrimary;

  const needsRenamePrimary = Boolean(
    effectivePrimary &&
      effectivePrimary.companyName.trim() !== COMPANY_HIGHGLOSS_NAME &&
      // Only auto-rename if melamine isn't already provisioned (initial migration)
      // OR if the primary company is still using a generic non-canonical name
      (!melamineMembership || !effectivePrimary.companyName.includes('هایگلاس'))
  );

  return {
    hasHighgloss: Boolean(highglossMembership),
    hasMelamine: Boolean(melamineMembership),
    highglossMembership: effectivePrimary,
    melamineMembership,
    needsRenamePrimary,
    primaryCompanyIdToRename: needsRenamePrimary && effectivePrimary ? effectivePrimary.companyId : null,
    needsCreateMelamine: !melamineMembership && Boolean(effectivePrimary),
  };
}
