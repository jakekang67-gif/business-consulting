import type { RateTable } from './types';

/**
 * Year-keyed rate tables. Official shares are null until verified against
 * government notices. sampleEmployerBurdenRate is an explicit placeholder
 * for MVP TEC math and must stay marked verificationNeeded.
 */
export const RATE_TABLES: Record<number, RateTable> = {
  2024: {
    year: 2024,
    asOf: '2024-01-01',
    verificationNeeded: true,
    source: 'placeholder-from-gemini-share-unverified',
    np: { employerShare: null, minBase: null, maxBase: null },
    hi: { employerShare: null },
    ltc: { ratioOfHi: null },
    ei: { unemploymentEmployer: null },
    wc: { defaultAvg: null },
    sampleEmployerBurdenRate: 0.1,
  },
  2025: {
    year: 2025,
    asOf: '2025-01-01',
    verificationNeeded: true,
    source: 'placeholder-from-gemini-share-unverified',
    np: { employerShare: null, minBase: null, maxBase: null },
    hi: { employerShare: null },
    ltc: { ratioOfHi: null },
    ei: { unemploymentEmployer: null },
    wc: { defaultAvg: null },
    sampleEmployerBurdenRate: 0.1,
  },
  2026: {
    year: 2026,
    asOf: '2026-01-01',
    verificationNeeded: true,
    source: 'placeholder-from-gemini-share-unverified',
    np: { employerShare: null, minBase: null, maxBase: null },
    hi: { employerShare: null },
    ltc: { ratioOfHi: null },
    ei: { unemploymentEmployer: null },
    wc: { defaultAvg: null },
    sampleEmployerBurdenRate: 0.1,
  },
};

export function getRateTable(taxYear: number): RateTable {
  return (
    RATE_TABLES[taxYear] ??
    RATE_TABLES[2025] ?? {
      year: taxYear,
      asOf: `${taxYear}-01-01`,
      verificationNeeded: true,
      source: 'fallback-placeholder',
      np: { employerShare: null, minBase: null, maxBase: null },
      hi: { employerShare: null },
      ltc: { ratioOfHi: null },
      ei: { unemploymentEmployer: null },
      wc: { defaultAvg: null },
      sampleEmployerBurdenRate: 0.1,
    }
  );
}

/** TBD thresholds — pilot tuning later. Documented as placeholders. */
export const ISSUE_THRESHOLDS = {
  tecMultiplierHigh: 1.4,
  laborShareHigh: 0.55,
  bepSalesFactor: 1.0,
  cashBookGapRatio: 0.3,
  suspenseHigh: 50_000_000,
  arStaleRatio: 0.25,
  debtServiceVsTec: 0.4,
} as const;
