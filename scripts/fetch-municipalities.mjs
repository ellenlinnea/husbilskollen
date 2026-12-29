// Skript för att hämta Sveriges 290 kommuner med SCB-koder, län, mittpunkter
// och kartgränser (GeoJSON) från öppna data (okfse/sweden-geojson).

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_URL =
  'https://raw.githubusercontent.com/okfse/sweden-geojson/master/swedish_municipalities.geojson';

// Sveriges 21 län enligt SCB:s officiella länskoder
const COUNTY_NAMES = {
  '01': 'Stockholms län',
  '03': 'Uppsala län',
  '04': 'Södermanlands län',
  '05': 'Östergötlands län',
  '06': 'Jönköpings län',
  '07': 'Kronobergs län',
  '08': 'Kalmar län',
  '09': 'Gotlands län',
  '10': 'Blekinge län',
  '12': 'Skåne län',
  '13': 'Hallands län',
  '14': 'Västra Götalands län',
  '17': 'Värmlands län',
  '18': 'Örebro län',
  '19': 'Västmanlands län',
  '20': 'Dalarnas län',
  '21': 'Gävleborgs län',
  '22': 'Västernorrlands län',
  '23': 'Jämtlands län',
  '24': 'Västerbottens län',
  '25': 'Norrbottens län',
};

/**
 * Avrundar koordinater till 4 decimaler (~11 m noggrannhet) för mindre filstorlek.
 */
function roundCoords(value) {
  if (typeof value === 'number') {
    return Number(value.toFixed(4));
  }
  return value.map(roundCoords);
}

async function main() {
  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`Kunde inte hämta kommundata: HTTP ${response.status}`);
  }

  const geojson = await response.json();

  // 1. Metadata för alla 290 kommuner
  const municipalities = geojson.features
    .map((feature) => {
      const props = feature.properties;
      const code = String(props.id).padStart(4, '0');
      const countyCode = String(props.lan_code).padStart(2, '0');
      const county = COUNTY_NAMES[countyCode];
      if (!county) {
        throw new Error(`Okänd länskod: ${countyCode} för ${props.kom_namn}`);
      }

      const [lat, lng] = props.geo_point_2d;
      return {
        code,
        name: String(props.kom_namn).trim(),
        countyCode,
        county,
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'sv-SE'));

  if (municipalities.length !== 290) {
    throw new Error(`Förväntade 290 kommuner men fick ${municipalities.length}`);
  }

  // 2. Kompakt GeoJSON för kartvisning och offline GPS-sökning (punkt-i-polygon)
  const compactGeo = {
    type: 'FeatureCollection',
    features: geojson.features.map((feature) => ({
      type: 'Feature',
      properties: {
        code: String(feature.properties.id).padStart(4, '0'),
      },
      geometry: {
        type: feature.geometry.type,
        coordinates: roundCoords(feature.geometry.coordinates),
      },
    })),
  };

  const currentDir = dirname(fileURLToPath(import.meta.url));
  const basePath = resolve(currentDir, '../data/municipalities-base.json');
  const geoPath = resolve(currentDir, '../data/municipalities-geo.json');

  mkdirSync(dirname(basePath), { recursive: true });
  writeFileSync(basePath, JSON.stringify(municipalities, null, 2) + '\n', 'utf8');

  const geoJsonString = JSON.stringify(compactGeo);
  writeFileSync(geoPath, geoJsonString, 'utf8');

  console.log(
    `Sparade ${municipalities.length} kommuner (${Math.round(geoJsonString.length / 1024)} KB kartdata)`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
