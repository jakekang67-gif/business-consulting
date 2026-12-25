import { v4 as uuid } from 'uuid';
import { resolveChecklist } from '../domain/checklist';
import type {
  CaseRecord,
  EntityType,
  IndustryCode,
  ParsedFinancials,
  UploadedFile,
} from '../domain/types';

function demoFile(slotId: string, name: string, ext: string): UploadedFile {
  return {
    id: uuid(),
    slotId,
    name,
    size: 12_000 + Math.floor(Math.random() * 40_000),
    ext,
    uploadedAt: new Date().toISOString(),
    role: ['xlsx', 'xls', 'csv'].includes(ext)
      ? 'primary_numeric'
      : ext === 'pdf'
        ? 'fallback_store'
        : 'ocr_source',
    parseStatus: 'ok',
    note: '데모 샘플 파일',
  };
}

const DEMO_META: Record<
  EntityType,
  {
    clientName: string;
    industries: IndustryCode[];
    notes: string;
    businessRegNo: string;
  }
> = {
  corp: {
    clientName: '데모제조 주식회사',
    industries: ['manufacturing', 'it_professional'],
    notes: '데모 케이스(법인) — 제조+IT 하이브리드. 법인세·법인카드·가지급금 슬롯 포함.',
    businessRegNo: '1234567890',
  },
  sole: {
    clientName: '데모카페 김사장',
    industries: ['food_service'],
    notes: '데모 케이스(개인사업자 일반과세) — 종합소득세·사업용 카드. 가지급금 슬롯 없음.',
    businessRegNo: '1012345678',
  },
  simplified_vat: {
    clientName: '데모수선 이선생',
    industries: ['other'],
    notes:
      '데모 케이스(간이과세자) — 부가세 간이 신고(권장), 종합소득세·사업용 카드. 상세 부가세·가지급금·퇴직 슬롯 축소/숨김.',
    businessRegNo: '2098765432',
  },
};

/** Candidate files; filtered to slots visible for the entity (+ industry UNION). */
function candidateUploads(entityType: EntityType): UploadedFile[] {
  const taxName =
    entityType === 'corp' ? 'corp_tax_adj_3y.xlsx' : 'sole_income_tax_adj.xlsx';
  const cardName =
    entityType === 'corp' ? 'corp_card_12m.xlsx' : 'business_card_12m.xlsx';
  const vatName =
    entityType === 'simplified_vat'
      ? 'vat_simplified_2025.pdf'
      : 'vat_2025.pdf';

  return [
    demoFile('fs_statements', 'fs_2023-2025.xlsx', 'xlsx'),
    demoFile('trial_balance', 'trial_balance_2025.csv', 'csv'),
    demoFile('vat_returns', vatName, 'pdf'),
    demoFile('tax_adjustment', taxName, 'xlsx'),
    demoFile('ar_aging', 'ar_aging_2025-10.xlsx', 'xlsx'),
    demoFile('suspense_ledger', 'suspense.xlsx', 'xlsx'),
    demoFile('bank_txns', 'bank_12m.csv', 'csv'),
    demoFile('card_txns', cardName, 'xlsx'),
    demoFile('lease_contracts', 'lease.pdf', 'pdf'),
    demoFile('loan_schedule', 'loan_schedule.xlsx', 'xlsx'),
    demoFile('payroll', 'payroll_12m.xlsx', 'xlsx'),
    demoFile('org_roster', 'org_roster.xlsx', 'xlsx'),
    demoFile('insurance_notices', 'insurance_2025.pdf', 'pdf'),
    demoFile('retirement', 'retirement.xlsx', 'xlsx'),
    demoFile('sales_purchase_summary', 'sales_purchase.xlsx', 'xlsx'),
    demoFile('purchase_unit_orders', 'purchase_orders.xlsx', 'xlsx'),
    demoFile('cogs_statement', 'cogs_2025.xlsx', 'xlsx'),
    demoFile('inventory', 'inventory_eoy.xlsx', 'xlsx'),
    demoFile('project_pl', 'product_pl.xlsx', 'xlsx'),
    demoFile('biz_reg_cert', 'biz_reg.jpg', 'jpg'),
  ];
}

function financialsFor(entityType: EntityType): ParsedFinancials {
  if (entityType === 'corp') {
    return {
      basePayPerEmployee: 3_500_000,
      headcount: 12,
      directPayMonth: 3_500_000 * 12,
      benefitsMonth: 1_200_000,
      indirectMonth: 600_000,
      leaseMonth: 4_500_000,
      rentalMonth: 800_000,
      loanMonth: 2_200_000,
      otherFixedMonth: 350_000,
      bookProfit: 180_000_000,
      netCashFlow: 95_000_000,
      monthlySales: 95_000_000,
      suspenseBalance: 62_000_000,
      arStaleRatio: 0.18,
      retirementActual: false,
      source: 'demo',
    };
  }
  if (entityType === 'sole') {
    return {
      basePayPerEmployee: 2_800_000,
      headcount: 4,
      directPayMonth: 2_800_000 * 4,
      benefitsMonth: 400_000,
      indirectMonth: 200_000,
      leaseMonth: 2_200_000,
      rentalMonth: 0,
      loanMonth: 900_000,
      otherFixedMonth: 150_000,
      bookProfit: 48_000_000,
      netCashFlow: 32_000_000,
      monthlySales: 28_000_000,
      suspenseBalance: 0,
      arStaleRatio: 0.1,
      retirementActual: false,
      source: 'demo',
    };
  }
  // simplified_vat — smaller shop
  return {
    basePayPerEmployee: 2_500_000,
    headcount: 1,
    directPayMonth: 2_500_000,
    benefitsMonth: 100_000,
    indirectMonth: 50_000,
    leaseMonth: 1_200_000,
    rentalMonth: 0,
    loanMonth: 300_000,
    otherFixedMonth: 80_000,
    bookProfit: 18_000_000,
    netCashFlow: 14_000_000,
    monthlySales: 9_500_000,
    suspenseBalance: 0,
    arStaleRatio: 0.05,
    retirementActual: false,
    source: 'demo',
  };
}

/** Demo case tailored to entity type; uploads only for visible slots. */
export function createDemoCase(
  consultantId: string,
  entityType: EntityType = 'corp',
): {
  caseRec: CaseRecord;
  financials: ParsedFinancials;
} {
  const now = new Date().toISOString();
  const meta = DEMO_META[entityType];
  const candidates = candidateUploads(entityType);
  const visible = new Set(
    resolveChecklist(meta.industries, candidates, entityType).map(
      (s) => s.def.slotId,
    ),
  );
  const uploads = candidates.filter((u) => visible.has(u.slotId));

  const caseRec: CaseRecord = {
    caseId: uuid(),
    clientName: meta.clientName,
    businessRegNo: meta.businessRegNo,
    entityType,
    industries: meta.industries,
    taxYear: 2025,
    analysisAsOf: '2025-10-31',
    consultantId,
    status: 'ready',
    createdAt: now,
    updatedAt: now,
    notes: meta.notes,
    disclaimerAck: true,
    uploads,
  };

  return { caseRec, financials: financialsFor(entityType) };
}

/** Minimal financials when uploads exist but deep parsing is stubbed. */
export function stubFinancialsFromUploads(
  caseRec: CaseRecord,
): ParsedFinancials {
  const hasPayroll = caseRec.uploads.some((u) => u.slotId === 'payroll');
  const hasBank = caseRec.uploads.some((u) => u.slotId === 'bank_txns');
  const scale =
    caseRec.entityType === 'simplified_vat'
      ? 0.4
      : caseRec.entityType === 'sole'
        ? 0.7
        : 1;
  return {
    basePayPerEmployee: hasPayroll ? 3_200_000 : 3_000_000,
    headcount: hasPayroll ? Math.max(1, Math.round(8 * scale)) : Math.max(1, Math.round(5 * scale)),
    directPayMonth:
      (hasPayroll ? 3_200_000 : 3_000_000) *
      (hasPayroll ? Math.max(1, Math.round(8 * scale)) : Math.max(1, Math.round(5 * scale))),
    benefitsMonth: Math.round(800_000 * scale),
    indirectMonth: Math.round(400_000 * scale),
    leaseMonth: caseRec.uploads.some((u) => u.slotId === 'lease_contracts')
      ? Math.round(3_000_000 * scale)
      : Math.round(2_000_000 * scale),
    rentalMonth: caseRec.uploads.some((u) => u.slotId === 'rental_contracts')
      ? 700_000
      : 0,
    loanMonth: caseRec.uploads.some((u) => u.slotId === 'loan_schedule')
      ? Math.round(1_500_000 * scale)
      : 0,
    otherFixedMonth: Math.round(200_000 * scale),
    bookProfit: Math.round(80_000_000 * scale),
    netCashFlow: hasBank
      ? Math.round(40_000_000 * scale)
      : Math.round(55_000_000 * scale),
    monthlySales: caseRec.overrides?.monthlySales ?? Math.round(60_000_000 * scale),
    suspenseBalance: caseRec.entityType === 'corp' ? 12_000_000 : 0,
    arStaleRatio: 0.12,
    retirementActual: caseRec.uploads.some((u) => u.slotId === 'retirement'),
    source: 'upload',
  };
}
