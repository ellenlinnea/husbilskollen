// Gemensam kontext för Sveriges 290 kommuner, molnsynk, offline-status och rapportkö.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  BUNDLED_RULES,
  buildMunicipalitiesList,
  loadOfflineRules,
  saveCloudRulesCache,
} from '@/services/municipalityStore';
import { flushPendingReports } from '@/services/reportStore';
import {
  fetchPublishedRulesFromCloud,
  isSupabaseConfigured,
} from '@/services/supabase';
import type { Municipality, MunicipalityRule, RuleStatus } from '@/types/municipality';

interface MunicipalityCounts {
  total: number;
  verified: number;
  standard: number;
  restrictedZones: number;
  strictBan: number;
  unverified: number;
}

interface MunicipalitiesContextValue {
  municipalities: Municipality[];
  counts: MunicipalityCounts;
  getByCode: (code: string) => Municipality | undefined;
  isOfflineReady: boolean;
  isCloudConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncSource: 'bundled' | 'cloud';
  refreshFromCloud: () => Promise<boolean>;
}

const MunicipalitiesContext = createContext<MunicipalitiesContextValue | null>(null);

/**
 * Räknar antal kommuner per status för filter och sammanfattning.
 */
function computeCounts(list: Municipality[]): MunicipalityCounts {
  let verified = 0;
  let standard = 0;
  let restrictedZones = 0;
  let strictBan = 0;
  let unverified = 0;

  for (const item of list) {
    const status: RuleStatus = item.rule?.status ?? 'unverified';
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
    total: list.length,
    verified,
    standard,
    restrictedZones,
    strictBan,
    unverified,
  };
}

export function MunicipalitiesProvider({ children }: { children: ReactNode }) {
  const [rulesByCode, setRulesByCode] = useState<Record<string, MunicipalityRule>>(BUNDLED_RULES);
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncSource, setSyncSource] = useState<'bundled' | 'cloud'>('bundled');

  const isCloudConnected = isSupabaseConfigured();

  // Synkar nya regler från Supabase och skickar eventuella köade offline-tips
  const refreshFromCloud = useCallback(async (): Promise<boolean> => {
    if (!isSupabaseConfigured()) {
      return false;
    }
    setIsSyncing(true);
    try {
      const [cloudRules] = await Promise.all([
        fetchPublishedRulesFromCloud(),
        flushPendingReports(),
      ]);

      if (cloudRules && Object.keys(cloudRules).length > 0) {
        const merged = { ...BUNDLED_RULES, ...cloudRules };
        const syncedAt = await saveCloudRulesCache(merged);
        setRulesByCode(merged);
        setLastSyncedAt(syncedAt);
        setSyncSource('cloud');
        setIsOfflineReady(true);
        return true;
      }
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      // 1. Läs lokal offline-cache direkt
      const cached = await loadOfflineRules();
      if (!active) return;
      setRulesByCode(cached.rulesByCode);
      setLastSyncedAt(cached.syncedAt);
      setSyncSource(cached.source);
      setIsOfflineReady(true);

      // 2. Försök hämta färska regler från molnet i bakgrunden
      if (isSupabaseConfigured()) {
        await refreshFromCloud();
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [refreshFromCloud]);

  const value = useMemo<MunicipalitiesContextValue>(() => {
    const municipalities = buildMunicipalitiesList(rulesByCode);
    const byCode = new Map(municipalities.map((m) => [m.code, m]));

    return {
      municipalities,
      counts: computeCounts(municipalities),
      getByCode: (code: string) => byCode.get(code),
      isOfflineReady,
      isCloudConnected,
      isSyncing,
      lastSyncedAt,
      syncSource,
      refreshFromCloud,
    };
  }, [
    rulesByCode,
    isOfflineReady,
    isCloudConnected,
    isSyncing,
    lastSyncedAt,
    syncSource,
    refreshFromCloud,
  ]);

  return (
    <MunicipalitiesContext.Provider value={value}>
      {children}
    </MunicipalitiesContext.Provider>
  );
}

/**
 * Hook för att läsa kommuner, statistik, molnsynk och offline-status i valfri skärm.
 */
export function useMunicipalities(): MunicipalitiesContextValue {
  const ctx = useContext(MunicipalitiesContext);
  if (!ctx) {
    throw new Error('useMunicipalities måste användas inuti MunicipalitiesProvider');
  }
  return ctx;
}
