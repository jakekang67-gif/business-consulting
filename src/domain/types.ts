/** Core domain types for the consultant diagnosis MVP. */

export type EntityType = 'corp' | 'sole' | 'simplified_vat';

export type CaseStatus =
  | 'draft'
  | 'collecting'
  | 'ready'
  | 'analyzed'
  | 'archived';

export type IndustryCode =
  | 'it_professional'
  | 'manufacturing'
  | 'wholesale_retail'
  | 'food_service'
  | 'construction'
  | 'field_inspection_service'
  | 'logistics_transport'
  | 'healthcare'
  | 'education'
  | 'real_estate_rental'
  | 'franchise_hq'
  | 'other';

export type RequirementLevel = 'required' | 'recommended' | 'optional' | 'na';

export type SlotPhase = 'primary' | 'secondary' | 'aux';

export type IssueSeverity = 'error' | 'warn' | 'info';

export interface UploadSlotDef {
  slotId: string;
  nameKo: string;
  phase: SlotPhase;
  allowedExt: string[];
  periodHint: string;
  sensitive?: boolean;
  /** Common baseline; industry matrix may strengthen or hide. */
  commonLevel: RequirementLevel;
}

export interface UploadedFile {
  id: string;
  slotId: string;
  name: string;
  size: number;
  ext: string;
  uploadedAt: string;
  /** How this file is used in analysis. */
  role: 'primary_numeric' | 'fallback_store' | 'ocr_source';
  parseStatus: 'ok' | 'unparsed' | 'error' | 'stub_ocr';
  note?: string;
}

export interface CaseRecord {
  caseId: string;
  clientName: string;
  businessRegNo: string;
  entityType: EntityType;
  industries: IndustryCode[];
  taxYear: number;
  analysisAsOf: string;
  consultantId: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  notes: string;
  disclaimerAck: boolean;
  uploads: UploadedFile[];
  /** Optional consultant overrides for BEP assumptions (0–1 rates). */
  overrides?: {
    cogsRate?: number;
    otherFixedRate?: number;
    monthlySales?: number;
  };
}

export interface ParsedFinancials {
  /** Monthly average base pay (pre-tax) per employee. */
  basePayPerEmployee: number;
  headcount: number;
  /** Direct pay total monthly (A). */
  directPayMonth: number;
  /** Benefits monthly estimate. */
  benefitsMonth: number;
  /** Indirect monthly estimate. */
  indirectMonth: number;
  /** Lease / rent monthly. */
  leaseMonth: number;
  /** Equipment / vehicle rental monthly. */
  rentalMonth: number;
  /** Loan principal + interest monthly. */
  loanMonth: number;
  /** Other fixed subscriptions monthly. */
  otherFixedMonth: number;
  /** Book profit for period (annual or annualized). */
  bookProfit: number;
  /** Net cash flow for same period. */
  netCashFlow: number;
  /** Actual monthly sales (if known). */
  monthlySales: number;
  /** Suspense (가지급금) balance. */
  suspenseBalance: number;
  /** AR over 90 days ratio 0–1. */
  arStaleRatio: number;
  /** Retirement contributions present. */
  retirementActual: boolean;
  /** Source label for parsed numbers. */
  source: 'demo' | 'upload' | 'mixed';
}

export interface RateTable {
  year: number;
  asOf: string;
  verificationNeeded: boolean;
  source: string;
  np: { employerShare: number | null; minBase: number | null; maxBase: number | null };
  hi: { employerShare: number | null };
  ltc: { ratioOfHi: number | null };
  ei: { unemploymentEmployer: number | null };
  wc: { defaultAvg: number | null };
  /** Sample placeholders used when official rates are null — still marked unverified. */
  sampleEmployerBurdenRate: number;
}

export interface TecResult {
  tecPerEmployeeMonth: number;
  tecTotalMonth: number;
  tecToBaseMultiplier: number;
  headcount: number;
  laborCostToSales: number | null;
  statutoryMonth: number;
  retirementEstimated: boolean;
}

export interface FixedCostResult {
  leaseMonth: number;
  rentalMonth: number;
  loanMonth: number;
  otherFixedMonth: number;
  totalMonth: number;
}

export interface BepResult {
  cogsRate: number;
  otherFixedRate: number;
  contributionMargin: number;
  bepPerEmployee: number | null;
  bepCompanyMonth: number | null;
  targetSalesPerEmployee: number | null;
  assumptionSource: 'override' | 'industry_default' | 'manual_required';
}

export interface CashVsBookResult {
  bookProfit: number;
  netCashFlow: number;
  cashBookGap: number;
  gapRatio: number;
}

export interface Issue {
  id: string;
  severity: IssueSeverity;
  message: string;
  evidence: string;
  actionHint?: string;
}

export interface StrengthItem {
  code: string;
  title: string;
  detail: string;
  metricKeys: string[];
  evidence: string;
}

export interface PriorityItem {
  issueId: string;
  severity: IssueSeverity;
  title: string;
  message: string;
  actionHint: string;
  evidence: string;
}

export interface AnalysisReport {
  meta: {
    caseId: string;
    clientName: string;
    industries: IndustryCode[];
    industriesLabel: string;
    entityType: EntityType;
    taxYear: number;
    analysisAsOf: string;
    rateTableYear: number;
    verificationNeeded: boolean;
    checklistSummary: {
      requiredTotal: number;
      requiredDone: number;
      recommendedMissing: number;
    };
  };
  tec: TecResult;
  fixedCost: FixedCostResult;
  bep: BepResult;
  cashVsBook: CashVsBookResult;
  issues: Issue[];
  strengths: StrengthItem[];
  priority1: PriorityItem[];
  priority2: PriorityItem[];
  assumptions: {
    cogsRate: number;
    otherFixedRate: number;
    contributionMargin: number;
    assumptionSource: string;
  };
  disclaimer: string;
  financials: ParsedFinancials;
}
