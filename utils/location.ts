// Plattformsoberoende GPS-hämtning för Android, iOS (via expo-location) och webb.

import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type LocationResult =
  | { ok: true; lat: number; lng: number }
  | { ok: false; reason: 'permission_denied' | 'unavailable' };

/**
 * Hämtar användarens aktuella GPS-position efter godkänd behörighet.
 */
export async function getCurrentCoordinates(): Promise<LocationResult> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return { ok: false, reason: 'unavailable' };
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            ok: true,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            resolve({ ok: false, reason: 'permission_denied' });
          } else {
            resolve({ ok: false, reason: 'unavailable' });
          }
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
      );
    });
  }

  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return { ok: false, reason: 'permission_denied' };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      ok: true,
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
