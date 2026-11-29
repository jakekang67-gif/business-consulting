import { useMemo, useState } from 'react';
import { v4 as uuid } from 'uuid';
import { ChecklistPanel } from './components/ChecklistPanel';
import { IndustrySelect } from './components/IndustrySelect';
import { ResultsView } from './components/ResultsView';
import { UploadPanel } from './components/UploadPanel';
import { createDemoCase, stubFinancialsFromUploads } from './data/demoCase';
import {
  canMarkReady,
  checklistSummary,
  resolveChecklist,
} from './domain/checklist';
import {
  ENTITY_LABEL,
  ENTITY_TYPES,
  entityChecklistNote,
} from './domain/entityTypes';
import type {
  AnalysisReport,
  CaseRecord,
  EntityType,
  ParsedFinancials,
} from './domain/types';
import { analyzeCase } from './engine/analyze';
import './App.css';

const CONSULTANT_ID = 'consultant-demo';

type Step = 'case' | 'upload' | 'result';

function emptyCase(): CaseRecord {
  const now = new Date().toISOString();
  return {
    caseId: uuid(),
    clientName: '',
    businessRegNo: '',
    entityType: 'corp',
    industries: [],
    taxYear: 2025,
    analysisAsOf: '2025-10-31',
    consultantId: CONSULTANT_ID,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    notes: '',
    disclaimerAck: false,
    uploads: [],
  };
}

export default function App() {
  const [step, setStep] = useState<Step>('case');
  const [caseRec, setCaseRec] = useState<CaseRecord>(emptyCase);
  const [financials, setFinancials] = useState<ParsedFinancials | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [error, setError] = useState('');

  const summary = useMemo(
    () =>
      checklistSummary(
        caseRec.industries,
        caseRec.uploads,
        caseRec.entityType,
      ),
    [caseRec.industries, caseRec.uploads, caseRec.entityType],
  );

  const ready = useMemo(
    () =>
      caseRec.disclaimerAck &&
      caseRec.clientName.trim().length > 0 &&
      caseRec.industries.length > 0 &&
      canMarkReady(
        caseRec.industries,
        caseRec.uploads,
        caseRec.entityType,
      ),
    [caseRec],
  );

  function patch(partial: Partial<CaseRecord>) {
    setCaseRec((prev) => {
      const next: CaseRecord = {
        ...prev,
        ...partial,
        updatedAt: new Date().toISOString(),
      };
      if (partial.entityType && partial.entityType !== prev.entityType) {
        const visibleIds = new Set(
          resolveChecklist(
            next.industries,
            next.uploads,
            next.entityType,
          ).map((s) => s.def.slotId),
        );
        next.uploads = next.uploads.filter((u) => visibleIds.has(u.slotId));
        next.status = canMarkReady(
          next.industries,
          next.uploads,
          next.entityType,
        )
          ? 'ready'
          : 'collecting';
      }
      return next;
    });
  }

  function loadDemo(entityType?: EntityType) {
    const { caseRec: demo, financials: fin } = createDemoCase(
      CONSULTANT_ID,
      entityType ?? caseRec.entityType,
    );
    setCaseRec(demo);
    setFinancials(fin);
    setReport(null);
    setError('');
    setStep('upload');
  }

  function runAnalysis(useDemoNumbers: boolean) {
    setError('');
    if (!caseRec.disclaimerAck) {
      setError('면책 확인에 동의해야 분석을 실행할 수 있습니다.');
      return;
    }
    if (!caseRec.clientName.trim() || caseRec.industries.length === 0) {
      setError('상호와 업종(1개 이상)을 입력하세요.');
      return;
    }

    const demo = createDemoCase(CONSULTANT_ID, caseRec.entityType);
    let caseForAnalysis: CaseRecord = {
      ...caseRec,
      status: 'analyzed',
      updatedAt: new Date().toISOString(),
      disclaimerAck: true,
    };
    let fin: ParsedFinancials;

    if (useDemoNumbers) {
      fin = demo.financials;
      if (caseRec.uploads.length === 0) {
        caseForAnalysis = {
          ...caseForAnalysis,
          uploads: demo.caseRec.uploads,
          clientName: caseRec.clientName || demo.caseRec.clientName,
          businessRegNo: caseRec.businessRegNo || demo.caseRec.businessRegNo,
          entityType: caseRec.entityType || demo.caseRec.entityType,
          industries:
            caseRec.industries.length > 0
              ? caseRec.industries
              : demo.caseRec.industries,
        };
      }
    } else {
      fin = financials ?? stubFinancialsFromUploads(caseForAnalysis);
    }

    setFinancials(fin);
    setCaseRec(caseForAnalysis);
    setReport(analyzeCase(caseForAnalysis, fin));
    setStep('result');
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">BC</span>
          <div>
            <strong>기업 재무·경영 진단</strong>
            <span className="sub">컨설턴트 전용 MVP</span>
          </div>
        </div>
        <nav className="steps" aria-label="진행 단계">
          <button
            type="button"
            className={step === 'case' ? 'on' : ''}
            onClick={() => setStep('case')}
          >
            1. Case
          </button>
          <button
            type="button"
            className={step === 'upload' ? 'on' : ''}
            onClick={() => setStep('upload')}
          >
            2. 자료
          </button>
          <button
            type="button"
            className={step === 'result' ? 'on' : ''}
            onClick={() => report && setStep('result')}
            disabled={!report}
          >
            3. 결과
          </button>
        </nav>
      </header>

      <main className="main">
        {step === 'case' && (
          <section className="panel">
            <div className="panel-head">
              <h1>Case 작성</h1>
              <button
                type="button"
                className="secondary"
                onClick={() => loadDemo()}
              >
                데모 데이터 불러오기
              </button>
            </div>
            <p className="lead">
              고객 자료를 수취한 뒤 컨설턴트가 Case를 만들고 업로드·자동
              분석을 실행합니다. 홈택스 자동 조회는 지원하지 않습니다.
            </p>

            <div className="form-grid">
              <label>
                상호 *
                <input
                  value={caseRec.clientName}
                  onChange={(e) => patch({ clientName: e.target.value })}
                  placeholder="고객사 상호"
                />
              </label>
              <label>
                사업자등록번호
                <input
                  value={caseRec.businessRegNo}
                  onChange={(e) =>
                    patch({
                      businessRegNo: e.target.value.replace(/\D/g, ''),
                    })
                  }
                  placeholder="하이픈 없이"
                />
              </label>
              <label>
                사업자 유형 *
                <select
                  value={caseRec.entityType}
                  onChange={(e) =>
                    patch({ entityType: e.target.value as EntityType })
                  }
                >
                  {ENTITY_TYPES.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.labelKo}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                대상 연도 *
                <input
                  type="number"
                  value={caseRec.taxYear}
                  onChange={(e) =>
                    patch({ taxYear: Number(e.target.value) || 2025 })
                  }
                />
              </label>
              <label>
                진단 기준일 *
                <input
                  type="date"
                  value={caseRec.analysisAsOf}
                  onChange={(e) => patch({ analysisAsOf: e.target.value })}
                />
              </label>
              <label>
                컨설턴트 ID
                <input value={caseRec.consultantId} readOnly />
              </label>
            </div>

            <p className="entity-note">{entityChecklistNote(caseRec.entityType)}</p>

            <IndustrySelect
              value={caseRec.industries}
              onChange={(industries) => patch({ industries })}
            />

            <label className="block">
              메모
              <textarea
                rows={2}
                value={caseRec.notes}
                onChange={(e) => patch({ notes: e.target.value })}
                placeholder="업태·종목 OCR 참고, 특이사항 등"
              />
            </label>

            <label className="ack">
              <input
                type="checkbox"
                checked={caseRec.disclaimerAck}
                onChange={(e) => patch({ disclaimerAck: e.target.checked })}
              />
              본 프로그램은 경영 진단 보조이며 세무·노무·법률 자문이 아님을
              확인합니다. 요율·임계값은 미검증 플레이스홀더입니다.
            </label>

            <div className="actions">
              <button
                type="button"
                disabled={
                  !caseRec.clientName ||
                  caseRec.industries.length === 0 ||
                  !caseRec.disclaimerAck
                }
                onClick={() => setStep('upload')}
              >
                자료 업로드로
              </button>
            </div>
          </section>
        )}

        {step === 'upload' && (
          <section className="panel">
            <div className="panel-head">
              <h1>자료 업로드 · 체크리스트</h1>
              <p className="meta-line">
                {caseRec.clientName} · {ENTITY_LABEL[caseRec.entityType]} · 필수{' '}
                {summary.requiredDone}/{summary.requiredTotal} · 권장누락{' '}
                {summary.recommendedMissing}
                {ready ? ' · 분석 가능' : ' · 필수 미충족 시에도 데모 분석 가능'}
              </p>
            </div>

            <div className="two-col">
              <ChecklistPanel
                entityType={caseRec.entityType}
                industries={caseRec.industries}
                uploads={caseRec.uploads}
              />
              <UploadPanel
                entityType={caseRec.entityType}
                industries={caseRec.industries}
                uploads={caseRec.uploads}
                onUploadsChange={(uploads) =>
                  patch({
                    uploads,
                    status: canMarkReady(
                      caseRec.industries,
                      uploads,
                      caseRec.entityType,
                    )
                      ? 'ready'
                      : 'collecting',
                  })
                }
                onBizRegAutofill={(partial) => {
                  const next: Partial<CaseRecord> = {};
                  if (partial.clientName && !caseRec.clientName) {
                    next.clientName = partial.clientName;
                  } else if (partial.clientName) {
                    next.clientName = partial.clientName;
                  }
                  if (partial.businessRegNo) {
                    next.businessRegNo = partial.businessRegNo;
                  }
                  if (partial.entityType) next.entityType = partial.entityType;
                  if (partial.notes) {
                    next.notes = [caseRec.notes, partial.notes]
                      .filter(Boolean)
                      .join('\n');
                  }
                  patch(next);
                }}
              />
            </div>

            {error && <p className="error">{error}</p>}

            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setStep('case')}
              >
                Case로
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => runAnalysis(true)}
              >
                데모 수치로 분석
              </button>
              <button
                type="button"
                onClick={() => runAnalysis(false)}
                disabled={!caseRec.disclaimerAck || caseRec.industries.length === 0}
              >
                {ready ? '자동 분석 실행' : '부분 자료로 분석 (스텁 수치)'}
              </button>
            </div>
          </section>
        )}

        {step === 'result' && report && <ResultsView report={report} />}
      </main>

      <footer className="app-foot">
        요율·세액·업종 가정은 미검증(verification needed) 플레이스홀더입니다.
      </footer>
    </div>
  );
}
