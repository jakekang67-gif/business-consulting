import { INDUSTRIES } from '../domain/industries';
import type { IndustryCode } from '../domain/types';

interface Props {
  value: IndustryCode[];
  onChange: (next: IndustryCode[]) => void;
}

export function IndustrySelect({ value, onChange }: Props) {
  function toggle(code: IndustryCode) {
    if (value.includes(code)) {
      onChange(value.filter((c) => c !== code));
    } else {
      onChange([...value, code]);
    }
  }

  return (
    <fieldset className="industry-select">
      <legend>업종 (다중선택 · UNION 체크리스트)</legend>
      <div className="industry-grid">
        {INDUSTRIES.map((ind) => {
          const checked = value.includes(ind.code);
          return (
            <label key={ind.code} className={checked ? 'chip on' : 'chip'}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(ind.code)}
              />
              <span className="chip-label">{ind.labelKo}</span>
              <span className="chip-note">{ind.note}</span>
            </label>
          );
        })}
      </div>
      {value.length === 0 && (
        <p className="field-hint warn">업종을 1개 이상 선택하세요.</p>
      )}
    </fieldset>
  );
}
