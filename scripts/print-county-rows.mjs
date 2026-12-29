// Konverterar angivna länsfiler i data/counties/ till ett färdigt Supabase-SQL-skript
// (sparas till en lokal scratch-fil eller skrivs till stdout vid uppladdning).

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const files = process.argv.slice(2);
const rows = [];

for (const file of files) {
  const data = JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8'));
  for (const [code, r] of Object.entries(data)) {
    rows.push({
      code,
      status: r.status,
      summary_sv: r.summary.sv,
      summary_en: r.summary.en,
      verdicts: r.verdicts,
      ordinance_quote_sv: r.ordinanceQuote?.sv ?? null,
      ordinance_quote_en: r.ordinanceQuote?.en ?? null,
      parking_overnight_sv: r.parkingOvernight.sv,
      parking_overnight_en: r.parkingOvernight.en,
      camping_public_space_sv: r.campingPublicSpace.sv,
      camping_public_space_en: r.campingPublicSpace.en,
      zones: r.zones ?? [],
      source_url: r.sourceUrl,
      source_label_sv: r.sourceLabel.sv,
      source_label_en: r.sourceLabel.en,
      last_verified: r.lastVerified,
    });
  }
}

console.log(JSON.stringify(rows));
