import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StatusBadge } from '@/components/StatusBadge';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useMunicipalities } from '@/context/MunicipalitiesContext';
import { getRuleStatus } from '@/data/municipalities';
import type { AppLanguage } from '@/i18n';
import {
  getLocalizedText,
  type RuleVerdict,
  type VerdictLevel,
} from '@/types/municipality';

/**
 * Öppnar externa källänkar smidigt på både mobil och webb.
 */
async function openExternalUrl(url: string) {
  if (Platform.OS === 'web') {
    await Linking.openURL(url);
    return;
  }
  await WebBrowser.openBrowserAsync(url);
}

/**
 * Ikoner för snabbchecklistans tre nivåer (Ja / Beror på / Nej).
 */
const VERDICT_ICONS: Record<VerdictLevel, SymbolViewProps['name']> = {
  allowed: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  conditional: { ios: 'exclamationmark.circle.fill', android: 'info', web: 'info' },
  forbidden: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
};

/**
 * Detaljvy för en enskild svensk kommun med snabbchecklista, föreskriftstext, zoner och källa.
 */
export default function MunicipalityDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];

  const lang: AppLanguage = i18n.language?.startsWith('en') ? 'en' : 'sv';
  const { getByCode } = useMunicipalities();
  const municipality = code ? getByCode(code) : undefined;

  if (!municipality) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: t('detail.notFoundTitle') }} />
        <Text style={[styles.title, { color: theme.text }]}>{t('detail.notFoundTitle')}</Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>{t('detail.notFoundBody')}</Text>
      </View>
    );
  }

  const status = getRuleStatus(municipality);
  const rule = municipality.rule;

  // Färg för respektive snabbbedömning i checklistan
  const getVerdictColors = (level: VerdictLevel) => {
    if (level === 'allowed') {
      return { fg: theme.statusStandard, bg: theme.statusStandardBg };
    }
    if (level === 'conditional') {
      return { fg: theme.statusZones, bg: theme.statusZonesBg };
    }
    return { fg: theme.statusStrict, bg: theme.statusStrictBg };
  };

  // Sök-länk för kommuner som ännu inte har granskats manuellt
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${municipality.name} kommun lokala ordningsföreskrifter camping husbil`
  )}`;

  const verdictRows: { key: string; title: string; verdict: RuleVerdict }[] = rule
    ? [
        {
          key: 'dayParking',
          title: t('detail.verdictDayParking'),
          verdict: rule.verdicts.dayParking,
        },
        {
          key: 'overnight',
          title: t('detail.verdictOvernight'),
          verdict: rule.verdicts.overnightInVehicle,
        },
        {
          key: 'camping',
          title: t('detail.verdictCamping'),
          verdict: rule.verdicts.campingPublic,
        },
      ]
    : [];

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: municipality.name }} />

      {/* Toppkort med kommunnamn, län, status och kort sammanfattning */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}>
        <StatusBadge status={status} />
        <Text style={[styles.title, { color: theme.text }]}>{municipality.name}</Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          {t('detail.countyAndCode', {
            county: municipality.county,
            code: municipality.code,
          })}
        </Text>

        {rule && (
          <Text style={[styles.summaryText, { color: theme.text }]}>
            {getLocalizedText(rule.summary, lang)}
          </Text>
        )}
      </View>

      {/* Snabbsvar med tydlig Ja / Beror på / Nej-checklista */}
      {rule && (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {t('detail.quickCheckTitle', { name: municipality.name })}
          </Text>

          <View style={styles.verdictList}>
            {verdictRows.map((row) => {
              const colors = getVerdictColors(row.verdict.level);
              return (
                <View
                  key={row.key}
                  style={[
                    styles.verdictRow,
                    { backgroundColor: colors.bg, borderColor: theme.border },
                  ]}>
                  <SymbolView
                    name={VERDICT_ICONS[row.verdict.level]}
                    tintColor={colors.fg}
                    size={22}
                  />
                  <View style={styles.verdictTextGroup}>
                    <Text style={[styles.verdictTitle, { color: theme.text }]}>
                      {row.title}
                    </Text>
                    <Text style={[styles.verdictLabel, { color: colors.fg }]}>
                      {getLocalizedText(row.verdict.label, lang)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Skyltningspåminnelse – gäller alltid oavsett kommun */}
      <View
        style={[
          styles.disclaimerBanner,
          { backgroundColor: theme.statusZonesBg, borderColor: theme.statusZones },
        ]}>
        <SymbolView
          name={{ ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }}
          tintColor={theme.statusZones}
          size={20}
        />
        <Text style={[styles.disclaimerText, { color: theme.text }]}>
          {t('detail.disclaimer')}
        </Text>
      </View>

      {rule ? (
        <>
          {/* Vad som faktiskt står i kommunens paragraf */}
          {rule.ordinanceQuote && (
            <View
              style={[
                styles.quoteCard,
                { backgroundColor: theme.card, borderColor: theme.border, borderLeftColor: theme.tint },
              ]}>
              <Text style={[styles.quoteTitle, { color: theme.tint }]}>
                {t('detail.ordinanceTitle')}
              </Text>
              <Text style={[styles.quoteBody, { color: theme.text }]}>
                {getLocalizedText(rule.ordinanceQuote, lang)}
              </Text>
            </View>
          )}

          {/* Parkering & övernattning */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: theme.tintSoft }]}>
                <SymbolView
                  name={{ ios: 'parkingsign.circle.fill', android: 'local_parking', web: 'local_parking' }}
                  tintColor={theme.tint}
                  size={22}
                />
              </View>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('detail.parkingTitle')}
              </Text>
            </View>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              {getLocalizedText(rule.parkingOvernight, lang)}
            </Text>
          </View>

          {/* Camping på offentlig plats */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: theme.tintSoft }]}>
                <SymbolView
                  name={{ ios: 'tent.fill', android: 'camping', web: 'camping' }}
                  tintColor={theme.tint}
                  size={22}
                />
              </View>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('detail.campingTitle')}
              </Text>
            </View>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              {getLocalizedText(rule.campingPublicSpace, lang)}
            </Text>
          </View>

          {/* Särskilda zoner och undantag */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: theme.tintSoft }]}>
                <SymbolView
                  name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                  tintColor={theme.tint}
                  size={22}
                />
              </View>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('detail.zonesTitle')}
              </Text>
            </View>

            {rule.zones.length > 0 ? (
              <View style={styles.zoneList}>
                {rule.zones.map((zone) => (
                  <View
                    key={zone.id}
                    style={[
                      styles.zoneCard,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}>
                    <View style={styles.zoneHeader}>
                      <Text style={[styles.zoneTitle, { color: theme.text }]}>
                        {getLocalizedText(zone.name, lang)}
                      </Text>
                      <StatusBadge status={zone.status} compact />
                    </View>
                    <Text style={[styles.body, { color: theme.textMuted }]}>
                      {getLocalizedText(zone.description, lang)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.body, { color: theme.textMuted }]}>
                {t('detail.noZonesNote')}
              </Text>
            )}
          </View>

          {/* Källa & kontrolldatum */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('detail.sourceTitle')}
            </Text>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              {getLocalizedText(rule.sourceLabel, lang)}
            </Text>
            <Text style={[styles.verifiedDate, { color: theme.textMuted }]}>
              {t('detail.lastVerified', { date: rule.lastVerified })}
            </Text>

            <Pressable
              onPress={() => void openExternalUrl(rule.sourceUrl)}
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: theme.tint, opacity: pressed ? 0.85 : 1 },
              ]}>
              <SymbolView
                name={{ ios: 'safari.fill', android: 'open_in_new', web: 'open_in_new' }}
                tintColor="#FFFFFF"
                size={18}
              />
              <Text style={styles.primaryButtonText}>{t('detail.openSourceButton')}</Text>
            </Pressable>
          </View>
        </>
      ) : (
        /* Tydlig vy för kommuner som ännu inte har granskats manuellt */
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {t('detail.unverifiedTitle')}
          </Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            {t('detail.unverifiedBody', { name: municipality.name })}
          </Text>

          <View style={styles.buttonStack}>
            <Pressable
              onPress={() => void openExternalUrl(searchUrl)}
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: theme.tint, opacity: pressed ? 0.85 : 1 },
              ]}>
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                tintColor="#FFFFFF"
                size={18}
              />
              <Text style={styles.primaryButtonText}>
                {t('detail.searchOrdinancesButton', { name: municipality.name })}
              </Text>
            </Pressable>

            <Link href="/rules" asChild>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}>
                <SymbolView
                  name={{ ios: 'book.fill', android: 'menu_book', web: 'menu_book' }}
                  tintColor={theme.tint}
                  size={18}
                />
                <Text style={[styles.secondaryButtonText, { color: theme.text }]}>
                  {t('detail.openBasicRulesButton')}
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      )}

      {/* Rapportera ändring – hjälper till att hålla kommunens regler aktuella */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {t('detail.reportCardTitle')}
        </Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          {t('detail.reportCardBody')}
        </Text>
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/report',
              params: { code: municipality.code },
            })
          }
          style={({ pressed }) => [
            styles.secondaryButton,
            {
              backgroundColor: theme.background,
              borderColor: theme.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <SymbolView
            name={{ ios: 'flag.fill', android: 'flag', web: 'flag' }}
            tintColor={theme.tint}
            size={18}
          />
          <Text style={[styles.secondaryButtonText, { color: theme.text }]}>
            {t('detail.reportButton')}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 14,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  heroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  meta: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryText: {
    fontSize: 16,
    lineHeight: 24,
    marginTop: 4,
  },
  verdictList: {
    gap: 10,
  },
  verdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    padding: 12,
  },
  verdictTextGroup: {
    flex: 1,
    gap: 2,
  },
  verdictTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  verdictLabel: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  quoteCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 16,
    gap: 6,
  },
  quoteTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quoteBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  disclaimerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
  },
  zoneList: {
    gap: 10,
  },
  zoneCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  zoneTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  verifiedDate: {
    fontSize: 13,
    fontWeight: '500',
  },
  buttonStack: {
    gap: 10,
    marginTop: 4,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
