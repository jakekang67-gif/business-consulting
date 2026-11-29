import { canMarkReady, checklistSummary, resolveChecklist } from '../domain/checklist';
import { industriesLabel, resolveCostAssumptions } from '../domain/industries';
import { getRateTable, ISSUE_THRESHOLDS } from '../domain/rates';
import type {
  AnalysisReport,
  BepResult,
  CaseRecord,
  CashVsBookResult,
  FixedCostResult,
  Issue,
  ParsedFinancials,
  TecResult,
} from '../domain/types';
import { buildReportSections } from './report';

const DISCLAIMER =
  '본 결과는 경영 진단 보조입니다. 세무·노무·법률 자문이 아닙니다. ' +
  '요율·세액·업종 가정은 미검증 플레이스홀더이며, 적용 연도 공식 고시와 다를 수 있습니다.';

function roundWon(n: number): number {
  return Math.round(n);
}

function computeTec(
  fin: ParsedFinancials,
  rates: ReturnType<typeof getRateTable>,
): TecResult {
  const base = fin.basePayPerEmployee;
  const headcount = Math.max(fin.headcount, 1);
  const statutoryPer =
    base * (rates.sampleEmployerBurdenRate ?? 0.1);
  const retirementPer = fin.retirementActual
    ? base * 0.0833
    : base * 0.0833;
  const benefitsPer = fin.benefitsMonth / headcount;
  const indirectPer = fin.indirectMonth / headcount;
  const directPer = fin.directPayMonth / headcount || base;

  const tecPer = directPer + statutoryPer + retirementPer + benefitsPer + indirectPer;
  const tecTotal = tecPer * headcount;
  const multiplier = base > 0 ? tecPer / base : 0;
  const laborCostToSales =
    fin.monthlySales > 0 ? tecTotal / fin.monthlySales : null;

  return {
    tecPerEmployeeMonth: roundWon(tecPer),
    tecTotalMonth: roundWon(tecTotal),
    tecToBaseMultiplier: Math.round(multiplier * 100) / 100,
    headcount,
    laborCostToSales:
      laborCostToSales == null ? null : Math.round(laborCostToSales * 1000) / 1000,
    statutoryMonth: roundWon(statutoryPer * headcount),
    retirementEstimated: !fin.retirementActual,
  };
}

function computeFixed(fin: ParsedFinancials): FixedCostResult {
  const total =
    fin.leaseMonth + fin.rentalMonth + fin.loanMonth + fin.otherFixedMonth;
  return {
    leaseMonth: roundWon(fin.leaseMonth),
    rentalMonth: roundWon(fin.rentalMonth),
    loanMonth: roundWon(fin.loanMonth),
    otherFixedMonth: roundWon(fin.otherFixedMonth),
    totalMonth: roundWon(total),
  };
}

function computeBep(
  caseRec: CaseRecord,
  tec: TecResult,
  fixed: FixedCostResult,
): BepResult {
  const ov = caseRec.overrides;
  if (ov?.cogsRate != null && ov?.otherFixedRate != null) {
    const cm = 1 - (ov.cogsRate + ov.otherFixedRate);
    return buildBep(ov.cogsRate, ov.otherFixedRate, cm, tec, fixed, 'override');
  }

  const assumed = resolveCostAssumptions(caseRec.industries);
  if (
    assumed.cogsRate == null ||
    assumed.otherFixedRate == null ||
    assumed.contributionMargin == null
  ) {
    return {
      cogsRate: 0,
      otherFixedRate: 0,
      contributionMargin: 0,
      bepPerEmployee: null,
      bepCompanyMonth: null,
      targetSalesPerEmployee: null,
      assumptionSource: 'manual_required',
    };
  }

  return buildBep(
    assumed.cogsRate,
    assumed.otherFixedRate,
    assumed.contributionMargin,
    tec,
    fixed,
    'industry_default',
  );
}

function buildBep(
  cogsRate: number,
  otherFixedRate: number,
  contributionMargin: number,
  tec: TecResult,
  fixed: FixedCostResult,
  assumptionSource: BepResult['assumptionSource'],
): BepResult {
  const cm = contributionMargin > 0 ? contributionMargin : 1 - (cogsRate + otherFixedRate);
  const bepPer =
    cm > 0 ? roundWon(tec.tecPerEmployeeMonth / cm) : null;
  // Use numerator TEC + fixed; cm already embeds "other fixed rate" conceptually —
  // MVP uses company BEP = (TEC + cash fixed) / cm as primary survival sales.
  const bepCo =
    cm > 0 ? roundWon((tec.tecTotalMonth + fixed.totalMonth) / cm) : null;
  const targetM = 0.1;
  const target =
    cm - targetM > 0
      ? roundWon(tec.tecPerEmployeeMonth / (cm - targetM))
      : null;

  return {
    cogsRate,
    otherFixedRate,
    contributionMargin: Math.round(cm * 1000) / 1000,
    bepPerEmployee: bepPer,
    bepCompanyMonth: bepCo,
    targetSalesPerEmployee: target,
    assumptionSource,
  };
}

function computeCash(fin: ParsedFinancials): CashVsBookResult {
  const gap = fin.netCashFlow - fin.bookProfit;
  const denom = Math.max(Math.abs(fin.bookProfit), 1);
  return {
    bookProfit: roundWon(fin.bookProfit),
    netCashFlow: roundWon(fin.netCashFlow),
    cashBookGap: roundWon(gap),
    gapRatio: Math.round((Math.abs(gap) / denom) * 1000) / 1000,
  };
}

function collectIssues(
  caseRec: CaseRecord,
  fin: ParsedFinancials,
  tec: TecResult,
  fixed: FixedCostResult,
  bep: BepResult,
  cash: CashVsBookResult,
  rates: ReturnType<typeof getRateTable>,
): Issue[] {
  const issues: Issue[] = [];
  const slots = resolveChecklist(
    caseRec.industries,
    caseRec.uploads,
    caseRec.entityType,
  );
  const T = ISSUE_THRESHOLDS;

  for (const s of slots) {
    if (s.level === 'required' && !s.hasUpload) {
      issues.push({
        id: 'REQ_SLOT',
        severity: 'error',
        message: `필수 자료 누락: ${s.nameKo}`,
        evidence: `slot=${s.def.slotId}; entity=${caseRec.entityType}`,
        actionHint: '해당 슬롯에 Excel/CSV(우선) 또는 PDF를 업로드하세요.',
      });
    }
    if (s.level === 'recommended' && !s.hasUpload) {
      issues.push({
        id: 'REC_SLOT',
        severity: 'warn',
        message: `권장 자료 누락: ${s.nameKo}`,
        evidence: `slot=${s.def.slotId}; entity=${caseRec.entityType}`,
        actionHint: '가능하면 자료를 보완해 진단 신뢰도를 높이세요.',
      });
    }
  }

  // PDF-only numeric slots → PARSE_FALLBACK
  for (const s of slots) {
    if (!s.hasUpload) continue;
    const hasNumeric = s.files.some((f) =>
      ['xlsx', 'xls', 'csv'].includes(f.ext),
    );
    const onlyPdfOrImg = s.files.every((f) =>
      ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(f.ext),
    );
    if (!hasNumeric && onlyPdfOrImg && s.def.phase !== 'aux') {
      issues.push({
        id: 'PARSE_FALLBACK',
        severity: 'warn',
        message: `수치 슬롯에 Excel/CSV 없음(PDF/사진 폴백): ${s.nameKo}`,
        evidence: `slot=${s.def.slotId}`,
        actionHint: '동일 자료를 Excel/CSV로 재업로드하면 파싱 정확도가 올라갑니다.',
      });
    }
  }

  if (rates.verificationNeeded) {
    issues.push({
      id: 'RATE_UNVERIFIED',
      severity: 'info',
      message: `${rates.year}년 요율 테이블이 미검증(verification needed)입니다.`,
      evidence: `source=${rates.source}`,
      actionHint: '공식 고시와 대조한 뒤 요율 테이블을 갱신하세요.',
    });
  }

  if (tec.retirementEstimated) {
    issues.push({
      id: 'RETIRE_ESTIMATED',
      severity: 'info',
      message: '퇴직급여를 추정(연 급여÷12 ≈ 8.33%)으로 반영했습니다.',
      evidence: 'retirement slot missing or no actuals',
      actionHint: '퇴직연금 납입 실적을 업로드하면 실납입 우선으로 재계산합니다.',
    });
  }

  if (tec.tecToBaseMultiplier > T.tecMultiplierHigh) {
    issues.push({
      id: 'TEC_MULTIPLIER_HIGH',
      severity: 'warn',
      message: `TEC 배수(${tec.tecToBaseMultiplier})가 임계(TBD ${T.tecMultiplierHigh})를 초과합니다.`,
      evidence: `tecToBaseMultiplier=${tec.tecToBaseMultiplier}`,
      actionHint: '복리·간접비·법정 부담 구성을 재검토하세요.',
    });
  }

  if (
    tec.laborCostToSales != null &&
    tec.laborCostToSales > T.laborShareHigh
  ) {
    issues.push({
      id: 'LABOR_SHARE_HIGH',
      severity: 'warn',
      message: `매출 대비 TEC 비중(${tec.laborCostToSales})이 높습니다(임계 TBD ${T.laborShareHigh}).`,
      evidence: `laborCostToSales=${tec.laborCostToSales}`,
      actionHint: '인력 효율·가격·아웃소싱 구조를 점검하세요.',
    });
  }

  if (
    bep.bepCompanyMonth != null &&
    fin.monthlySales > 0 &&
    fin.monthlySales < bep.bepCompanyMonth * T.bepSalesFactor
  ) {
    issues.push({
      id: 'BEP_VS_SALES',
      severity: 'warn',
      message: `실제 월 매출(${fin.monthlySales.toLocaleString('ko-KR')})이 BEP(${bep.bepCompanyMonth.toLocaleString('ko-KR')}) 미만입니다.`,
      evidence: `monthlySales=${fin.monthlySales}; bep=${bep.bepCompanyMonth}`,
      actionHint: '매출 확대 또는 고정비·인건비 구조를 신속히 조정하세요.',
    });
  }

  if (cash.gapRatio > T.cashBookGapRatio) {
    issues.push({
      id: 'CASH_BOOK_GAP',
      severity: 'warn',
      message: `현금–장부 괴리 비율(${cash.gapRatio})이 임계(TBD ${T.cashBookGapRatio})를 초과합니다.`,
      evidence: `gap=${cash.cashBookGap}; ratio=${cash.gapRatio}`,
      actionHint: '통장·카드·가지급 대사를 우선 수행하세요.',
    });
  }

  if (fin.suspenseBalance >= T.suspenseHigh) {
    issues.push({
      id: 'SUSPENSE_HIGH',
      severity: 'warn',
      message: `가지급금 잔액(${fin.suspenseBalance.toLocaleString('ko-KR')}원)이 높습니다(임계 TBD).`,
      evidence: `suspenseBalance=${fin.suspenseBalance}`,
      actionHint: '대표·임직원 인출 정리 및 인정이자 리스크를 점검하세요.',
    });
  }

  if (fin.arStaleRatio >= T.arStaleRatio) {
    issues.push({
      id: 'AR_AGING_STALE',
      severity: 'warn',
      message: `외상매출 장기 구간 비중(${Math.round(fin.arStaleRatio * 100)}%)이 높습니다.`,
      evidence: `arStaleRatio=${fin.arStaleRatio}`,
      actionHint: '회수 계획·대손 가능성을 신속히 검토하세요.',
    });
  }

  if (
    tec.tecTotalMonth > 0 &&
    fixed.loanMonth / tec.tecTotalMonth > T.debtServiceVsTec
  ) {
    issues.push({
      id: 'DEBT_SERVICE_PRESSURE',
      severity: 'warn',
      message: '월 원리금이 TEC 대비 부담이 큽니다(임계 TBD).',
      evidence: `loanMonth=${fixed.loanMonth}; tecTotal=${tec.tecTotalMonth}`,
      actionHint: '상환 스케줄·리파이낸싱 여부를 검토하세요.',
    });
  }

  if (caseRec.industries.length >= 2 && bep.assumptionSource !== 'override') {
    issues.push({
      id: 'MULTI_INDUSTRY_COGS',
      severity: 'warn',
      message: '업종 다중선택 — 원가율은 보수적(낮은 공헌이익) 가정을 사용했습니다.',
      evidence: `industries=${caseRec.industries.join(',')}`,
      actionHint: '컨설턴트가 원가율·기타고정비율을 수동 확정하세요.',
    });
  }

  if (bep.assumptionSource === 'manual_required') {
    issues.push({
      id: 'MULTI_INDUSTRY_COGS',
      severity: 'warn',
      message: '선택 업종에 기본 원가 가정이 없어 BEP를 산출하지 못했습니다.',
      evidence: `industries=${caseRec.industries.join(',')}`,
      actionHint: '원가율·기타고정비율을 Case 오버라이드로 입력하세요.',
    });
  }

  const inds = new Set(caseRec.industries);
  const invNeeded = [
    'manufacturing',
    'wholesale_retail',
    'food_service',
    'construction',
    'logistics_transport',
  ].some((c) => inds.has(c as CaseRecord['industries'][number]));
  if (invNeeded) {
    const inv = slots.find((s) => s.def.slotId === 'inventory');
    const purch = slots.find((s) => s.def.slotId === 'purchase_unit_orders');
    if ((inv && !inv.hasUpload) || (purch && !purch.hasUpload)) {
      issues.push({
        id: 'INV_MISSING',
        severity: 'warn',
        message: '원가·재고 관련 필수/핵심 자료가 부족합니다.',
        evidence: 'inventory/purchase slots',
        actionHint: '재고수불·매입 단가 자료를 보완하세요.',
      });
    }
  }

  if (
    (inds.has('logistics_transport') || inds.has('field_inspection_service')) &&
    !slots.find((s) => s.def.slotId === 'rental_contracts')?.hasUpload
  ) {
    issues.push({
      id: 'FLEET_LEASE_MISSING',
      severity: 'warn',
      message: '차량·장비 리스 권장 자료가 없습니다.',
      evidence: 'rental_contracts',
      actionHint: '리스·렌탈 계약서를 업로드하세요.',
    });
  }

  if (
    inds.has('real_estate_rental') &&
    !slots.find((s) => s.def.slotId === 'lease_contracts')?.hasUpload
  ) {
    issues.push({
      id: 'LEASE_PORTFOLIO',
      severity: 'warn',
      message: '부동산·임대 업종인데 임대차 포트폴리오 요약이 불가합니다.',
      evidence: 'lease_contracts',
      actionHint: '유효 임대차계약서를 업로드하세요.',
    });
  }

  if (
    inds.has('franchise_hq') &&
    !slots.find((s) => s.def.slotId === 'project_pl')?.hasUpload
  ) {
    issues.push({
      id: 'MULTI_SITE_PL',
      severity: 'warn',
      message: '프랜차이즈 본사 — 다점포·가맹점별 손익(권장)이 없습니다.',
      evidence: 'project_pl',
      actionHint: '점포별 P&L을 업로드하세요.',
    });
  }

  const bizOcr = caseRec.uploads.find(
    (u) => u.slotId === 'biz_reg_cert' && u.parseStatus === 'error',
  );
  if (bizOcr) {
    issues.push({
      id: 'OCR_BIZREG',
      severity: 'warn',
      message: '사업자등록증 OCR 실패·저신뢰 — 자동채움을 생략했습니다.',
      evidence: bizOcr.note ?? bizOcr.name,
      actionHint: '상호·사업자번호를 수동 입력하세요.',
    });
  }

  return issues;
}

/** Run full analysis pipeline for a ready (or demo) case. */
export function analyzeCase(
  caseRec: CaseRecord,
  financials: ParsedFinancials,
): AnalysisReport {
  const rates = getRateTable(caseRec.taxYear);
  const tec = computeTec(financials, rates);
  const fixed = computeFixed(financials);
  const bep = computeBep(caseRec, tec, fixed);
  const cash = computeCash(financials);
  const issues = collectIssues(caseRec, financials, tec, fixed, bep, cash, rates);
  const sections = buildReportSections(issues, {
    tec,
    fixed,
    bep,
    cash,
    financials,
    checklist: checklistSummary(
      caseRec.industries,
      caseRec.uploads,
      caseRec.entityType,
    ),
  });

  const summary = checklistSummary(
    caseRec.industries,
    caseRec.uploads,
    caseRec.entityType,
  );

  return {
    meta: {
      caseId: caseRec.caseId,
      clientName: caseRec.clientName,
      industries: caseRec.industries,
      industriesLabel: industriesLabel(caseRec.industries),
      entityType: caseRec.entityType,
      taxYear: caseRec.taxYear,
      analysisAsOf: caseRec.analysisAsOf,
      rateTableYear: rates.year,
      verificationNeeded: rates.verificationNeeded,
      checklistSummary: summary,
    },
    tec,
    fixedCost: fixed,
    bep,
    cashVsBook: cash,
    issues,
    strengths: sections.strengths,
    priority1: sections.priority1,
    priority2: sections.priority2,
    assumptions: {
      cogsRate: bep.cogsRate,
      otherFixedRate: bep.otherFixedRate,
      contributionMargin: bep.contributionMargin,
      assumptionSource: bep.assumptionSource,
    },
    disclaimer: DISCLAIMER,
    financials,
  };
}

export { canMarkReady };
