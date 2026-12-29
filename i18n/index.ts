import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '@/locales/en.json';
import sv from '@/locales/sv.json';

// Nyckel för att spara användarens valda språk lokalt på enheten
const LANGUAGE_STORAGE_KEY = 'husbilskollen_language';

export type AppLanguage = 'sv' | 'en';

/**
 * Hämtar telefonens standardspråk och faller tillbaka på svenska om språket
 * inte är engelska (eftersom appen riktar sig till resor i Sverige).
 */
function getDeviceDefaultLanguage(): AppLanguage {
  const locales = Localization.getLocales();
  const primaryCode = locales[0]?.languageCode?.toLowerCase();
  return primaryCode === 'en' ? 'en' : 'sv';
}

// Initierar i18next direkt med svenska och engelska språkfiler
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      sv: { translation: sv },
      en: { translation: en },
    },
    lng: getDeviceDefaultLanguage(),
    fallbackLng: 'sv',
    interpolation: {
      escapeValue: false,
    },
  });
}

/**
 * Läser in tidigare sparat språkval från enhetens lagring vid appstart.
 */
export async function loadSavedLanguage(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'sv' || saved === 'en') {
      await i18n.changeLanguage(saved);
    }
  } catch {
    // Om lagringen inte är tillgänglig används enhetens standardspråk
  }
}

/**
 * Byter aktivt språk i appen och sparar valet lokalt till nästa gång.
 */
export async function setAppLanguage(lang: AppLanguage): Promise<void> {
  await i18n.changeLanguage(lang);
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignorera lagringsfel, språkbytet gäller ändå under sessionen
  }
}

export default i18n;
