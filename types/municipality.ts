// Datamodell för Sveriges kommuner och deras lokala husbilsregler.
// Strukturen är utformad så att samma fält direkt kan flyttas till Supabase i steg 4.

import type { AppLanguage } from '@/i18n';

export type RuleStatus = 'standard' | 'restricted_zones' | 'strict_ban' | 'unverified';

/** Snabbbedömning för en konkret fråga (grön / gul / röd) */
export type VerdictLevel = 'allowed' | 'conditional' | 'forbidden';

export interface LocalizedText {
  sv: string;
  en: string;
}

export interface RuleVerdict {
  level: VerdictLevel;
  /** Kort och rakt besked på en rad */
  label: LocalizedText;
}

export interface LocalZone {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  status: Exclude<RuleStatus, 'unverified'>;
  /** Valfria koordinater för framtida zonmarkering på kartan */
  lat?: number;
  lng?: number;
}

export interface MunicipalityBase {
  /** Officiell 4-siffrig kommunkod från SCB */
  code: string;
  /** Officiellt kommunnamn */
  name: string;
  /** 2-siffrig länskod från SCB */
  countyCode: string;
  /** Länets namn */
  county: string;
  /** Ungefärlig mittpunkt (latitud) för karta och sortering */
  lat: number;
  /** Ungefärlig mittpunkt (longitud) för karta och sortering */
  lng: number;
}

export interface MunicipalityRule {
  status: Exclude<RuleStatus, 'unverified'>;
  /** Kort sammanfattning som användaren ser direkt */
  summary: LocalizedText;
  /** Snabbchecklista med tre tydliga besked (Ja / Beror på / Nej) */
  verdicts: {
    dayParking: RuleVerdict;
    overnightInVehicle: RuleVerdict;
    campingPublic: RuleVerdict;
  };
  /** Kort citat eller hänvisning till exakt paragraf i kommunens föreskrifter */
  ordinanceQuote?: LocalizedText;
  /** Vad som gäller för vanlig parkering och att sova i husbilen */
  parkingOvernight: LocalizedText;
  /** Vad som gäller för camping (stolar, bord, markis, stödben) på offentlig plats */
  campingPublicSpace: LocalizedText;
  /** Kända zoner, tätorter, badplatser eller naturreservat med särskilda regler */
  zones: LocalZone[];
  /** Länk till kommunens officiella webbplats eller föreskrifter */
  sourceUrl: string;
  /** Tydlig etikett för källan */
  sourceLabel: LocalizedText;
  /** Senaste datum då reglerna kontrollerades (ÅÅÅÅ-MM-DD) */
  lastVerified: string;
}

export interface Municipality extends MunicipalityBase {
  /** Null innebär att kommunen ännu inte har granskats manuellt */
  rule: MunicipalityRule | null;
}

/**
 * Hämtar rätt språkversion från en tvåspråkig text.
 */
export function getLocalizedText(text: LocalizedText, lang: AppLanguage): string {
  return lang === 'en' ? text.en : text.sv;
}
