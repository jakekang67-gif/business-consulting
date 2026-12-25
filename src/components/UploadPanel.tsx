import { useEffect, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import {
  extOf,
  isNumericExt,
  resolveChecklist,
} from '../domain/checklist';
import { stubBizRegOcr, normalizeBizRegNo } from '../parse/bizRegOcr';
import type {
  CaseRecord,
  EntityType,
  IndustryCode,
  UploadedFile,
} from '../domain/types';

interface Props {
  entityType: EntityType;
  industries: IndustryCode[];
  uploads: UploadedFile[];
  onUploadsChange: (files: UploadedFile[]) => void;
  onBizRegAutofill: (partial: Partial<CaseRecord>) => void;
}

export function UploadPanel({
  entityType,
  industries,
  uploads,
  onUploadsChange,
  onBizRegAutofill,
}: Props) {
  const [activeSlot, setActiveSlot] = useState<string>('fs_statements');
  const [message, setMessage] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const slots = resolveChecklist(industries, uploads, entityType);
  const active = slots.find((s) => s.def.slotId === activeSlot) ?? slots[0];

  useEffect(() => {
    const visible = resolveChecklist(industries, uploads, entityType);
    if (visible.length === 0) return;
    if (!visible.some((s) => s.def.slotId === activeSlot)) {
      setActiveSlot(visible[0].def.slotId);
    }
    // Re-sync only when entity/industry changes may hide the active slot.
  }, [entityType, industries]);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || !active) return;
    const slot = active.def;
    const next = [...uploads];

    for (const file of Array.from(fileList)) {
      const ext = extOf(file.name);
      if (!slot.allowedExt.includes(ext)) {
        setMessage(
          `형식 오류: ${file.name} — 허용: ${slot.allowedExt.join(', ')}`,
        );
        continue;
      }
      if (file.size === 0) {
        setMessage(`빈 파일: ${file.name}`);
        continue;
      }

      let role: UploadedFile['role'] = 'fallback_store';
      let parseStatus: UploadedFile['parseStatus'] = 'unparsed';
      let note: string | undefined;

      if (isNumericExt(ext)) {
        role = 'primary_numeric';
        parseStatus = 'ok';
        note = 'Excel/CSV 우선 파싱 대상 (MVP: 메타 수취 + 스텁 수치)';
      } else if (slot.slotId === 'biz_reg_cert') {
        role = 'ocr_source';
        const ocr = await stubBizRegOcr(file);
        if (ocr.confidence > 0) {
          parseStatus = 'stub_ocr';
          note = ocr.note;
          onBizRegAutofill({
            clientName: ocr.clientName,
            businessRegNo: ocr.businessRegNo
              ? normalizeBizRegNo(ocr.businessRegNo)
              : undefined,
            entityType: ocr.entityType,
            notes: ocr.businessTypeText
              ? `업태·종목(OCR): ${ocr.businessTypeText}`
              : undefined,
          });
        } else {
          parseStatus = 'error';
          note = ocr.note;
        }
      } else {
        role = 'fallback_store';
        parseStatus = 'unparsed';
        note = 'PDF/사진 폴백 — 원본 보관. 수치 확정은 컨설턴트 확인.';
      }

      // Prefer numeric: if adding xlsx/csv, keep pdf as store.
      next.push({
        id: uuid(),
        slotId: slot.slotId,
        name: file.name,
        size: file.size,
        ext,
        uploadedAt: new Date().toISOString(),
        role,
        parseStatus,
        note,
      });
      setMessage(`${file.name} → ${active.nameKo} 업로드됨`);
    }

    onUploadsChange(next);
  }

  function removeFile(id: string) {
    onUploadsChange(uploads.filter((u) => u.id !== id));
  }

  if (industries.length === 0) {
    return <p className="field-hint">업종 선택 후 업로드하세요.</p>;
  }

  return (
    <div className="upload-panel">
      <div className="upload-slots">
        <label>
          슬롯 선택
          <select
            value={active?.def.slotId ?? ''}
            onChange={(e) => setActiveSlot(e.target.value)}
          >
            {slots.map((s) => (
              <option key={s.def.slotId} value={s.def.slotId}>
                [{s.level === 'required' ? '필수' : s.level === 'recommended' ? '권장' : '선택'}]{' '}
                {s.nameKo}
              </option>
            ))}
          </select>
        </label>
        <p className="field-hint">
          허용: {active?.def.allowedExt.join(', ')} · {active?.def.periodHint}
          {' · '}Excel/CSV 우선, PDF/사진은 폴백
          {' · '}사업자 유형에 맞는 슬롯만 표시
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={active?.def.allowedExt.map((e) => `.${e}`).join(',')}
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        {message && <p className="upload-msg">{message}</p>}
      </div>

      <div className="upload-list">
        <h3>업로드된 파일 ({uploads.length})</h3>
        {uploads.length === 0 ? (
          <p className="muted">아직 없음 — 데모 데이터로도 분석 가능</p>
        ) : (
          <ul>
            {uploads.map((u) => (
              <li key={u.id}>
                <code>{u.slotId}</code> {u.name}{' '}
                <span className="muted">
                  ({u.role}/{u.parseStatus})
                </span>
                <button type="button" className="linkish" onClick={() => removeFile(u.id)}>
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
