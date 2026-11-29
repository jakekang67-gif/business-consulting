import * as XLSX from 'xlsx';
import { ENTITY_LABEL } from '../domain/entityTypes';
import type { AnalysisReport } from '../domain/types';

function won(n: number | null | undefined): string | number {
  if (n == null) return '—';
  return n;
}

export function downloadExcelReport(report: AnalysisReport): void {
  const wb = XLSX.utils.book_new();
  const m = report.meta;

  const summaryAoA: (string | number)[][] = [
    ['상호', m.clientName],
    ['Case ID', m.caseId],
    ['업종', m.industriesLabel],
    ['사업자 유형', ENTITY_LABEL[m.entityType]],
    ['대상 연도', m.taxYear],
    ['기준일', m.analysisAsOf],
    ['요율 연도', m.rateTableYear],
    [
      '자료 수취',
      `필수 ${m.checklistSummary.requiredDone}/${m.checklistSummary.requiredTotal}, 권장누락 ${m.checklistSummary.recommendedMissing}`,
    ],
    [],
    ['핵심 수치', '값'],
    ['월 TEC 합', won(report.tec.tecTotalMonth)],
    ['1인당 월 TEC', won(report.tec.tecPerEmployeeMonth)],
    ['TEC 배수', report.tec.tecToBaseMultiplier],
    ['월 확정 고정비', won(report.fixedCost.totalMonth)],
    ['기업 BEP(월)', won(report.bep.bepCompanyMonth)],
    ['1인 최소 생존 매출', won(report.bep.bepPerEmployee)],
    ['현금–장부 괴리', won(report.cashVsBook.cashBookGap)],
    ['괴리 비율', report.cashVsBook.gapRatio],
    [],
    ['1. 장점'],
    ['제목', '상세', '관련지표'],
  ];

  if (report.strengths.length === 0) {
    summaryAoA.push([
      '(없음)',
      '이번 진단에서 자동 장점 항목 없음 — 개선 항 우선 검토',
      '',
    ]);
  } else {
    for (const s of report.strengths) {
      summaryAoA.push([s.title, s.detail, s.metricKeys.join(', ')]);
    }
  }

  summaryAoA.push([]);
  summaryAoA.push(['2. 개선']);
  summaryAoA.push(['(1) 개선 1순위 (반드시/신속하게)']);
  summaryAoA.push(['이슈ID', '제목', '메시지', '조치힌트', 'evidence']);
  for (const p of report.priority1) {
    summaryAoA.push([p.issueId, p.title, p.message, p.actionHint, p.evidence]);
  }
  summaryAoA.push([]);
  summaryAoA.push(['(2) 개선 2순위']);
  summaryAoA.push(['이슈ID', '제목', '메시지', '조치힌트', 'evidence']);
  for (const p of report.priority2) {
    summaryAoA.push([p.issueId, p.title, p.message, p.actionHint, p.evidence]);
  }
  summaryAoA.push([]);
  summaryAoA.push(['면책', report.disclaimer]);
  summaryAoA.push([
    'verificationNeeded',
    String(report.meta.verificationNeeded),
  ]);

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(summaryAoA),
    '요약',
  );

  const metrics = [
    ['필드', '값'],
    ['tecTotalMonth', report.tec.tecTotalMonth],
    ['tecPerEmployeeMonth', report.tec.tecPerEmployeeMonth],
    ['tecToBaseMultiplier', report.tec.tecToBaseMultiplier],
    ['headcount', report.tec.headcount],
    ['laborCostToSales', report.tec.laborCostToSales ?? ''],
    ['fixedCost.totalMonth', report.fixedCost.totalMonth],
    ['fixedCost.leaseMonth', report.fixedCost.leaseMonth],
    ['fixedCost.rentalMonth', report.fixedCost.rentalMonth],
    ['fixedCost.loanMonth', report.fixedCost.loanMonth],
    ['bepCompanyMonth', report.bep.bepCompanyMonth ?? ''],
    ['bepPerEmployee', report.bep.bepPerEmployee ?? ''],
    ['cogsRate', report.bep.cogsRate],
    ['otherFixedRate', report.bep.otherFixedRate],
    ['contributionMargin', report.bep.contributionMargin],
    ['bookProfit', report.cashVsBook.bookProfit],
    ['netCashFlow', report.cashVsBook.netCashFlow],
    ['cashBookGap', report.cashVsBook.cashBookGap],
    ['gapRatio', report.cashVsBook.gapRatio],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(metrics),
    '핵심수치',
  );

  const p1Set = new Set(report.priority1.map((p) => p.issueId));
  const issueRows: (string | number)[][] = [
    ['id', 'severity', 'message', 'bucket', 'evidence'],
  ];
  for (const i of report.issues) {
    const bucket = p1Set.has(i.id) ? 'P1' : 'P2';
    issueRows.push([i.id, i.severity, i.message, bucket, i.evidence]);
  }
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(issueRows),
    '이슈',
  );

  const assumptions = [
    ['항목', '값'],
    ['cogsRate', report.assumptions.cogsRate],
    ['otherFixedRate', report.assumptions.otherFixedRate],
    ['contributionMargin', report.assumptions.contributionMargin],
    ['assumptionSource', report.assumptions.assumptionSource],
    ['verificationNeeded', String(report.meta.verificationNeeded)],
    ['rateTableYear', report.meta.rateTableYear],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(assumptions),
    '가정',
  );

  const recv: (string | number)[][] = [
    [
      '필수완료',
      `${m.checklistSummary.requiredDone}/${m.checklistSummary.requiredTotal}`,
    ],
    ['권장누락', m.checklistSummary.recommendedMissing],
    ['업종', m.industriesLabel],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(recv),
    '수취현황',
  );

  const safeName = m.clientName.replace(/[\\/:*?"<>|]/g, '_');
  XLSX.writeFile(wb, `diagnosis_${safeName}_${m.analysisAsOf}.xlsx`);
}
