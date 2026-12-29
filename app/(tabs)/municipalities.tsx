import { Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';

import { StatusBadge } from '@/components/StatusBadge';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useMunicipalities } from '@/context/MunicipalitiesContext';
import { getRuleStatus } from '@/data/municipalities';
import type { AppLanguage } from '@/i18n';
import { getLocalizedText, type Municipality } from '@/types/municipality';

type FilterKey = 'all' | 'verified' | 'strict_ban' | 'restricted_zones' | 'standard';

/**
 * Sök- och filterbar lista över Sveriges alla 290 kommuner.
 */
export default function MunicipalitiesScreen() {
  const { t, i18n } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const lang: AppLanguage = i18n.language?.startsWith('en') ? 'en' : 'sv';
  const { municipalities, counts } = useMunicipalities();

  // Filtrerar kommunerna utifrån både sökruta (kommunnamn/län) och vald statusflik
  const filteredMunicipalities = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('sv-SE');

    return municipalities.filter((item) => {
      const status = getRuleStatus(item);

      if (activeFilter === 'verified' && status === 'unverified') return false;
      if (activeFilter === 'strict_ban' && status !== 'strict_ban') return false;
      if (activeFilter === 'restricted_zones' && status !== 'restricted_zones') return false;
      if (activeFilter === 'standard' && status !== 'standard') return false;

      if (!query) return true;
      return (
        item.name.toLocaleLowerCase('sv-SE').includes(query) ||
        item.county.toLocaleLowerCase('sv-SE').includes(query) ||
        item.code.includes(query)
      );
    });
  }, [municipalities, searchQuery, activeFilter]);

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: 'all', label: t('municipalities.filters.all', { count: counts.total }) },
    { key: 'verified', label: t('municipalities.filters.verified', { count: counts.verified }) },
    { key: 'strict_ban', label: t('municipalities.filters.strict_ban', { count: counts.strictBan }) },
    {
      key: 'restricted_zones',
      label: t('municipalities.filters.restricted_zones', { count: counts.restrictedZones }),
    },
    { key: 'standard', label: t('municipalities.filters.standard', { count: counts.standard }) },
  ];

  const renderItem = ({ item }: { item: Municipality }) => {
    const status = getRuleStatus(item);
    const zoneCount = item.rule?.zones.length ?? 0;

    return (
      <Link
        href={{ pathname: '/municipality/[code]', params: { code: item.code } }}
        asChild>
        <Pressable
          style={({ pressed }) => [
            styles.rowCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <View style={styles.rowMain}>
            <View style={styles.rowTop}>
              <View style={styles.rowTitleBlock}>
                <Text style={[styles.municipalityName, { color: theme.text }]}>
                  {item.name}
                </Text>
                <Text style={[styles.countyName, { color: theme.textMuted }]}>
                  {item.county}
                </Text>
              </View>
              <StatusBadge status={status} compact />
            </View>

            <Text
              numberOfLines={2}
              style={[styles.previewText, { color: theme.textMuted }]}>
              {item.rule
                ? getLocalizedText(item.rule.summary, lang)
                : t('municipalities.unverifiedPreview')}
            </Text>

            {zoneCount > 0 && (
              <View style={styles.zoneMetaRow}>
                <SymbolView
                  name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                  tintColor={theme.tint}
                  size={14}
                />
                <Text style={[styles.zoneMetaText, { color: theme.tint }]}>
                  {t('municipalities.zonesCount', { count: zoneCount })}
                </Text>
              </View>
            )}
          </View>

          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            tintColor={theme.textMuted}
            size={20}
          />
        </Pressable>
      </Link>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={filteredMunicipalities}
        keyExtractor={(item) => item.code}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={18}
        maxToRenderPerBatch={24}
        windowSize={10}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={styles.headerBlock}>
              <Text style={[styles.title, { color: theme.text }]}>
                {t('municipalities.title')}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>
                {t('municipalities.subtitle')}
              </Text>
            </View>

            {/* Sökruta */}
            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}>
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                tintColor={theme.textMuted}
                size={20}
              />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('municipalities.searchPlaceholder')}
                placeholderTextColor={theme.textMuted}
                style={[styles.searchInput, { color: theme.text }]}
                returnKeyType="search"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  hitSlop={10}
                  accessibilityRole="button">
                  <SymbolView
                    name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
                    tintColor={theme.textMuted}
                    size={20}
                  />
                </Pressable>
              )}
            </View>

            {/* Filterknappar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}>
              {filterChips.map((chip) => {
                const isSelected = activeFilter === chip.key;
                return (
                  <Pressable
                    key={chip.key}
                    onPress={() => setActiveFilter(chip.key)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected ? theme.tint : theme.card,
                        borderColor: isSelected ? theme.tint : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: isSelected ? '#FFFFFF' : theme.text },
                      ]}>
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Räknare */}
            <Text style={[styles.statsText, { color: theme.textMuted }]}>
              {t('municipalities.stats', {
                shown: filteredMunicipalities.length,
                total: counts.total,
                verified: counts.verified,
              })}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search_off', web: 'search_off' }}
              tintColor={theme.textMuted}
              size={32}
            />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {t('municipalities.noResultsTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textMuted }]}>
              {t('municipalities.noResultsBody')}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    padding: 20,
    paddingBottom: 36,
    gap: 12,
  },
  headerContainer: {
    gap: 14,
    marginBottom: 4,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statsText: {
    fontSize: 13,
    fontWeight: '500',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  rowMain: {
    flex: 1,
    gap: 8,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowTitleBlock: {
    flex: 1,
    gap: 2,
  },
  municipalityName: {
    fontSize: 18,
    fontWeight: '700',
  },
  countyName: {
    fontSize: 13,
  },
  previewText: {
    fontSize: 14,
    lineHeight: 20,
  },
  zoneMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  zoneMetaText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyBody: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
});
