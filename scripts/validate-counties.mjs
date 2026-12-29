// Validerar alla insamlade länsfiler i data/counties/*.json mot SCB:s 290 kommuner
// och kan även slå ihop dem till appens offline-paket (data/rules-bundled.json).
// Kör: node scripts/validate-counties.mjs [--bundle]

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(currentDir, '..');
const baseList = JSON.parse(
  readFileSync(resolve(rootDir, 'data/municipalities-base.json'), 'utf8')
);
const validCodes = new Map(baseList.map((m) => [m.code, m]));

const VALID_STATUS = new Set(['standard', 'restricted_zones', 'strict_ban']);
const VALID_VERDICT = new Set(['allowed', 'conditional', 'forbidden']);

function isLocalizedText(val) {
  return (
    val &&
    typeof val === 'object' &&
    typeof val.sv === 'string' &&
    val.sv.trim().length > 0 &&
    typeof val.en === 'string' &&
    val.en.trim().length > 0
  );
}

function validateRule(code, rule, fileName) {
  const errors = [];
  if (!validCodes.has(code)) {
    errors.push(`${fileName}: okänd SCB-kod "${code}"`);
    return errors;
  }
  if (!VALID_STATUS.has(rule.status)) {
    errors.push(`${fileName} [${code}]: ogiltig status "${rule.status}"`);
  }
  if (!isLocalizedText(rule.summary)) {
    errors.push(`${fileName} [${code}]: saknar summary.sv/en`);
  }
  if (!rule.verdicts || typeof rule.verdicts !== 'object') {
    errors.push(`${fileName} [${code}]: saknar verdicts`);
  } else {
    for (const key of ['dayParking', 'overnightInVehicle', 'campingPublic']) {
      const v = rule.verdicts[key];
      if (!v || !VALID_VERDICT.has(v.level) || !isLocalizedText(v.label)) {
        errors.push(`${fileName} [${code}]: ogiltig verdict.${key}`);
      }
    }
  }
  if (rule.ordinanceQuote && !isLocalizedText(rule.ordinanceQuote)) {
    errors.push(`${fileName} [${code}]: ogiltig ordinanceQuote`);
  }
  if (!isLocalizedText(rule.parkingOvernight)) {
    errors.push(`${fileName} [${code}]: saknar parkingOvernight.sv/en`);
  }
  if (!isLocalizedText(rule.campingPublicSpace)) {
    errors.push(`${fileName} [${code}]: saknar campingPublicSpace.sv/en`);
  }
  if (!Array.isArray(rule.zones)) {
    errors.push(`${fileName} [${code}]: zones måste vara en array`);
  } else {
    for (const z of rule.zones) {
      if (
        !z ||
        typeof z.id !== 'string' ||
        !isLocalizedText(z.name) ||
        !isLocalizedText(z.description) ||
        !VALID_STATUS.has(z.status)
      ) {
        errors.push(`${fileName} [${code}]: ogiltig zon "${z?.id ?? '?'}"`);
      }
    }
  }
  if (typeof rule.sourceUrl !== 'string' || !rule.sourceUrl.startsWith('https://')) {
    errors.push(`${fileName} [${code}]: ogiltig sourceUrl "${rule.sourceUrl}"`);
  }
  if (!isLocalizedText(rule.sourceLabel)) {
    errors.push(`${fileName} [${code}]: saknar sourceLabel.sv/en`);
  }
  if (typeof rule.lastVerified !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(rule.lastVerified)) {
    errors.push(`${fileName} [${code}]: ogiltigt datum lastVerified "${rule.lastVerified}"`);
  }
  return errors;
}

const countiesDir = resolve(rootDir, 'data/counties');
if (!existsSync(countiesDir)) {
  console.log('Inga länsfiler i data/counties ännu.');
  process.exit(0);
}

const files = readdirSync(countiesDir)
  .filter((f) => f.endsWith('.json'))
  .sort();

const merged = {};
const allErrors = [];

for (const file of files) {
  const fullPath = resolve(countiesDir, file);
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(fullPath, 'utf8'));
  } catch (err) {
    allErrors.push(`${file}: ogiltig JSON (${err.message})`);
    continue;
  }

  for (const [code, rule] of Object.entries(parsed)) {
    const errs = validateRule(code, rule, file);
    if (errs.length > 0) {
      allErrors.push(...errs);
    } else {
      merged[code] = rule;
    }
  }
}

const count = Object.keys(merged).length;
console.log(`Validerade ${files.length} fil(er): ${count} av ${baseList.length} kommuner giltiga.`);

if (allErrors.length > 0) {
  console.error(`\nHittade ${allErrors.length} fel:`);
  for (const err of allErrors.slice(0, 40)) {
    console.error(' -', err);
  }
  process.exit(1);
}

if (process.argv.includes('--bundle')) {
  const outPath = resolve(rootDir, 'data/rules-bundled.json');
  writeFileSync(outPath, JSON.stringify(merged), 'utf8');
  console.log(`Skapade offline-paket ${outPath} (${Math.round(JSON.stringify(merged).length / 1024)} KB)`);
}
