import { ENTITY_SLOT_OVERRIDES } from './entityTypes';
import { unionLevel } from './industries';
import type {
  EntityType,
  IndustryCode,
  RequirementLevel,
  UploadSlotDef,
  UploadedFile,
} from './types';

export const UPLOAD_SLOTS: UploadSlotDef[] = [
  {
    slotId: 'fs_statements',
    nameKo: '표준재무제표증명',
    phase: 'primary',
    allowedExt: ['pdf', 'xlsx', 'xls', 'csv'],
    periodHint: '최근 3개년',
    commonLevel: 'required',
  },
  {
    slotId: 'trial_balance',
    nameKo: '합계잔액시산표',
    phase: 'primary',
    allowedExt: ['xlsx', 'xls', 'csv'],
    periodHint: '월별/연도별',
    commonLevel: 'required',
  },
  {
    slotId: 'vat_returns',
    nameKo: '부가가치세 과세표준·신고서',
    phase: 'primary',
    allowedExt: ['pdf', 'xlsx', 'xls'],
    periodHint: '분기/반기',
    commonLevel: 'required',
  },
  {
    slotId: 'tax_adjustment',
    nameKo: '법인세/종합소득세 세무조정계산서',
    phase: 'primary',
    allowedExt: ['pdf', 'xlsx', 'xls'],
    periodHint: '최근 3개년',
    commonLevel: 'required',
  },
  {
    slotId: 'ar_aging',
    nameKo: '외상매출금 연령분석표',
    phase: 'primary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '기준일 현재',
    commonLevel: 'required',
  },
  {
    slotId: 'suspense_ledger',
    nameKo: '가지급금·가수금 계정별 원장',
    phase: 'primary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '기준일 현재',
    commonLevel: 'required',
  },
  {
    slotId: 'bank_txns',
    nameKo: '전 계좌 통장 거래내역',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv'],
    periodHint: '최근 1년',
    commonLevel: 'required',
  },
  {
    slotId: 'card_txns',
    nameKo: '법인카드 사용내역',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv'],
    periodHint: '최근 1년',
    commonLevel: 'required',
  },
  {
    slotId: 'lease_contracts',
    nameKo: '임대차계약서',
    phase: 'secondary',
    allowedExt: ['pdf'],
    periodHint: '현재 유효분',
    commonLevel: 'required',
  },
  {
    slotId: 'rental_contracts',
    nameKo: '리스·렌탈 계약서',
    phase: 'secondary',
    allowedExt: ['pdf'],
    periodHint: '현재 유효분',
    commonLevel: 'optional',
  },
  {
    slotId: 'loan_schedule',
    nameKo: '대출 원리금 상환 스케줄',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '현재 유효분',
    commonLevel: 'required',
  },
  {
    slotId: 'cash_daily',
    nameKo: '자금일보/자금수지표',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '최근',
    commonLevel: 'optional',
  },
  {
    slotId: 'payroll',
    nameKo: '월별 급여대장',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv'],
    periodHint: '최근 1년',
    commonLevel: 'required',
    sensitive: true,
  },
  {
    slotId: 'org_roster',
    nameKo: '임직원 명부·조직도',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '현재',
    commonLevel: 'required',
    sensitive: true,
  },
  {
    slotId: 'insurance_notices',
    nameKo: '4대 보험 가입·고지',
    phase: 'secondary',
    allowedExt: ['pdf', 'xlsx', 'xls'],
    periodHint: '최근 1년',
    commonLevel: 'required',
    sensitive: true,
  },
  {
    slotId: 'retirement',
    nameKo: '퇴직급여·퇴직연금 납입',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '최근',
    commonLevel: 'optional',
    sensitive: true,
  },
  {
    slotId: 'sales_purchase_summary',
    nameKo: '매출처·매입처 합계표',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '최근 1년',
    commonLevel: 'optional',
  },
  {
    slotId: 'purchase_unit_orders',
    nameKo: '원재료·상품 매입 단가·발주',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv'],
    periodHint: '최근 1년',
    commonLevel: 'na',
  },
  {
    slotId: 'cogs_statement',
    nameKo: '제조원가/공사원가명세서',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '해당 연도',
    commonLevel: 'na',
  },
  {
    slotId: 'inventory',
    nameKo: '재고수불·기말재고',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv'],
    periodHint: '기말',
    commonLevel: 'na',
  },
  {
    slotId: 'project_pl',
    nameKo: '프로젝트·현장·제품별 손익',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '최근',
    commonLevel: 'optional',
  },
  {
    slotId: 'ap_statement',
    nameKo: '외상매입금 명세서',
    phase: 'secondary',
    allowedExt: ['xlsx', 'xls', 'csv', 'pdf'],
    periodHint: '현재',
    commonLevel: 'optional',
  },
  {
    slotId: 'biz_reg_cert',
    nameKo: '사업자등록증',
    phase: 'aux',
    allowedExt: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
    periodHint: '—',
    commonLevel: 'optional',
  },
];

/** Per-industry overrides for industry-dependent slots. Missing = use commonLevel. */
const INDUSTRY_SLOT_OVERRIDES: Partial<
  Record<IndustryCode, Partial<Record<string, RequirementLevel>>>
> = {
  it_professional: {
    sales_purchase_summary: 'optional',
    purchase_unit_orders: 'na',
    cogs_statement: 'na',
    inventory: 'na',
    project_pl: 'optional',
    rental_contracts: 'optional',
  },
  manufacturing: {
    sales_purchase_summary: 'required',
    purchase_unit_orders: 'required',
    cogs_statement: 'required',
    inventory: 'required',
    project_pl: 'recommended',
    ap_statement: 'optional',
  },
  wholesale_retail: {
    sales_purchase_summary: 'required',
    purchase_unit_orders: 'required',
    cogs_statement: 'na',
    inventory: 'required',
    project_pl: 'optional',
    ap_statement: 'recommended',
  },
  food_service: {
    sales_purchase_summary: 'required',
    purchase_unit_orders: 'required',
    cogs_statement: 'na',
    inventory: 'recommended',
    project_pl: 'optional',
  },
  construction: {
    sales_purchase_summary: 'required',
    purchase_unit_orders: 'optional',
    cogs_statement: 'required',
    inventory: 'optional',
    project_pl: 'required',
    ap_statement: 'recommended',
  },
  field_inspection_service: {
    sales_purchase_summary: 'optional',
    purchase_unit_orders: 'na',
    cogs_statement: 'na',
    inventory: 'na',
    project_pl: 'recommended',
    rental_contracts: 'recommended',
  },
  logistics_transport: {
    sales_purchase_summary: 'required',
    purchase_unit_orders: 'required',
    cogs_statement: 'na',
    inventory: 'required',
    project_pl: 'optional',
    rental_contracts: 'recommended',
    ap_statement: 'recommended',
  },
  healthcare: {
    sales_purchase_summary: 'optional',
    purchase_unit_orders: 'na',
    cogs_statement: 'na',
    inventory: 'na',
    project_pl: 'optional',
  },
  education: {
    sales_purchase_summary: 'optional',
    purchase_unit_orders: 'na',
    cogs_statement: 'na',
    inventory: 'na',
    project_pl: 'optional',
  },
  real_estate_rental: {
    sales_purchase_summary: 'optional',
    purchase_unit_orders: 'na',
    cogs_statement: 'na',
    inventory: 'na',
    project_pl: 'optional',
  },
  franchise_hq: {
    sales_purchase_summary: 'recommended',
    purchase_unit_orders: 'optional',
    cogs_statement: 'na',
    inventory: 'optional',
    project_pl: 'recommended',
    ap_statement: 'recommended',
  },
  other: {
    sales_purchase_summary: 'optional',
    purchase_unit_orders: 'optional',
    cogs_statement: 'optional',
    inventory: 'optional',
    project_pl: 'optional',
  },
};

export interface ResolvedSlot {
  def: UploadSlotDef;
  /** Display name after entity rename (e.g. 법인카드 → 사업용 카드). */
  nameKo: string;
  level: RequirementLevel;
  hasUpload: boolean;
  files: UploadedFile[];
}

/**
 * Industry UNION first, then entity-type override.
 * Entity `na` hides the slot even if industry required it.
 * Entity required/recommended can strengthen or soften industry result,
 * except entity `na` always wins (hide).
 */
export function resolveSlotLevel(
  slotId: string,
  industries: IndustryCode[],
  commonLevel: RequirementLevel,
  entityType: EntityType,
): RequirementLevel {
  const entityOv = ENTITY_SLOT_OVERRIDES[entityType]?.[slotId];
  if (entityOv?.level === 'na') return 'na';

  let industryLevel: RequirementLevel = commonLevel;
  if (industries.length > 0) {
    const levels = industries.map((ind) => {
      const override = INDUSTRY_SLOT_OVERRIDES[ind]?.[slotId];
      return override ?? commonLevel;
    });
    industryLevel = unionLevel(levels);
  }

  if (industryLevel === 'na' && !entityOv?.level) return 'na';

  // Entity override replaces industry level when set (other than na, handled above).
  if (entityOv?.level) return entityOv.level;
  return industryLevel;
}

export function resolveChecklist(
  industries: IndustryCode[],
  uploads: UploadedFile[],
  entityType: EntityType,
): ResolvedSlot[] {
  return UPLOAD_SLOTS.map((def) => {
    const level = resolveSlotLevel(
      def.slotId,
      industries,
      def.commonLevel,
      entityType,
    );
    const entityOv = ENTITY_SLOT_OVERRIDES[entityType]?.[def.slotId];
    const files = uploads.filter((u) => u.slotId === def.slotId);
    return {
      def,
      nameKo: entityOv?.nameKo ?? def.nameKo,
      level,
      hasUpload: files.length > 0,
      files,
    };
  }).filter((s) => s.level !== 'na');
}

export function checklistSummary(
  industries: IndustryCode[],
  uploads: UploadedFile[],
  entityType: EntityType,
): { requiredTotal: number; requiredDone: number; recommendedMissing: number } {
  const slots = resolveChecklist(industries, uploads, entityType);
  const required = slots.filter((s) => s.level === 'required');
  const recommended = slots.filter((s) => s.level === 'recommended');
  return {
    requiredTotal: required.length,
    requiredDone: required.filter((s) => s.hasUpload).length,
    recommendedMissing: recommended.filter((s) => !s.hasUpload).length,
  };
}

export function canMarkReady(
  industries: IndustryCode[],
  uploads: UploadedFile[],
  entityType: EntityType,
): boolean {
  const slots = resolveChecklist(industries, uploads, entityType);
  return slots.filter((s) => s.level === 'required').every((s) => s.hasUpload);
}

export function extOf(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i >= 0 ? filename.slice(i + 1).toLowerCase() : '';
}

export function isNumericExt(ext: string): boolean {
  return ['xlsx', 'xls', 'csv'].includes(ext);
}
