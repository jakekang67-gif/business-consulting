import type { IndustryCode, RequirementLevel } from './types';

export interface IndustryMeta {
  code: IndustryCode;
  labelKo: string;
  note: string;
}

export const INDUSTRIES: IndustryMeta[] = [
  { code: 'it_professional', labelKo: 'IT/전문서비스', note: '무재고·서비스 중심' },
  { code: 'manufacturing', labelKo: '제조', note: '원가·재고 필수에 가깝게' },
  { code: 'wholesale_retail', labelKo: '유통/도소매', note: '수입·온/오프라인 판매 포함' },
  { code: 'food_service', labelKo: '외식', note: '원재료·임대·인건비 비중 큼' },
  { code: 'construction', labelKo: '건설', note: '현장·공사원가·프로젝트 손익' },
  {
    code: 'field_inspection_service',
    labelKo: '현장 검사·설비서비스',
    note: '장비 출장 검사, 리스·현장 손익 권장',
  },
  { code: 'logistics_transport', labelKo: '물류·운송', note: '매입·재고 + 차량 플릿' },
  { code: 'healthcare', labelKo: '의료·헬스케어', note: '서비스 ≈ IT/전문' },
  { code: 'education', labelKo: '교육·학원', note: '서비스 ≈ IT/전문' },
  { code: 'real_estate_rental', labelKo: '부동산·임대', note: 'lease-heavy' },
  { code: 'franchise_hq', labelKo: '프랜차이즈 본사', note: '다점포 P&L 권장' },
  { code: 'other', labelKo: '기타', note: '공통 규칙 + 원가 선택' },
];

export const INDUSTRY_LABEL: Record<IndustryCode, string> = Object.fromEntries(
  INDUSTRIES.map((i) => [i.code, i.labelKo]),
) as Record<IndustryCode, string>;

/** Industry cost assumptions (unverified placeholders). */
export interface IndustryCostAssumption {
  cogsRate: number | null;
  otherFixedRate: number | null;
  contributionMargin: number | null;
}

export const INDUSTRY_COST_DEFAULTS: Record<IndustryCode, IndustryCostAssumption> = {
  it_professional: { cogsRate: 0.1, otherFixedRate: 0.2, contributionMargin: 0.7 },
  healthcare: { cogsRate: 0.1, otherFixedRate: 0.2, contributionMargin: 0.7 },
  education: { cogsRate: 0.1, otherFixedRate: 0.2, contributionMargin: 0.7 },
  field_inspection_service: { cogsRate: 0.35, otherFixedRate: 0.15, contributionMargin: 0.5 },
  construction: { cogsRate: 0.35, otherFixedRate: 0.15, contributionMargin: 0.5 },
  food_service: { cogsRate: 0.4, otherFixedRate: 0.25, contributionMargin: 0.35 },
  wholesale_retail: { cogsRate: 0.6, otherFixedRate: 0.15, contributionMargin: 0.25 },
  manufacturing: { cogsRate: 0.6, otherFixedRate: 0.15, contributionMargin: 0.25 },
  logistics_transport: { cogsRate: 0.6, otherFixedRate: 0.15, contributionMargin: 0.25 },
  real_estate_rental: { cogsRate: null, otherFixedRate: null, contributionMargin: null },
  franchise_hq: { cogsRate: null, otherFixedRate: null, contributionMargin: null },
  other: { cogsRate: null, otherFixedRate: null, contributionMargin: null },
};

const LEVEL_RANK: Record<RequirementLevel, number> = {
  required: 4,
  recommended: 3,
  optional: 2,
  na: 1,
};

/** Pick the strongest requirement (UNION). */
export function unionLevel(levels: RequirementLevel[]): RequirementLevel {
  if (levels.length === 0) return 'na';
  return levels.reduce((best, cur) =>
    LEVEL_RANK[cur] > LEVEL_RANK[best] ? cur : best,
  );
}

/**
 * Resolve conservative (lowest contribution margin) industry defaults for multi-select.
 * Returns nulls when any selected industry lacks defaults and no usable peer exists.
 */
export function resolveCostAssumptions(
  industries: IndustryCode[],
): IndustryCostAssumption & { sourceIndustry: IndustryCode | null } {
  const usable = industries
    .map((code) => ({ code, ...INDUSTRY_COST_DEFAULTS[code] }))
    .filter((a) => a.contributionMargin != null) as Array<{
    code: IndustryCode;
    cogsRate: number;
    otherFixedRate: number;
    contributionMargin: number;
  }>;

  if (usable.length === 0) {
    return {
      cogsRate: null,
      otherFixedRate: null,
      contributionMargin: null,
      sourceIndustry: null,
    };
  }

  usable.sort((a, b) => a.contributionMargin - b.contributionMargin);
  const pick = usable[0];
  return {
    cogsRate: pick.cogsRate,
    otherFixedRate: pick.otherFixedRate,
    contributionMargin: pick.contributionMargin,
    sourceIndustry: pick.code,
  };
}

export function industriesLabel(codes: IndustryCode[]): string {
  return codes.map((c) => INDUSTRY_LABEL[c] ?? c).join(', ');
}
