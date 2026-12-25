import type { EntityType, RequirementLevel } from './types';

export const ENTITY_TYPES: {
  code: EntityType;
  labelKo: string;
  shortNote: string;
}[] = [
  {
    code: 'corp',
    labelKo: '법인',
    shortNote: '법인세·법인카드·가지급금 중심',
  },
  {
    code: 'sole',
    labelKo: '개인사업자(일반과세)',
    shortNote: '종합소득세·사업용 카드',
  },
  {
    code: 'simplified_vat',
    labelKo: '간이과세자',
    shortNote: '부가세 상세 축소 · 종합소득세',
  },
];

export const ENTITY_LABEL: Record<EntityType, string> = {
  corp: '법인',
  sole: '개인사업자(일반과세)',
  simplified_vat: '간이과세자',
};

/** UI banner when entity type drives checklist differences. */
export function entityChecklistNote(entityType: EntityType): string {
  switch (entityType) {
    case 'corp':
      return '법인: 법인세 세무조정·법인카드·가지급금 등 법인 전용 슬롯이 표시됩니다. 업종 UNION과 함께 적용됩니다.';
    case 'sole':
      return '개인사업자(일반과세): 종합소득세·사업용 카드 중심으로 표시됩니다. 법인 전용(가지급금 필수 등) 슬롯은 숨기거나 완화됩니다.';
    case 'simplified_vat':
      return '간이과세자: 부가세는 간이 신고 수준으로 완화(권장·선택)하고, 상세 분기 과세표준 부담을 줄입니다. 종합소득세·사업용 카드 기준이며 업종 UNION과 함께 적용됩니다.';
  }
}

/**
 * Entity-type overrides on top of industry UNION.
 * `na` hides the slot entirely for that entity.
 * `nameKo` renames the slot label for the entity.
 */
export interface EntitySlotOverride {
  level?: RequirementLevel;
  nameKo?: string;
}

export const ENTITY_SLOT_OVERRIDES: Record<
  EntityType,
  Partial<Record<string, EntitySlotOverride>>
> = {
  corp: {
    tax_adjustment: {
      level: 'required',
      nameKo: '법인세 세무조정계산서',
    },
    card_txns: {
      level: 'required',
      nameKo: '법인카드 사용내역',
    },
    vat_returns: {
      level: 'required',
      nameKo: '부가가치세 과세표준·신고서',
    },
    suspense_ledger: {
      level: 'required',
      nameKo: '가지급금·가수금 계정별 원장',
    },
    fs_statements: { level: 'required' },
    trial_balance: { level: 'required' },
  },
  sole: {
    tax_adjustment: {
      level: 'required',
      nameKo: '종합소득세 세무조정·신고 관련',
    },
    card_txns: {
      level: 'required',
      nameKo: '사업용 카드 사용내역',
    },
    vat_returns: {
      level: 'required',
      nameKo: '부가가치세 과세표준·신고서',
    },
    // 가지급금은 법인 이슈에 가깝 → 개인은 숨김 (인출은 통장·카드로 점검)
    suspense_ledger: { level: 'na' },
    fs_statements: {
      level: 'recommended',
      nameKo: '재무제표·소득금액 관련 자료',
    },
    trial_balance: { level: 'recommended' },
    // 1인 사업자 많음 → 인건비 슬롯 완화
    payroll: { level: 'recommended' },
    org_roster: { level: 'recommended' },
    insurance_notices: { level: 'recommended' },
    retirement: { level: 'optional' },
    ar_aging: { level: 'recommended' },
  },
  simplified_vat: {
    tax_adjustment: {
      level: 'required',
      nameKo: '종합소득세 세무조정·신고 관련',
    },
    card_txns: {
      level: 'recommended',
      nameKo: '사업용 카드 사용내역',
    },
    // 간이과세: 부가세 상세(과세표준 증명·분기 세트) 부담 축소
    vat_returns: {
      level: 'recommended',
      nameKo: '부가가치세 간이과세 신고서',
    },
    suspense_ledger: { level: 'na' },
    fs_statements: {
      level: 'optional',
      nameKo: '소득·매출 관련 참고 자료',
    },
    trial_balance: { level: 'optional' },
    ar_aging: { level: 'optional' },
    payroll: { level: 'optional' },
    org_roster: { level: 'optional' },
    insurance_notices: { level: 'optional' },
    retirement: { level: 'na' },
    // 간이는 대출·임대도 권장 수준으로
    loan_schedule: { level: 'recommended' },
    lease_contracts: { level: 'recommended' },
  },
};
