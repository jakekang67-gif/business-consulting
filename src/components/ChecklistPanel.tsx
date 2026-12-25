import { resolveChecklist } from '../domain/checklist';
import { entityChecklistNote } from '../domain/entityTypes';
import type {
  EntityType,
  IndustryCode,
  RequirementLevel,
  UploadedFile,
} from '../domain/types';

const LEVEL_KO: Record<RequirementLevel, string> = {
  required: '필수',
  recommended: '권장',
  optional: '선택',
  na: 'N/A',
};

interface Props {
  entityType: EntityType;
  industries: IndustryCode[];
  uploads: UploadedFile[];
}

export function ChecklistPanel({ entityType, industries, uploads }: Props) {
  const slots = resolveChecklist(industries, uploads, entityType);
  const primary = slots.filter((s) => s.def.phase === 'primary');
  const secondary = slots.filter((s) => s.def.phase === 'secondary');
  const aux = slots.filter((s) => s.def.phase === 'aux');

  function Section({
    title,
    items,
  }: {
    title: string;
    items: typeof slots;
  }) {
    if (items.length === 0) return null;
    return (
      <div className="checklist-section">
        <h3>{title}</h3>
        <ul className="checklist">
          {items.map((s) => (
            <li key={s.def.slotId} className={s.hasUpload ? 'done' : s.level}>
              <span className={`badge ${s.level}`}>{LEVEL_KO[s.level]}</span>
              <span className="name">{s.nameKo}</span>
              <span className="period">{s.def.periodHint}</span>
              <span className="status">
                {s.hasUpload
                  ? `✓ ${s.files.length}개`
                  : s.level === 'required'
                    ? '미수취'
                    : '—'}
              </span>
              {s.def.sensitive && <span className="sens">민감</span>}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (industries.length === 0) {
    return (
      <p className="field-hint">업종을 선택하면 UNION 체크리스트가 표시됩니다.</p>
    );
  }

  return (
    <div className="checklist-panel">
      <p className="entity-note">{entityChecklistNote(entityType)}</p>
      <Section title="1차 · 공식 재무·세무 / 채권·채무" items={primary} />
      <Section title="2차 · 현금흐름·고정비 / 인건비 / 원가" items={secondary} />
      <Section title="보조" items={aux} />
    </div>
  );
}
