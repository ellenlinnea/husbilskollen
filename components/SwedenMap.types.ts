// Gemensamma typer för Sverigekartan (delas mellan webb och mobil).

import type { AppLanguage } from '@/i18n';
import type { Municipality } from '@/types/municipality';
import type { ParkingPlace } from '@/types/place';

export interface MapLocationPin {
  lat: number;
  lng: number;
}

export interface SwedenMapProps {
  municipalities: Municipality[];
  places: ParkingPlace[];
  showStellplatser: boolean;
  showRestAreas: boolean;
  selectedCode: string | null;
  userLocation: MapLocationPin | null;
  lang: AppLanguage;
  colorScheme: 'light' | 'dark';
  /** Ökar varje gång användaren trycker "Hela Sverige" för att zooma ut */
  resetSignal: number;
  onSelectMunicipality: (code: string | null, zoneId?: string) => void;
  onSelectPlace: (placeId: string | null) => void;
}
