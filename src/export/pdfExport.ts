import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { ENTITY_LABEL } from '../domain/entityTypes';
import type { AnalysisReport } from '../domain/types';

function formatWon(n: number | null | undefined): string {
  if (n == null) return '—';
  return `${n.toLocaleString('ko-KR')}원`;
}

function buildReportHtml(report: AnalysisReport): string {
  const m = report.meta;
  const strengths =
    report.strengths.length === 0
      ? `<p class="muted">이번 진단에서 자동 장점 항목 없음 — 개선 항 우선 검토</p>`
      : `<ul>${report.strengths
          .map(
            (s) =>
              `<li><strong>${escapeHtml(s.title)}</strong> — ${escapeHtml(s.detail)}</li>`,
          )
          .join('')}</ul>`;

  const p1 =
    report.priority1.length === 0
      ? `<p class="muted">해당 없음</p>`
      : `<ul>${report.priority1
          .map(
            (p) =>
              `<li><strong>${escapeHtml(p.title)}</strong> — ${escapeHtml(p.message)}<br/><em>→ ${escapeHtml(p.actionHint)}</em></li>`,
          )
          .join('')}</ul>`;

  const p2 =
    report.priority2.length === 0
      ? `<p class="muted">해당 없음</p>`
      : `<ul>${report.priority2
          .map(
            (p) =>
              `<li><strong>${escapeHtml(p.title)}</strong> — ${escapeHtml(p.message)}</li>`,
          )
          .join('')}</ul>`;

  return `
  <div id="pdf-root" style="width:794px;padding:40px;font-family:'Noto Sans KR',sans-serif;color:#1a1a1a;background:#fff;box-sizing:border-box;">
    <h1 style="font-size:20px;margin:0 0 8px;">기업 재무·경영 진단 보고서</h1>
    <p style="margin:0 0 4px;font-size:13px;">${escapeHtml(m.clientName)} · ${escapeHtml(ENTITY_LABEL[m.entityType])} · ${escapeHtml(m.industriesLabel)} · ${escapeHtml(m.analysisAsOf)}</p>
    <p style="margin:0 0 16px;font-size:12px;color:#555;">Case ${escapeHtml(m.caseId)} · 요율연도 ${m.rateTableYear} · 경영 진단 보조</p>
    <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:20px;">
      <tr>
        <td style="border:1px solid #ddd;padding:6px;">월 TEC 합<br/><b>${formatWon(report.tec.tecTotalMonth)}</b></td>
        <td style="border:1px solid #ddd;padding:6px;">1인 TEC<br/><b>${formatWon(report.tec.tecPerEmployeeMonth)}</b></td>
        <td style="border:1px solid #ddd;padding:6px;">TEC 배수<br/><b>${report.tec.tecToBaseMultiplier}</b></td>
      </tr>
      <tr>
        <td style="border:1px solid #ddd;padding:6px;">월 고정비<br/><b>${formatWon(report.fixedCost.totalMonth)}</b></td>
        <td style="border:1px solid #ddd;padding:6px;">기업 BEP<br/><b>${formatWon(report.bep.bepCompanyMonth)}</b></td>
        <td style="border:1px solid #ddd;padding:6px;">현금–장부 괴리<br/><b>${formatWon(report.cashVsBook.cashBookGap)}</b> (${report.cashVsBook.gapRatio})</td>
      </tr>
    </table>
    <h2 style="font-size:16px;border-bottom:2px solid #222;padding-bottom:4px;">1. 장점</h2>
    ${strengths}
    <h2 style="font-size:16px;border-bottom:2px solid #222;padding-bottom:4px;margin-top:24px;">2. 개선</h2>
    <h3 style="font-size:14px;">(1) 개선 1순위 (반드시/신속하게) [${report.priority1.length}]</h3>
    ${p1}
    <h3 style="font-size:14px;">(2) 개선 2순위 [${report.priority2.length}]</h3>
    ${p2}
    <div style="margin-top:28px;padding-top:12px;border-top:1px solid #ccc;font-size:11px;color:#444;">
      <p>가정: 원가율 ${report.assumptions.cogsRate} · 기타고정 ${report.assumptions.otherFixedRate} · 공헌이익률 ${report.assumptions.contributionMargin} (출처: ${escapeHtml(report.assumptions.assumptionSource)})</p>
      <p>${escapeHtml(report.disclaimer)}</p>
      <p>verificationNeeded=${String(m.verificationNeeded)}</p>
    </div>
  </div>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Render Korean report HTML → canvas → multi-page PDF. */
export async function downloadPdfReport(report: AnalysisReport): Promise<void> {
  // Ensure Korean web font is available for canvas rasterization.
  const fontLinkId = 'noto-sans-kr-pdf';
  if (!document.getElementById(fontLinkId)) {
    const link = document.createElement('link');
    link.id = fontLinkId;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;600;700&display=swap';
    document.head.appendChild(link);
    await document.fonts.ready.catch(() => undefined);
    await new Promise((r) => setTimeout(r, 400));
  }

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.innerHTML = buildReportHtml(report);
  document.body.appendChild(host);

  try {
    const el = host.querySelector('#pdf-root') as HTMLElement;
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const safeName = report.meta.clientName.replace(/[\\/:*?"<>|]/g, '_');
    pdf.save(`diagnosis_${safeName}_${report.meta.analysisAsOf}.pdf`);
  } finally {
    document.body.removeChild(host);
  }
}
