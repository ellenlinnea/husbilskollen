// Geografiska hjälpfunktioner som fungerar 100 % offline utan externa API-anrop.
// Avgör vilken av Sveriges 290 kommuner en GPS-koordinat ligger i.

import municipalitiesGeo from '@/data/municipalities-geo.json';
import type { Municipality } from '@/types/municipality';

type Position = [number, number]; // [longitud, latitud] enligt GeoJSON-standard
type LinearRing = Position[];
type PolygonCoords = LinearRing[];
type MultiPolygonCoords = PolygonCoords[];

export interface GeoFeature {
  type: 'Feature';
  properties: {
    code: string;
  };
  geometry:
    | { type: 'Polygon'; coordinates: PolygonCoords }
    | { type: 'MultiPolygon'; coordinates: MultiPolygonCoords };
}

export interface MunicipalitiesGeoCollection {
  type: 'FeatureCollection';
  features: GeoFeature[];
}

export const MUNICIPALITIES_GEO = municipalitiesGeo as unknown as MunicipalitiesGeoCollection;

interface BoundingBox {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

// Förberäknade omslutande rektanglar för snabb uppslagning bland alla 290 kommuner
const FEATURE_BBOXES: { feature: GeoFeature; bbox: BoundingBox }[] =
  MUNICIPALITIES_GEO.features.map((feature) => {
    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    const visitRing = (ring: LinearRing) => {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    };

    if (feature.geometry.type === 'Polygon') {
      for (const ring of feature.geometry.coordinates) visitRing(ring);
    } else {
      for (const polygon of feature.geometry.coordinates) {
        for (const ring of polygon) visitRing(ring);
      }
    }

    return { feature, bbox: { minLng, maxLng, minLat, maxLat } };
  });

/**
 * Kontrollerar med ray-casting om punkten (lng, lat) ligger innanför en polygonring.
 */
function pointInRing(lng: number, lat: number, ring: LinearRing): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersects =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Kontrollerar om punkten ligger i en polygon (tar hänsyn till eventuella hål/öar).
 */
function pointInPolygon(lng: number, lat: number, polygon: PolygonCoords): boolean {
  if (polygon.length === 0 || !pointInRing(lng, lat, polygon[0])) {
    return false;
  }
  // Om punkten ligger i ett hål inuti polygonen räknas den inte som innanför
  for (let i = 1; i < polygon.length; i++) {
    if (pointInRing(lng, lat, polygon[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Beräknar ungefärligt fågelvägsavstånd i kilometer mellan två koordinater (Haversine).
 */
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Returnerar SCB-kommunkoden för en GPS-koordinat i Sverige (100 % offline).
 * Om punkten ligger precis vid en kustlinje/skärgård används närmaste kommun
 * inom 20 km som reserv. Utanför Sverige returneras null.
 */
export function findMunicipalityCodeAtPoint(
  lat: number,
  lng: number,
  municipalities: Municipality[]
): string | null {
  // 1. Exakt träff mot kommungränserna
  for (const { feature, bbox } of FEATURE_BBOXES) {
    if (
      lng < bbox.minLng ||
      lng > bbox.maxLng ||
      lat < bbox.minLat ||
      lat > bbox.maxLat
    ) {
      continue;
    }

    if (feature.geometry.type === 'Polygon') {
      if (pointInPolygon(lng, lat, feature.geometry.coordinates)) {
        return feature.properties.code;
      }
    } else {
      for (const polygon of feature.geometry.coordinates) {
        if (pointInPolygon(lng, lat, polygon)) {
          return feature.properties.code;
        }
      }
    }
  }

  // 2. Grovkontroll om positionen är i närheten av Sverige (t.ex. skärgård/kust)
  if (lat < 55.0 || lat > 69.5 || lng < 10.5 || lng > 24.5) {
    return null;
  }

  let closestCode: string | null = null;
  let closestDist = Infinity;
  for (const item of municipalities) {
    const dist = distanceKm(lat, lng, item.lat, item.lng);
    if (dist < closestDist) {
      closestDist = dist;
      closestCode = item.code;
    }
  }

  return closestDist <= 25 ? closestCode : null;
}
