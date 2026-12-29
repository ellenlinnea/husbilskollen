// Datamodell för svenska ställplatser och rastplatser (hämtade från OpenStreetMap).

export type PlaceType = 'stellplats' | 'rest_area';

export type PlaceFacility = 'electricity' | 'water' | 'toilets' | 'dump' | 'waste';

export interface ParkingPlace {
  id: string;
  type: PlaceType;
  name: string;
  lat: number;
  lng: number;
  fee?: 'yes' | 'no';
  facilities?: PlaceFacility[];
  website?: string;
  capacity?: number;
}
