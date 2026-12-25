/**
 * Business-registration OCR stub.
 * Real OCR (Tesseract / cloud vision) can replace this later.
 * For MVP: pattern-match filename / optional text; otherwise return editable blanks.
 */

export interface BizRegOcrResult {
  clientName?: string;
  businessRegNo?: string;
  entityType?: 'corp' | 'sole' | 'simplified_vat';
  businessTypeText?: string;
  confidence: number;
  stub: boolean;
  note: string;
}

/** Normalize BRN to digits only. */
export function normalizeBizRegNo(raw: string): string {
  return raw.replace(/\D/g, '');
}

/**
 * Attempt "OCR" from filename hints. Always marked stub so consultant confirms.
 */
export async function stubBizRegOcr(
  file: File,
): Promise<BizRegOcrResult> {
  const name = file.name.toLowerCase();

  // Very light heuristic: if filename contains digits that look like a BRN.
  const digitMatch = file.name.replace(/\D/g, '').match(/\d{10}/);
  const looksCorp = /corp|주식회사|㈜|유한/.test(name);
  const looksSimplified = /간이|simplified/.test(name);
  const looksSole = /sole|개인|개인사업/.test(name);

  if (digitMatch || looksCorp || looksSole || looksSimplified) {
    return {
      clientName: looksCorp ? 'OCR추출_주식회사' : undefined,
      businessRegNo: digitMatch ? digitMatch[0] : undefined,
      entityType: looksCorp
        ? 'corp'
        : looksSimplified
          ? 'simplified_vat'
          : looksSole
            ? 'sole'
            : undefined,
      businessTypeText: undefined,
      confidence: 0.35,
      stub: true,
      note: '파일명 기반 스텁 OCR — 값을 확인하고 수정하세요.',
    };
  }

  // Demo-friendly autofill when user drops a generic biz-reg image in demo flow.
  if (/biz|사업자|등록/.test(name)) {
    return {
      clientName: 'OCR초안_상호확인필요',
      businessRegNo: '0000000000',
      entityType: undefined,
      confidence: 0.2,
      stub: true,
      note: '스텁 OCR 초안입니다. 상호·번호·법인/개인을 직접 확정하세요.',
    };
  }

  return {
    confidence: 0,
    stub: true,
    note: 'OCR 미구현/저신뢰 — 수동 입력으로 진행하세요.',
  };
}
