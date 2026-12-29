// Skript för att hämta svenska ställplatser (tourism=caravan_site) och rastplatser
// (highway=rest_area) från OpenStreetMap (Overpass API) och spara dem kompakt för offline-visning.
// Körs med: npm run fetch:places

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const QUERY = `
[out:json][timeout:60];
area["ISO3166-1"="SE"]->.se;
(
  nwr["tourism"="caravan_site"](area.se);
  nwr["highway"="rest_area"](area.se);
);
out center tags;
`.trim();

/**
 * Plockar ut relevanta husbilsfaciliteter från OpenStreetMaps taggar.
 */
function extractFacilities(tags) {
  const list = [];
  if (tags.power_supply === 'yes' || tags['electricity'] === 'yes') list.push('electricity');
  if (tags.drinking_water === 'yes' || tags.water === 'yes') list.push('water');
  if (tags.toilets === 'yes' || tags.sanitary_dump_station === 'yes') {
    if (tags.toilets === 'yes') list.push('toilets');
    if (tags.sanitary_dump_station === 'yes') list.push('dump');
  }
  if (tags.waste_disposal === 'yes' || tags.waste_basket === 'yes') list.push('waste');
  return list;
}

async function fetchFromOverpass() {
  let lastError = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.log(`Hämtar platser från ${endpoint}...`);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Husbilskollen/1.0',
        },
        body: `data=${encodeURIComponent(QUERY)}`,
        signal: AbortSignal.timeout(65000),
      });

      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status} från ${endpoint}`);
        continue;
      }

      return await res.json();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Kunde inte nå Overpass API');
}

async function main() {
  const data = await fetchFromOverpass();
  const elements = Array.isArray(data.elements) ? data.elements : [];

  const seen = new Set();
  const places = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;

    const type = tags.tourism === 'caravan_site' ? 'stellplats' : 'rest_area';
    // Undviker dubbletter om både nod och yta finns på samma ställe
    const dedupKey = `${type}:${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const name = (tags.name || '').trim();
    const fee = tags.fee === 'yes' ? 'yes' : tags.fee === 'no' ? 'no' : null;
    const facilities = extractFacilities(tags);
    const website = (tags.website || tags['contact:website'] || '').trim() || undefined;
    const capacityRaw = tags.capacity ? Number.parseInt(tags.capacity, 10) : NaN;
    const capacity = Number.isFinite(capacityRaw) && capacityRaw > 0 ? capacityRaw : undefined;

    const item = {
      id: `${el.type[0]}${el.id}`,
      type,
      name: name || (type === 'stellplats' ? 'Ställplats' : 'Rastplats'),
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
    };

    if (fee) item.fee = fee;
    if (facilities.length > 0) item.facilities = facilities;
    if (website) item.website = website;
    if (capacity) item.capacity = capacity;

    places.push(item);
  }

  const stellplatserCount = places.filter((p) => p.type === 'stellplats').length;
  const restAreasCount = places.filter((p) => p.type === 'rest_area').length;

  const currentDir = dirname(fileURLToPath(import.meta.url));
  const outputPath = resolve(currentDir, '../data/places-se.json');
  mkdirSync(dirname(outputPath), { recursive: true });

  const json = JSON.stringify(places);
  writeFileSync(outputPath, json, 'utf8');

  console.log(
    `Sparade ${places.length} platser (${stellplatserCount} ställplatser, ${restAreasCount} rastplatser, ${Math.round(json.length / 1024)} KB) till ${outputPath}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
