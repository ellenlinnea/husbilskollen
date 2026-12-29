// Lättviktig klient mot Supabase REST API för att hämta live-regler och skicka ändringsrapporter.
// Fungerar helt utan tunga externa bibliotek och faller tyst tillbaka på offline-läge om .env saknas.

import type { AppLanguage } from '@/i18n';
import type {
  LocalZone,
  MunicipalityRule,
  RuleStatus,
  RuleVerdict,
} from '@/types/municipality';

export type ChangeReportCategory =
  | 'new_ban'
  | 'lifted_ban'
  | 'new_zone'
  | 'wrong_info'
  | 'other';

export interface ChangeReportPayload {
  municipalityCode: string;
  municipalityName: string;
  category: ChangeReportCategory;
  description: string;
  sourceUrl?: string;
  appLanguage: AppLanguage;
}

interface SupabaseRuleRow {
  code: string;
  status: Exclude<RuleStatus, 'unverified'>;
  summary_sv: string;
  summary_en: string;
  verdicts: {
    dayParking: RuleVerdict;
    overnightInVehicle: RuleVerdict;
    campingPublic: RuleVerdict;
  };
  ordinance_quote_sv: string | null;
  ordinance_quote_en: string | null;
  parking_overnight_sv: string;
  parking_overnight_en: string;
  camping_public_space_sv: string;
  camping_public_space_en: string;
  zones: LocalZone[] | null;
  source_url: string;
  source_label_sv: string;
  source_label_en: string;
  last_verified: string;
}

function getSupabaseConfig() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '') ?? '';
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  return { url, anonKey };
}

/**
 * Returnerar true om appen har konfigurerats med en Supabase-databas i .env.
 */
export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey && !url.includes('ditt-projekt'));
}

/**
 * Hämtar alla publicerade kommunregler från Supabase.
 * Returnerar null om molnet inte är konfigurerat eller inte kan nås (t.ex. offline).
 */
export async function fetchPublishedRulesFromCloud(): Promise<
  Record<string, MunicipalityRule> | null
> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const { url, anonKey } = getSupabaseConfig();
  try {
    const response = await fetch(`${url}/rest/v1/municipality_rules?select=*`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    const rows = (await response.json()) as SupabaseRuleRow[];
    const mapped: Record<string, MunicipalityRule> = {};

    for (const row of rows) {
      mapped[row.code] = {
        status: row.status,
        summary: { sv: row.summary_sv, en: row.summary_en },
        verdicts: row.verdicts,
        ordinanceQuote:
          row.ordinance_quote_sv && row.ordinance_quote_en
            ? { sv: row.ordinance_quote_sv, en: row.ordinance_quote_en }
            : undefined,
        parkingOvernight: {
          sv: row.parking_overnight_sv,
          en: row.parking_overnight_en,
        },
        campingPublicSpace: {
          sv: row.camping_public_space_sv,
          en: row.camping_public_space_en,
        },
        zones: Array.isArray(row.zones) ? row.zones : [],
        sourceUrl: row.source_url,
        sourceLabel: { sv: row.source_label_sv, en: row.source_label_en },
        lastVerified: row.last_verified,
      };
    }

    return mapped;
  } catch {
    return null;
  }
}

/**
 * Skickar ett användartips om ändrade regler till Supabase.
 */
export async function sendChangeReportToCloud(
  payload: ChangeReportPayload
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return false;
  }

  const { url, anonKey } = getSupabaseConfig();
  try {
    const response = await fetch(`${url}/rest/v1/change_reports`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        municipality_code: payload.municipalityCode,
        municipality_name: payload.municipalityName,
        category: payload.category,
        description: payload.description.trim(),
        source_url: payload.sourceUrl?.trim() || null,
        app_language: payload.appLanguage,
      }),
    });

    return response.ok;
  } catch {
    return false;
  }
}
