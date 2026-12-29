// Slår ihop grundlistan med alla 290 svenska kommuner och inlagda lokala regler.
// I steg 4 ersätts/kompletteras PILOT_RULES med synkning från molndatabas (Supabase).

import baseMunicipalities from '@/data/municipalities-base.json';
import bundledRules from '@/data/rules-bundled.json';
import type {
  Municipality,
  MunicipalityBase,
  MunicipalityRule,
  RuleStatus,
} from '@/types/municipality';

const BUNDLED_RULES = bundledRules as unknown as Record<string, MunicipalityRule>;

// Komplett lista med alla 290 svenska kommuner i alfabetisk ordning (sv-SE)
export const MUNICIPALITIES: Municipality[] = (baseMunicipalities as MunicipalityBase[]).map(
  (base) => ({
    ...base,
    rule: BUNDLED_RULES[base.code] ?? null,
  })
);

// Snabb uppslagning per SCB-kommunkod
const MUNICIPALITY_BY_CODE = new Map<string, Municipality>(
  MUNICIPALITIES.map((item) => [item.code, item])
);

/**
 * Returnerar aktuell regelstatus för en kommun.
 */
export function getRuleStatus(municipality: Municipality): RuleStatus {
  return municipality.rule?.status ?? 'unverified';
}

/**
 * Slår upp en kommun via dess 4-siffriga SCB-kod.
 */
export function getMunicipalityByCode(code: string): Municipality | undefined {
  return MUNICIPALITY_BY_CODE.get(code);
}

/**
 * Räknar samman statistik för filter och översikt.
 */
export function getMunicipalityCounts() {
  let verified = 0;
  let standard = 0;
  let restrictedZones = 0;
  let strictBan = 0;
  let unverified = 0;

  for (const item of MUNICIPALITIES) {
    const status = getRuleStatus(item);
    if (status === 'unverified') {
      unverified += 1;
    } else {
      verified += 1;
      if (status === 'standard') standard += 1;
      if (status === 'restricted_zones') restrictedZones += 1;
      if (status === 'strict_ban') strictBan += 1;
    }
  }

  return {
    total: MUNICIPALITIES.length,
    verified,
    standard,
    restrictedZones,
    strictBan,
    unverified,
  };
}
