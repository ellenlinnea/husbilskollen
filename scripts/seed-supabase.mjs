// Engångs-/uppdateringsskript som laddar upp våra verifierade pilotregler till Supabase
// och räknar ut start-fingeravtryck (SHA-256) för varje kommuns källsida.
// Körs med: npm run seed:supabase (kräver EXPO_PUBLIC_SUPABASE_URL och SUPABASE_SERVICE_ROLE_KEY i .env)

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BUNDLED_RULES = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/rules-bundled.json'), 'utf8')
);

/**
 * Enkel inläsning av .env-filen utan extra paket.
 */
function loadDotEnv() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

/**
 * Tvättar HTML/text från skript och föränderligt brus innan fingeravtrycket räknas ut.
 */
function normalizeContent(rawText, contentType) {
  if (contentType && contentType.includes('pdf')) {
    return rawText;
  }
  return rawText
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchSourceHash(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Husbilskollen-Monitor/1.0' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    const buffer = Buffer.from(await res.arrayBuffer());
    const normalized = contentType.includes('pdf')
      ? buffer
      : normalizeContent(buffer.toString('utf8'), contentType);
    return createHash('sha256').update(normalized).digest('hex');
  } catch {
    return null;
  }
}

async function main() {
  loadDotEnv();

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    console.error(
      'Saknar EXPO_PUBLIC_SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY. Skapa en .env-fil utifrån .env.example först.'
    );
    process.exit(1);
  }

  const entries = Object.entries(BUNDLED_RULES);
  console.log(`Förbereder uppladdning av ${entries.length} kommuner till Supabase...`);

  const rows = [];
  for (const [code, rule] of entries) {
    const hash = await fetchSourceHash(rule.sourceUrl);
    rows.push({
      code,
      status: rule.status,
      summary_sv: rule.summary.sv,
      summary_en: rule.summary.en,
      verdicts: rule.verdicts,
      ordinance_quote_sv: rule.ordinanceQuote?.sv ?? null,
      ordinance_quote_en: rule.ordinanceQuote?.en ?? null,
      parking_overnight_sv: rule.parkingOvernight.sv,
      parking_overnight_en: rule.parkingOvernight.en,
      camping_public_space_sv: rule.campingPublicSpace.sv,
      camping_public_space_en: rule.campingPublicSpace.en,
      zones: rule.zones,
      source_url: rule.sourceUrl,
      source_label_sv: rule.sourceLabel.sv,
      source_label_en: rule.sourceLabel.en,
      source_content_hash: hash,
      last_verified: rule.lastVerified,
      last_checked_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/municipality_rules`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Supabase svarade med HTTP ${response.status}: ${body}`);
  }

  const saved = await response.json();
  console.log(`Klart! Laddade upp/uppdaterade ${saved.length} kommuner i municipality_rules.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
