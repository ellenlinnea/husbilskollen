// Laddar in förberedda svenska ställplatser och rastplatser för snabb offline-visning på kartan.

import rawPlaces from '@/data/places-se.json';
import type { ParkingPlace } from '@/types/place';

export const PLACES: ParkingPlace[] = rawPlaces as ParkingPlace[];

const PLACE_BY_ID = new Map<string, ParkingPlace>(PLACES.map((p) => [p.id, p]));

export const PLACE_COUNTS = {
  total: PLACES.length,
  stellplatser: PLACES.filter((p) => p.type === 'stellplats').length,
  restAreas: PLACES.filter((p) => p.type === 'rest_area').length,
};

/**
 * Hämtar en enskild ställplats eller rastplats via dess ID.
 */
export function getPlaceById(id: string): ParkingPlace | undefined {
  return PLACE_BY_ID.get(id);
}
