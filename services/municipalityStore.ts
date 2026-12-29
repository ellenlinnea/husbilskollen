// Lokal offline-cache för kommunernas regler i enheten (AsyncStorage).
// I steg 4 kopplas synkning mot molndatabas (Supabase) in här utan att UI:t behöver ändras.

import AsyncStorage from '@react-native-async-storage/async-storage';

import baseMunicipalities from '@/data/municipalities-base.json';
import bundledRules from '@/data/rules-bundled.json';
import type {
  Municipality,
  MunicipalityBase,
  MunicipalityRule,
} from '@/types/municipality';

// Ökad cache-version så att tidigare 13-kommunerscache ersätts av alla 290 kommuner
const RULES_CACHE_KEY = 'husbilskollen_rules_cache_v2';
const CACHE_SCHEMA_VERSION = 2;

export const BUNDLED_RULES = bundledRules as unknown as Record<string, MunicipalityRule>;

interface StoredRulesCache {
  schemaVersion: number;
  syncedAt: string;
  source: 'bundled' | 'cloud';
  rulesByCode: Record<string, MunicipalityRule>;
}

const BASE_LIST = baseMunicipalities as MunicipalityBase[];

/**
 * Slår ihop grundlistan med 290 kommuner och en uppsättning lokala regler.
 */
export function buildMunicipalitiesList(
  rulesByCode: Record<string, MunicipalityRule>
): Municipality[] {
  return BASE_LIST.map((base) => ({
    ...base,
    rule: rulesByCode[base.code] ?? null,
  }));
}

/**
 * Laddar regler från lokal offline-cache eller initierar cachen från inbyggda regler.
 * Säkerställer att appen alltid har data redo även helt utan mobiltäckning.
 */
export async function loadOfflineRules(): Promise<{
  rulesByCode: Record<string, MunicipalityRule>;
  syncedAt: string;
  source: 'bundled' | 'cloud';
}> {
  try {
    const raw = await AsyncStorage.getItem(RULES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredRulesCache;
      if (parsed.schemaVersion === CACHE_SCHEMA_VERSION && parsed.rulesByCode) {
        // Slår ihop inbyggda uppdateringar med eventuella molnsynkade regler
        const merged =
          parsed.source === 'cloud'
            ? { ...BUNDLED_RULES, ...parsed.rulesByCode }
            : BUNDLED_RULES;
        return {
          rulesByCode: merged,
          syncedAt: parsed.syncedAt,
          source: parsed.source,
        };
      }
    }
  } catch {
    // Faller tryggt tillbaka på inbyggd data vid läsfel
  }

  const nowIso = new Date().toISOString();
  const initialCache: StoredRulesCache = {
    schemaVersion: CACHE_SCHEMA_VERSION,
    syncedAt: nowIso,
    source: 'bundled',
    rulesByCode: BUNDLED_RULES,
  };

  try {
    await AsyncStorage.setItem(RULES_CACHE_KEY, JSON.stringify(initialCache));
  } catch {
    // Ignorera lagringsfel om webbläsaren kör privat läge med begränsad lagring
  }

  return {
    rulesByCode: BUNDLED_RULES,
    syncedAt: nowIso,
    source: 'bundled',
  };
}

/**
 * Sparar nya regler från molndatabasen till enhetens offline-cache (förberett för steg 4).
 */
export async function saveCloudRulesCache(
  rulesByCode: Record<string, MunicipalityRule>
): Promise<string> {
  const syncedAt = new Date().toISOString();
  const payload: StoredRulesCache = {
    schemaVersion: CACHE_SCHEMA_VERSION,
    syncedAt,
    source: 'cloud',
    rulesByCode,
  };

  try {
    await AsyncStorage.setItem(RULES_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignorera lagringsfel
  }

  return syncedAt;
}
