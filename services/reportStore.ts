// Hanterar ändringsrapporter från användare – skickar direkt till molnet om möjligt,
// annars köas rapporten lokalt i telefonen tills nät och databas är tillgängliga.

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  isSupabaseConfigured,
  sendChangeReportToCloud,
  type ChangeReportPayload,
} from '@/services/supabase';

const PENDING_REPORTS_KEY = 'husbilskollen_pending_reports_v1';

export interface StoredPendingReport extends ChangeReportPayload {
  id: string;
  createdAt: string;
}

async function readPendingReports(): Promise<StoredPendingReport[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredPendingReport[]) : [];
  } catch {
    return [];
  }
}

async function writePendingReports(items: StoredPendingReport[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PENDING_REPORTS_KEY, JSON.stringify(items));
  } catch {
    // Ignorera lagringsfel
  }
}

/**
 * Skickar en användarrapport till Supabase eller sparar den i lokal utkö vid offline-läge.
 */
export async function submitChangeReport(
  payload: ChangeReportPayload
): Promise<{ delivery: 'sent_to_cloud' | 'queued_locally' }> {
  if (isSupabaseConfigured()) {
    const sent = await sendChangeReportToCloud(payload);
    if (sent) {
      return { delivery: 'sent_to_cloud' };
    }
  }

  const existing = await readPendingReports();
  const nextItem: StoredPendingReport = {
    ...payload,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };

  await writePendingReports([...existing, nextItem]);
  return { delivery: 'queued_locally' };
}

/**
 * Försöker skicka iväg eventuella köade offline-rapporter när appen har kontakt med molnet.
 */
export async function flushPendingReports(): Promise<number> {
  const pending = await readPendingReports();
  if (pending.length === 0 || !isSupabaseConfigured()) {
    return pending.length;
  }

  const stillPending: StoredPendingReport[] = [];
  for (const item of pending) {
    const sent = await sendChangeReportToCloud(item);
    if (!sent) {
      stillPending.push(item);
    }
  }

  await writePendingReports(stillPending);
  return stillPending.length;
}

/**
 * Returnerar hur många rapporter som ligger lokalt i utkön.
 */
export async function getPendingReportsCount(): Promise<number> {
  const items = await readPendingReports();
  return items.length;
}
