import { v4 as uuid } from 'uuid';
import type { CaseRecord, ParsedFinancials, UploadedFile } from '../domain/types';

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

/** Sample manufacturing + IT hybrid case with enough uploads for ready status. */
export function createDemoCase(consultantId: string): {
  caseRec: CaseRecord;
  financials: ParsedFinancials;
} {
  const now = new Date().toISOString();
  const caseId = uuid();

  const uploads: UploadedFile[] = [
    demoFile('fs_statements', 'fs_2023-2025.xlsx', 'xlsx'),
    demoFile('trial_balance', 'trial_balance_2025.csv', 'csv'),
    demoFile('vat_returns', 'vat_2025.pdf', 'pdf'),
    demoFile('tax_adjustment', 'tax_adj_3y.xlsx', 'xlsx'),
    demoFile('ar_aging', 'ar_aging_2025-10.xlsx', 'xlsx'),
    demoFile('suspense_ledger', 'suspense.xlsx', 'xlsx'),
    demoFile('bank_txns', 'bank_12m.csv', 'csv'),
    demoFile('card_txns', 'card_12m.xlsx', 'xlsx'),
    demoFile('lease_contracts', 'lease_hq.pdf', 'pdf'),
    demoFile('loan_schedule', 'loan_schedule.xlsx', 'xlsx'),
    demoFile('payroll', 'payroll_12m.xlsx', 'xlsx'),
    demoFile('org_roster', 'org_roster.xlsx', 'xlsx'),
    demoFile('insurance_notices', 'insurance_2025.pdf', 'pdf'),
    demoFile('sales_purchase_summary', 'sales_purchase.xlsx', 'xlsx'),
    demoFile('purchase_unit_orders', 'purchase_orders.xlsx', 'xlsx'),
    demoFile('cogs_statement', 'cogs_2025.xlsx', 'xlsx'),
    demoFile('inventory', 'inventory_eoy.xlsx', 'xlsx'),
    demoFile('project_pl', 'product_pl.xlsx', 'xlsx'),
    demoFile('biz_reg_cert', 'biz_reg.jpg', 'jpg'),
  ];

  const caseRec: CaseRecord = {
    caseId,
    clientName: '데모제조 주식회사',
    businessRegNo: '1234567890',
    entityType: 'corp',
    industries: ['manufacturing', 'it_professional'],
    taxYear: 2025,
    analysisAsOf: '2025-10-31',
    consultantId,
    status: 'ready',
    createdAt: now,
    updatedAt: now,
    notes: '데모 케이스 — 제조+IT 하이브리드. 실고객 파일 없이 분석 체험용.',
    disclaimerAck: true,
    uploads,
  };

  const financials: ParsedFinancials = {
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

  return { caseRec, financials };
}

/** Minimal financials when uploads exist but deep parsing is stubbed. */
export function stubFinancialsFromUploads(
  caseRec: CaseRecord,
): ParsedFinancials {
  // Lightweight heuristic so analysis still runs without full column mapping.
  const hasPayroll = caseRec.uploads.some((u) => u.slotId === 'payroll');
  const hasBank = caseRec.uploads.some((u) => u.slotId === 'bank_txns');
  return {
    basePayPerEmployee: hasPayroll ? 3_200_000 : 3_000_000,
    headcount: hasPayroll ? 8 : 5,
    directPayMonth: (hasPayroll ? 3_200_000 : 3_000_000) * (hasPayroll ? 8 : 5),
    benefitsMonth: 800_000,
    indirectMonth: 400_000,
    leaseMonth: caseRec.uploads.some((u) => u.slotId === 'lease_contracts')
      ? 3_000_000
      : 2_000_000,
    rentalMonth: caseRec.uploads.some((u) => u.slotId === 'rental_contracts')
      ? 700_000
      : 0,
    loanMonth: caseRec.uploads.some((u) => u.slotId === 'loan_schedule')
      ? 1_500_000
      : 0,
    otherFixedMonth: 200_000,
    bookProfit: 80_000_000,
    netCashFlow: hasBank ? 40_000_000 : 55_000_000,
    monthlySales: caseRec.overrides?.monthlySales ?? 60_000_000,
    suspenseBalance: 12_000_000,
    arStaleRatio: 0.12,
    retirementActual: caseRec.uploads.some((u) => u.slotId === 'retirement'),
    source: 'upload',
  };
}
