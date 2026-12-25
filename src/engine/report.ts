import { ISSUE_THRESHOLDS } from '../domain/rates';
import type {
  BepResult,
  CashVsBookResult,
  FixedCostResult,
  Issue,
  ParsedFinancials,
  PriorityItem,
  StrengthItem,
  TecResult,
} from '../domain/types';

const P1_IDS = new Set([
  'REQ_SLOT',
  'BEP_VS_SALES',
  'CASH_BOOK_GAP',
  'SUSPENSE_HIGH',
  'DEBT_SERVICE_PRESSURE',
  'LABOR_SHARE_HIGH',
  'AR_AGING_STALE',
  'SALES_CONCENTRATION',
  'INV_MISSING',
  'LEASE_PORTFOLIO',
  'MULTI_SITE_PL',
]);

const TITLE_BY_ID: Record<string, string> = {
  REQ_SLOT: '필수 자료 누락',
  REC_SLOT: '권장 자료 누락',
  PARSE_FALLBACK: 'Excel/CSV 없이 PDF·사진 폴백',
  OCR_BIZREG: '사업자등록증 OCR 미완료',
  MULTI_INDUSTRY_COGS: '다중 업종 원가율 확인',
  TEC_MULTIPLIER_HIGH: 'TEC 배수 높음',
  LABOR_SHARE_HIGH: '인건비 비중 높음',
  BEP_VS_SALES: '매출이 BEP 미만',
  RETIRE_ESTIMATED: '퇴직 추정 반영',
  RATE_UNVERIFIED: '요율 미검증',
  SUSPENSE_HIGH: '가지급금 과다',
  AR_AGING_STALE: '외상매출 장기 체화',
  CASH_BOOK_GAP: '현금–장부 괴리',
  DEBT_SERVICE_PRESSURE: '원리금 상환 압박',
  INV_MISSING: '원가·재고 자료 부족',
  FLEET_LEASE_MISSING: '플릿·장비 리스 자료 부족',
  LEASE_PORTFOLIO: '임대 포트폴리오 불가',
  MULTI_SITE_PL: '다점포 손익 누락',
};

function toPriority(issue: Issue): PriorityItem {
  return {
    issueId: issue.id,
    severity: issue.severity,
    title: TITLE_BY_ID[issue.id] ?? issue.id,
    message: issue.message,
    actionHint: issue.actionHint ?? '근거를 확인하고 후속 조치를 결정하세요.',
    evidence: issue.evidence,
  };
}

export function buildReportSections(
  issues: Issue[],
  ctx: {
    tec: TecResult;
    fixed: FixedCostResult;
    bep: BepResult;
    cash: CashVsBookResult;
    financials: ParsedFinancials;
    checklist: {
      requiredTotal: number;
      requiredDone: number;
      recommendedMissing: number;
    };
  },
): {
  strengths: StrengthItem[];
  priority1: PriorityItem[];
  priority2: PriorityItem[];
} {
  const issueIds = new Set(issues.map((i) => i.id));
  const priority1: PriorityItem[] = [];
  const priority2: PriorityItem[] = [];
  const usedKeys = new Set<string>();

  for (const issue of issues) {
    const key = `${issue.id}:${issue.evidence}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const isP1 =
      issue.severity === 'error' ||
      (issue.severity === 'warn' && P1_IDS.has(issue.id));

    if (isP1) priority1.push(toPriority(issue));
    else priority2.push(toPriority(issue));
  }

  const p1Ids = new Set(priority1.map((p) => p.issueId));
  // Dedupe by issueId across buckets (keep first P1 occurrence).
  const filteredP2 = priority2.filter((p) => !p1Ids.has(p.issueId));

  const strengths: StrengthItem[] = [];
  const T = ISSUE_THRESHOLDS;
  const { tec, bep, cash, financials, checklist } = ctx;

  if (
    bep.bepCompanyMonth != null &&
    financials.monthlySales >= bep.bepCompanyMonth &&
    !issueIds.has('BEP_VS_SALES')
  ) {
    strengths.push({
      code: 'STR_BEP_CLEAR',
      title: '매출이 BEP를 상회',
      detail: `현재 자료·가정 기준 월 매출 ${financials.monthlySales.toLocaleString('ko-KR')}원이 BEP ${bep.bepCompanyMonth.toLocaleString('ko-KR')}원 이상입니다.`,
      metricKeys: ['monthlySales', 'bepCompanyMonth'],
      evidence: `sales=${financials.monthlySales}; bep=${bep.bepCompanyMonth}`,
    });
  }

  if (
    tec.tecToBaseMultiplier >= 1.2 &&
    tec.tecToBaseMultiplier <= T.tecMultiplierHigh &&
    !issueIds.has('TEC_MULTIPLIER_HIGH') &&
    !issueIds.has('LABOR_SHARE_HIGH')
  ) {
    strengths.push({
      code: 'STR_TEC_RANGE',
      title: 'TEC 배수가 관측 참고 구간 내',
      detail: `현재 자료·가정 기준 TEC 배수 ${tec.tecToBaseMultiplier} (참고 관측 1.25~1.35 근처, 하드코딩 아님).`,
      metricKeys: ['tecToBaseMultiplier'],
      evidence: `multiplier=${tec.tecToBaseMultiplier}`,
    });
  }

  if (cash.gapRatio < T.cashBookGapRatio && !issueIds.has('CASH_BOOK_GAP')) {
    strengths.push({
      code: 'STR_CASH_ALIGN',
      title: '현금–장부 괴리가 상대적으로 작음',
      detail: `현재 자료 기준 |괴리비율| ${cash.gapRatio} (임계 TBD ${T.cashBookGapRatio} 미만).`,
      metricKeys: ['gapRatio', 'cashBookGap'],
      evidence: `gapRatio=${cash.gapRatio}`,
    });
  }

  if (
    checklist.requiredDone === checklist.requiredTotal &&
    checklist.recommendedMissing === 0
  ) {
    strengths.push({
      code: 'STR_DATA_COMPLETE',
      title: '필수·권장 자료 수취 완료',
      detail: `필수 ${checklist.requiredDone}/${checklist.requiredTotal}, 권장 누락 0.`,
      metricKeys: ['checklist'],
      evidence: 'required+recommended complete',
    });
  }

  if (!issueIds.has('DEBT_SERVICE_PRESSURE')) {
    strengths.push({
      code: 'STR_DEBT_OK',
      title: '원리금 압박 신호 없음',
      detail: '현재 규칙·임계(TBD) 기준 DEBT_SERVICE_PRESSURE 이슈가 없습니다.',
      metricKeys: ['loanMonth'],
      evidence: 'no DEBT_SERVICE_PRESSURE',
    });
  }

  if (!issueIds.has('AR_AGING_STALE') && !issueIds.has('SUSPENSE_HIGH')) {
    strengths.push({
      code: 'STR_AR_OK',
      title: '채권·가지급 고위험 신호 없음',
      detail: '현재 규칙 기준 AR_AGING_STALE·SUSPENSE_HIGH 이슈가 없습니다.',
      metricKeys: ['arStaleRatio', 'suspenseBalance'],
      evidence: 'no AR/suspense high flags',
    });
  }

  return { strengths, priority1, priority2: filteredP2 };
}
