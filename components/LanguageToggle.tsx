import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { AppLanguage, setAppLanguage } from '@/i18n';

/**
 * Kompakt och tydlig knapp i sidhuvudet för att växla mellan svenska (SV) och engelska (EN).
 */
export function LanguageToggle() {
  const { i18n, t } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];

  const currentLang: AppLanguage = i18n.language?.startsWith('en') ? 'en' : 'sv';

  const handleSelect = (lang: AppLanguage) => {
    if (lang !== currentLang) {
      void setAppLanguage(lang);
    }
  };

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('language.switchLabel')}
      style={[
        styles.container,
        { backgroundColor: theme.background, borderColor: theme.border },
      ]}>
      {(['sv', 'en'] as const).map((lang) => {
        const isActive = currentLang === lang;
        return (
          <Pressable
            key={lang}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive }}
            onPress={() => handleSelect(lang)}
            style={[
              styles.option,
              isActive && { backgroundColor: theme.tint },
            ]}>
            <Text
              style={[
                styles.label,
                { color: isActive ? '#FFFFFF' : theme.textMuted },
              ]}>
              {t(`language.${lang}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 2,
    marginRight: 14,
  },
  option: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    minWidth: 38,
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
