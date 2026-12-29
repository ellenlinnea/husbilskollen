// Automatiskt bevakningsskript för kommunernas regler (körs t.ex. varje måndag i GitHub Actions).
// Jämför ett SHA-256-fingeravtryck för varje kommuns källsida/PDF och lägger ändringar i rule_drafts.
//
// Körning mot Supabase:  npm run check:rules
// Lokal provkörning:     npm run check:rules:dry

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BUNDLED_RULES = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/rules-bundled.json'), 'utf8')
);

const IS_DRY_RUN = process.argv.includes('--dry-run');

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
 * Tvättar bort skript, stilar och kommentarer så att ren textändring upptäcks utan falsklarm.
 */
function extractReadableText(rawText) {
  return rawText
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchSourceSnapshot(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Husbilskollen-Monitor/1.0' },
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, hash: null, textSample: '' };
  }

  const contentType = res.headers.get('content-type') || '';
  const buffer = Buffer.from(await res.arrayBuffer());

  if (contentType.includes('pdf')) {
    const hash = createHash('sha256').update(buffer).digest('hex');
    return { ok: true, status: res.status, hash, textSample: '' };
  }

  const cleanText = extractReadableText(buffer.toString('utf8'));
  const hash = createHash('sha256').update(cleanText).digest('hex');
  return {
    ok: true,
    status: res.status,
    hash,
    textSample: cleanText.slice(0, 12000),
  };
}

/**
 * Valfri AI-hjälp via Gemini som skapar ett utkast på svenska och engelska när en sida ändrats.
 * Publicerar aldrig automatiskt – hamnar alltid i rule_drafts för godkännande.
 */
async function buildAiDraftProposal(code, sourceUrl, textSample) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !textSample) return null;

  const prompt = [
    `Du granskar en svensk kommuns webbsida (kommunkod ${code}, URL: ${sourceUrl}) för appen Husbilskollen.`,
    'Sammanfatta endast verifierad information om husbilsparkering, övernattning och camping på offentlig plats.',
    'Svara enbart med giltig JSON med fälten: status ("standard"|"restricted_zones"|"strict_ban"), summary_sv, summary_en, notes.',
    '',
    'Utdrag från sidan:',
    textSample.slice(0, 8000),
  ].join('\n');

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(20000),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return rawJson ? JSON.parse(rawJson) : null;
  } catch {
    return null;
  }
}

async function main() {
  loadDotEnv();

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const useCloud = !IS_DRY_RUN && Boolean(supabaseUrl && serviceKey);

  let targets = [];
  if (useCloud) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/municipality_rules?select=code,source_url,source_content_hash`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) {
      throw new Error(`Kunde inte läsa municipality_rules: HTTP ${res.status}`);
    }
    targets = await res.json();
  } else {
    targets = Object.entries(BUNDLED_RULES).map(([code, rule]) => ({
      code,
      source_url: rule.sourceUrl,
      source_content_hash: null,
    }));
  }

  console.log(
    `Kontrollerar ${targets.length} kommuner (${useCloud ? 'Supabase live' : 'lokal provkörning'})...`
  );

  let okCount = 0;
  let changedCount = 0;
  let errorCount = 0;

  for (const row of targets) {
    try {
      const snapshot = await fetchSourceSnapshot(row.source_url);
      if (!snapshot.ok || !snapshot.hash) {
        errorCount += 1;
        console.log(`[FEL]   ${row.code} (${row.source_url}) -> HTTP ${snapshot.status}`);
        continue;
      }

      okCount += 1;
      const hasChanged =
        Boolean(row.source_content_hash) && row.source_content_hash !== snapshot.hash;

      if (hasChanged) {
        changedCount += 1;
        console.log(`[ÄNDRAD] ${row.code} (${row.source_url}) -> ny hash ${snapshot.hash.slice(0, 10)}`);

        if (useCloud) {
          const proposedRule = await buildAiDraftProposal(
            row.code,
            row.source_url,
            snapshot.textSample
          );

          await fetch(`${supabaseUrl}/rest/v1/rule_drafts`, {
            method: 'POST',
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              code: row.code,
              source_url: row.source_url,
              previous_hash: row.source_content_hash,
              new_hash: snapshot.hash,
              proposed_rule: proposedRule,
              status: 'pending',
              notes: 'Automatiskt upptäckt ändring på kommunens källsida.',
            }),
          });
        }
      } else {
        console.log(`[OK]    ${row.code} (${row.source_url}) -> hash ${snapshot.hash.slice(0, 10)}`);
      }

      // Uppdaterar senaste kontrolltidpunkt (och sparar första hash om den saknades)
      if (useCloud) {
        await fetch(
          `${supabaseUrl}/rest/v1/municipality_rules?code=eq.${encodeURIComponent(row.code)}`,
          {
            method: 'PATCH',
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              last_checked_at: new Date().toISOString(),
              ...(row.source_content_hash ? {} : { source_content_hash: snapshot.hash }),
            }),
          }
        );
      }
    } catch (err) {
      errorCount += 1;
      console.log(`[FEL]   ${row.code} (${row.source_url}) -> ${err.message}`);
    }
  }

  console.log(
    `\nSammanfattning: ${okCount} nåbara, ${changedCount} ändrade, ${errorCount} kunde inte hämtas.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
