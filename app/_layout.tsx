import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { LanguageToggle } from '@/components/LanguageToggle';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { MunicipalitiesProvider } from '@/context/MunicipalitiesContext';
import '@/i18n';
import { loadSavedLanguage } from '@/i18n';

export {
  // Fångar oväntade fel i navigeringsträdet
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Säkerställer att flikarna alltid är startvyn
  anchor: '(tabs)',
};

// Dölj startskärmen först när appen har hunnit monteras
SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignorera på plattformar där startskärmen inte används (t.ex. webb)
});

export default function RootLayout() {
  useEffect(() => {
    // Läs in användarens sparade språkval i bakgrunden och dölj startskärmen
    loadSavedLanguage().finally(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme];

  // Anpassat ljust och mörkt tema för navigeringen
  const navigationTheme = {
    ...(colorScheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(colorScheme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      primary: palette.tint,
      background: palette.background,
      card: palette.card,
      text: palette.text,
      border: palette.border,
    },
  };

  return (
    <MunicipalitiesProvider>
      <ThemeProvider value={navigationTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="municipality/[code]"
            options={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: palette.card },
              headerTintColor: palette.text,
              headerTitleStyle: { fontWeight: '700', fontSize: 18 },
              headerRight: () => <LanguageToggle />,
            }}
          />
          <Stack.Screen
            name="report"
            options={{
              presentation: 'modal',
              headerShadowVisible: false,
              headerStyle: { backgroundColor: palette.card },
              headerTintColor: palette.text,
              headerTitleStyle: { fontWeight: '700', fontSize: 18 },
            }}
          />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        </Stack>
      </ThemeProvider>
    </MunicipalitiesProvider>
  );
}
