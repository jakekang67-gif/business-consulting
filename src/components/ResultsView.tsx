import { useState } from 'react';
import { downloadExcelReport } from '../export/excelExport';
import { downloadPdfReport } from '../export/pdfExport';
import { ENTITY_LABEL } from '../domain/entityTypes';
import type { AnalysisReport, PriorityItem } from '../domain/types';
import { formatWon } from '../utils/format';

interface Props {
  report: AnalysisReport;
}

function PriorityList({
  items,
  empty,
}: {
  items: PriorityItem[];
  empty: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (items.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className="priority-list">
      {items.map((p, idx) => {
        const key = `${p.issueId}-${idx}`;
        return (
          <li key={key}>
            <button
              type="button"
              className="priority-row"
              onClick={() => setOpen(open === key ? null : key)}
            >
              <strong>{p.title}</strong>
              <span> — {p.message}</span>
            </button>
            <div className="action-hint">→ {p.actionHint}</div>
            {open === key && (
              <pre className="evidence">{p.evidence}</pre>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ResultsView({ report }: Props) {
  const [busy, setBusy] = useState<'xlsx' | 'pdf' | null>(null);
  const m = report.meta;

  async function onPdf() {
    setBusy('pdf');
    try {
      await downloadPdfReport(report);
    } finally {
      setBusy(null);
    }
  }

  function onExcel() {
    setBusy('xlsx');
    try {
      downloadExcelReport(report);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="results" aria-label="진단 결과">
      <header className="results-head">
        <div>
          <h2>
            {m.clientName}{' '}
            <span className="muted">
              · {ENTITY_LABEL[m.entityType]} · {m.industriesLabel} ·{' '}
              {m.analysisAsOf}
            </span>
          </h2>
          <p className="meta-line">
            Case {m.caseId} · 요율연도 {m.rateTableYear}
            {m.verificationNeeded && (
              <span className="badge warn">verification needed</span>
            )}
          </p>
          <p className="meta-line">
            [자료] 필수 {m.checklistSummary.requiredDone}/
            {m.checklistSummary.requiredTotal} · 권장누락{' '}
            {m.checklistSummary.recommendedMissing}
          </p>
        </div>
        <div className="export-actions">
          <button type="button" onClick={onExcel} disabled={busy !== null}>
            {busy === 'xlsx' ? '생성 중…' : '엑셀 다운로드'}
          </button>
          <button type="button" className="secondary" onClick={() => void onPdf()} disabled={busy !== null}>
            {busy === 'pdf' ? '생성 중…' : 'PDF 다운로드'}
          </button>
        </div>
      </header>

      <div className="metric-strip">
        <div>
          <span className="label">월 TEC 합</span>
          <strong>{formatWon(report.tec.tecTotalMonth)}</strong>
        </div>
        <div>
          <span className="label">1인 TEC</span>
          <strong>{formatWon(report.tec.tecPerEmployeeMonth)}</strong>
        </div>
        <div>
          <span className="label">TEC 배수</span>
          <strong>{report.tec.tecToBaseMultiplier}</strong>
        </div>
        <div>
          <span className="label">월 고정비</span>
          <strong>{formatWon(report.fixedCost.totalMonth)}</strong>
        </div>
        <div>
          <span className="label">기업 BEP</span>
          <strong>{formatWon(report.bep.bepCompanyMonth)}</strong>
        </div>
        <div>
          <span className="label">현금–장부 괴리</span>
          <strong>
            {formatWon(report.cashVsBook.cashBookGap)}{' '}
            <span className="muted">({report.cashVsBook.gapRatio})</span>
          </strong>
        </div>
      </div>

      <section className="report-block">
        <h3>1. 장점</h3>
        {report.strengths.length === 0 ? (
          <p className="muted">
            이번 진단에서 자동 장점 항목 없음 — 개선 항 우선 검토
          </p>
        ) : (
          <ul>
            {report.strengths.map((s) => (
              <li key={s.code}>
                <strong>{s.title}</strong> — {s.detail}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="report-block">
        <h3>2. 개선</h3>
        <h4>
          (1) 개선 1순위 (반드시/신속하게){' '}
          <span className="count">{report.priority1.length}</span>
        </h4>
        <PriorityList items={report.priority1} empty="1순위 이슈 없음" />
        <h4>
          (2) 개선 2순위{' '}
          <span className="count">{report.priority2.length}</span>
        </h4>
        <PriorityList items={report.priority2} empty="2순위 이슈 없음" />
      </section>

      <footer className="results-foot">
        <p>
          가정: 원가율 {report.assumptions.cogsRate} · 기타고정{' '}
          {report.assumptions.otherFixedRate} · 공헌이익률{' '}
          {report.assumptions.contributionMargin} (출처:{' '}
          {report.assumptions.assumptionSource})
        </p>
        <p className="disclaimer">{report.disclaimer}</p>
      </footer>
    </section>
  );
}
