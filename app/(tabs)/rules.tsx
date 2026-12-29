import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type RuleCardConfig = {
  key:
    | 'parkingVsCamping'
    | 'twentyFourHours'
    | 'vehicleClass'
    | 'nature'
    | 'localRules'
    | 'restAreas';
  icon: SymbolViewProps['name'];
  tone: 'tint' | 'zones' | 'strict';
};

// De sex nationella grundreglerna som gäller i hela Sverige
const RULE_CARDS: RuleCardConfig[] = [
  {
    key: 'parkingVsCamping',
    icon: { ios: 'tent.fill', android: 'camping', web: 'camping' },
    tone: 'tint',
  },
  {
    key: 'twentyFourHours',
    icon: { ios: 'clock.fill', android: 'schedule', web: 'schedule' },
    tone: 'tint',
  },
  {
    key: 'vehicleClass',
    icon: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
    tone: 'tint',
  },
  {
    key: 'nature',
    icon: { ios: 'leaf.fill', android: 'forest', web: 'forest' },
    tone: 'strict',
  },
  {
    key: 'localRules',
    icon: { ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' },
    tone: 'zones',
  },
  {
    key: 'restAreas',
    icon: { ios: 'road.lanes', android: 'add_road', web: 'add_road' },
    tone: 'tint',
  },
];

/**
 * Lättläst guide över de nationella grundreglerna för husbil i Sverige.
 */
export default function BasicRulesScreen() {
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];

  const getToneColors = (tone: RuleCardConfig['tone']) => {
    if (tone === 'strict') {
      return { fg: theme.statusStrict, bg: theme.statusStrictBg };
    }
    if (tone === 'zones') {
      return { fg: theme.statusZones, bg: theme.statusZonesBg };
    }
    return { fg: theme.tint, bg: theme.tintSoft };
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={[styles.title, { color: theme.text }]}>{t('rules.title')}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {t('rules.subtitle')}
        </Text>
      </View>

      {/* Tydlig påminnelse om att fysisk skyltning på plats alltid gäller först */}
      <View
        style={[
          styles.disclaimerBanner,
          { backgroundColor: theme.statusZonesBg, borderColor: theme.statusZones },
        ]}>
        <SymbolView
          name={{
            ios: 'exclamationmark.triangle.fill',
            android: 'warning',
            web: 'warning',
          }}
          tintColor={theme.statusZones}
          size={22}
        />
        <Text style={[styles.disclaimerText, { color: theme.text }]}>
          {t('rules.disclaimer')}
        </Text>
      </View>

      {/* Regelkort med tydliga ikoner, etiketter och rakt språk */}
      {RULE_CARDS.map((rule) => {
        const toneColors = getToneColors(rule.tone);
        return (
          <View
            key={rule.key}
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: toneColors.bg }]}>
                <SymbolView name={rule.icon} tintColor={toneColors.fg} size={22} />
              </View>
              <View style={styles.cardTitleGroup}>
                <View style={[styles.badge, { backgroundColor: toneColors.bg }]}>
                  <Text style={[styles.badgeText, { color: toneColors.fg }]}>
                    {t(`rules.cards.${rule.key}.badge`)}
                  </Text>
                </View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {t(`rules.cards.${rule.key}.title`)}
                </Text>
              </View>
            </View>
            <Text style={[styles.cardBody, { color: theme.textMuted }]}>
              {t(`rules.cards.${rule.key}.body`)}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 36,
    gap: 14,
  },
  headerBlock: {
    gap: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
  },
  disclaimerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleGroup: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  cardBody: {
    fontSize: 15,
    lineHeight: 23,
  },
});
