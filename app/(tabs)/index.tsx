import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';

import { StatusBadge } from '@/components/StatusBadge';
import { SwedenMap, type MapLocationPin } from '@/components/SwedenMap';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useMunicipalities } from '@/context/MunicipalitiesContext';
import { getPlaceById, PLACE_COUNTS, PLACES } from '@/data/places';
import type { AppLanguage } from '@/i18n';
import {
  getLocalizedText,
  type RuleStatus,
  type VerdictLevel,
} from '@/types/municipality';
import { findMunicipalityCodeAtPoint } from '@/utils/geo';
import { getCurrentCoordinates } from '@/utils/location';

/**
 * Öppnar vägbeskrivning i mobilens kartapp (Apple Maps / Google Maps) eller webbläsaren.
 */
async function openDirections(lat: number, lng: number, label: string) {
  const encodedLabel = encodeURIComponent(label);
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?ll=${lat},${lng}&q=${encodedLabel}`
      : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  await Linking.openURL(url);
}

/**
 * Öppnar en plats webbplats i inbyggd webbläsare eller ny flik.
 */
async function openExternalUrl(url: string) {
  if (Platform.OS === 'web') {
    await Linking.openURL(url);
    return;
  }
  await WebBrowser.openBrowserAsync(url);
}

/**
 * Interaktiv Sverigekarta med 290 kommungränser, kända zoner, GPS samt av/på-lager för ställ- och rastplatser.
 */
export default function MapScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];
  const { municipalities, counts, getByCode, isOfflineReady, syncSource } =
    useMunicipalities();

  const lang: AppLanguage = i18n.language?.startsWith('en') ? 'en' : 'sv';

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [showStellplatser, setShowStellplatser] = useState(false);
  const [showRestAreas, setShowRestAreas] = useState(false);
  const [userLocation, setUserLocation] = useState<MapLocationPin | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [showLegend, setShowLegend] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const selectedMunicipality = useMemo(
    () => (selectedCode ? getByCode(selectedCode) ?? null : null),
    [selectedCode, getByCode]
  );

  const selectedZone = useMemo(() => {
    if (!selectedMunicipality?.rule || !selectedZoneId) return null;
    return (
      selectedMunicipality.rule.zones.find((z) => z.id === selectedZoneId) ?? null
    );
  }, [selectedMunicipality, selectedZoneId]);

  const selectedPlace = useMemo(
    () => (selectedPlaceId ? getPlaceById(selectedPlaceId) ?? null : null),
    [selectedPlaceId]
  );

  // Avgör offline vilken kommun den valda ställplatsen eller rastplatsen ligger i
  const placeMunicipality = useMemo(() => {
    if (!selectedPlace) return null;
    const code = findMunicipalityCodeAtPoint(
      selectedPlace.lat,
      selectedPlace.lng,
      municipalities
    );
    return code ? getByCode(code) ?? null : null;
  }, [selectedPlace, municipalities, getByCode]);

  const handleSelectMunicipality = useCallback(
    (code: string | null, zoneId?: string) => {
      setSelectedPlaceId(null);
      setSelectedCode(code);
      setSelectedZoneId(zoneId ?? null);
      if (code) {
        setShowLegend(false);
      }
    },
    []
  );

  const handleSelectPlace = useCallback((placeId: string | null) => {
    setSelectedPlaceId(placeId);
    if (placeId) {
      setSelectedCode(null);
      setSelectedZoneId(null);
      setShowLegend(false);
    }
  }, []);

  const handleLocateMe = useCallback(async () => {
    setLocating(true);
    setGpsNotice(null);
    setShowLegend(false);
    setSelectedPlaceId(null);

    const loc = await getCurrentCoordinates();
    if (!loc.ok) {
      setLocating(false);
      setGpsNotice(
        loc.reason === 'permission_denied'
          ? t('map.gpsPermissionDenied')
          : t('map.gpsUnavailable')
      );
      return;
    }

    // Avgör vilken av Sveriges 290 kommuner positionen ligger i – helt offline
    const matchedCode = findMunicipalityCodeAtPoint(
      loc.lat,
      loc.lng,
      municipalities
    );

    setUserLocation({ lat: loc.lat, lng: loc.lng });
    setLocating(false);

    if (!matchedCode) {
      setSelectedCode(null);
      setSelectedZoneId(null);
      setGpsNotice(t('map.gpsOutsideSweden'));
      return;
    }

    const found = getByCode(matchedCode);
    setSelectedCode(matchedCode);
    setSelectedZoneId(null);
    if (found) {
      setGpsNotice(t('map.gpsFound', { name: found.name, county: found.county }));
    }
  }, [municipalities, getByCode, t]);

  const handleResetView = useCallback(() => {
    setSelectedCode(null);
    setSelectedZoneId(null);
    setSelectedPlaceId(null);
    setGpsNotice(null);
    setResetSignal((n) => n + 1);
  }, []);

  const getVerdictColor = (level: VerdictLevel) => {
    if (level === 'allowed') return theme.statusStandard;
    if (level === 'conditional') return theme.statusZones;
    return theme.statusStrict;
  };

  const legendItems = [
    { key: 'standard', color: theme.statusStandard, bg: theme.statusStandardBg },
    { key: 'zones', color: theme.statusZones, bg: theme.statusZonesBg },
    { key: 'strict', color: theme.statusStrict, bg: theme.statusStrictBg },
    { key: 'unverified', color: theme.statusUnverified, bg: theme.statusUnverifiedBg },
    { key: 'stellplats', color: '#0284C7', bg: '#E0F2FE' },
    { key: 'rest_area', color: '#6366F1', bg: '#EEF2FF' },
  ] as const;

  const selectedStatus: RuleStatus =
    selectedMunicipality?.rule?.status ?? 'unverified';

  const placeBadgeColor =
    selectedPlace?.type === 'stellplats' ? '#0284C7' : '#6366F1';
  const placeBadgeBg =
    selectedPlace?.type === 'stellplats' ? '#E0F2FE' : '#EEF2FF';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {/* Fullskärmskarta över Sverige */}
      <SwedenMap
        municipalities={municipalities}
        places={PLACES}
        showStellplatser={showStellplatser}
        showRestAreas={showRestAreas}
        selectedCode={selectedCode}
        userLocation={userLocation}
        lang={lang}
        colorScheme={colorScheme}
        resetSignal={resetSignal}
        onSelectMunicipality={handleSelectMunicipality}
        onSelectPlace={handleSelectPlace}
      />

      {/* Övre flytande rad med status, av/på-lager och verktygsknappar */}
      <View pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.topBarRow}>
          <View
            style={[
              styles.infoPill,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <Text style={[styles.infoPillText, { color: theme.text }]}>
              {t('map.dataReadyPill', {
                total: counts.total,
                verified: counts.verified,
              })}
            </Text>
            {isOfflineReady && (
              <View style={[styles.offlineDotPill, { backgroundColor: theme.statusStandardBg }]}>
                <View style={[styles.offlineDot, { backgroundColor: theme.statusStandard }]} />
                <Text style={[styles.offlineText, { color: theme.statusStandard }]}>
                  {syncSource === 'cloud' ? t('map.cloudSynced') : t('map.offlineReady')}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Horisontell rad med av/på-knappar för ställplatser, rastplatser, färger och hela Sverige */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.layerBar}>
          <Pressable
            onPress={() => setShowStellplatser((prev) => !prev)}
            style={({ pressed }) => [
              styles.smallButton,
              {
                backgroundColor: showStellplatser ? '#0284C7' : theme.card,
                borderColor: showStellplatser ? '#0284C7' : theme.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <View
              style={[
                styles.layerDot,
                { backgroundColor: showStellplatser ? '#FFFFFF' : '#0284C7' },
              ]}
            />
            <Text
              style={[
                styles.smallButtonText,
                { color: showStellplatser ? '#FFFFFF' : theme.text },
              ]}>
              {t('map.layerStellplatser', { count: PLACE_COUNTS.stellplatser })}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowRestAreas((prev) => !prev)}
            style={({ pressed }) => [
              styles.smallButton,
              {
                backgroundColor: showRestAreas ? '#6366F1' : theme.card,
                borderColor: showRestAreas ? '#6366F1' : theme.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <View
              style={[
                styles.layerDot,
                { backgroundColor: showRestAreas ? '#FFFFFF' : '#6366F1' },
              ]}
            />
            <Text
              style={[
                styles.smallButtonText,
                { color: showRestAreas ? '#FFFFFF' : theme.text },
              ]}>
              {t('map.layerRestAreas', { count: PLACE_COUNTS.restAreas })}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowLegend((prev) => !prev)}
            style={({ pressed }) => [
              styles.smallButton,
              {
                backgroundColor: showLegend ? theme.tint : theme.card,
                borderColor: showLegend ? theme.tint : theme.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <SymbolView
              name={{ ios: 'info.circle.fill', android: 'palette', web: 'palette' }}
              tintColor={showLegend ? '#FFFFFF' : theme.tint}
              size={16}
            />
            <Text
              style={[
                styles.smallButtonText,
                { color: showLegend ? '#FFFFFF' : theme.text },
              ]}>
              {t('map.legendButton')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleResetView}
            style={({ pressed }) => [
              styles.smallButton,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <SymbolView
              name={{ ios: 'arrow.counterclockwise', android: 'zoom_out_map', web: 'zoom_out_map' }}
              tintColor={theme.tint}
              size={16}
            />
            <Text style={[styles.smallButtonText, { color: theme.text }]}>
              {t('map.resetView')}
            </Text>
          </Pressable>
        </ScrollView>

        {/* Utfällbar färgkodningsförklaring */}
        {showLegend && (
          <View
            style={[
              styles.legendCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <Text style={[styles.legendTitle, { color: theme.text }]}>
              {t('map.legendTitle')}
            </Text>
            <View style={styles.legendList}>
              {legendItems.map((item) => (
                <View key={item.key} style={styles.legendRow}>
                  <View style={[styles.legendDotWrapper, { backgroundColor: item.bg }]}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  </View>
                  <Text style={[styles.legendText, { color: theme.text }]}>
                    {t(`map.legend.${item.key}`)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* GPS-meddelande */}
        {gpsNotice && (
          <View
            style={[
              styles.noticeCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <Text style={[styles.noticeText, { color: theme.text }]}>{gpsNotice}</Text>
            <Pressable onPress={() => setGpsNotice(null)} hitSlop={10}>
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                tintColor={theme.textMuted}
                size={16}
              />
            </Pressable>
          </View>
        )}
      </View>

      {/* Nedre flytande yta: GPS-knapp och förhandskort för vald plats eller kommun */}
      <View pointerEvents="box-none" style={styles.bottomOverlay}>
        <View style={styles.gpsRow}>
          <Pressable
            onPress={() => void handleLocateMe()}
            disabled={locating}
            style={({ pressed }) => [
              styles.locateButton,
              {
                backgroundColor: theme.tint,
                opacity: pressed || locating ? 0.85 : 1,
              },
            ]}>
            {locating ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <SymbolView
                name={{ ios: 'location.fill', android: 'my_location', web: 'my_location' }}
                tintColor="#FFFFFF"
                size={18}
              />
            )}
            <Text style={styles.locateButtonText}>
              {locating ? t('map.locating') : t('map.locateButton')}
            </Text>
          </Pressable>
        </View>

        {selectedPlace ? (
          /* Informationskort för vald ställplats eller rastplats */
          <View
            style={[
              styles.previewCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <View style={styles.previewHeader}>
              <View style={styles.previewTitleBlock}>
                <View style={styles.previewNameRow}>
                  <View style={[styles.placeTypeBadge, { backgroundColor: placeBadgeBg }]}>
                    <View style={[styles.layerDot, { backgroundColor: placeBadgeColor }]} />
                    <Text style={[styles.placeTypeText, { color: placeBadgeColor }]}>
                      {t(`map.place.${selectedPlace.type}`)}
                    </Text>
                  </View>
                  {placeMunicipality && (
                    <StatusBadge
                      status={placeMunicipality.rule?.status ?? 'unverified'}
                      compact
                    />
                  )}
                </View>
                <Text style={[styles.previewName, { color: theme.text }]}>
                  {selectedPlace.name}
                </Text>
                {placeMunicipality && (
                  <Text style={[styles.previewCounty, { color: theme.textMuted }]}>
                    {t('map.place.inMunicipality', { name: placeMunicipality.name })} •{' '}
                    {placeMunicipality.county}
                  </Text>
                )}
              </View>

              <Pressable
                onPress={() => setSelectedPlaceId(null)}
                hitSlop={10}
                accessibilityLabel="Stäng"
                style={[styles.closeButton, { backgroundColor: theme.background }]}>
                <SymbolView
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  tintColor={theme.textMuted}
                  size={16}
                />
              </Pressable>
            </View>

            {/* Faciliteter, avgift och antal platser om det finns registrerat */}
            {(selectedPlace.facilities?.length || selectedPlace.fee || selectedPlace.capacity) ? (
              <View style={styles.miniVerdictsRow}>
                {selectedPlace.fee && (
                  <View
                    style={[
                      styles.miniVerdictPill,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}>
                    <Text style={[styles.miniVerdictText, { color: theme.text }]}>
                      {selectedPlace.fee === 'yes'
                        ? t('map.place.feeYes')
                        : t('map.place.feeNo')}
                    </Text>
                  </View>
                )}
                {selectedPlace.capacity && (
                  <View
                    style={[
                      styles.miniVerdictPill,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}>
                    <Text style={[styles.miniVerdictText, { color: theme.text }]}>
                      {t('map.place.capacity', { count: selectedPlace.capacity })}
                    </Text>
                  </View>
                )}
                {selectedPlace.facilities?.map((fac) => (
                  <View
                    key={fac}
                    style={[
                      styles.miniVerdictPill,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}>
                    <Text style={[styles.miniVerdictText, { color: theme.text }]}>
                      {t(`map.place.facilities.${fac}`)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.previewSummary, { color: theme.textMuted }]}>
                {t('map.place.noExtraInfo')}
              </Text>
            )}

            {/* Knappar för vägbeskrivning, kommunens regler och eventuell webbplats */}
            <View style={styles.placeActionsRow}>
              <Pressable
                onPress={() =>
                  void openDirections(
                    selectedPlace.lat,
                    selectedPlace.lng,
                    selectedPlace.name
                  )
                }
                style={({ pressed }) => [
                  styles.placeActionPrimary,
                  { backgroundColor: theme.tint, opacity: pressed ? 0.85 : 1 },
                ]}>
                <SymbolView
                  name={{ ios: 'arrow.triangle.turn.up.right.diamond.fill', android: 'directions', web: 'directions' }}
                  tintColor="#FFFFFF"
                  size={17}
                />
                <Text style={styles.openDetailsText}>
                  {t('map.place.directionsButton')}
                </Text>
              </Pressable>

              {placeMunicipality && (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/municipality/[code]',
                      params: { code: placeMunicipality.code },
                    })
                  }
                  style={({ pressed }) => [
                    styles.placeActionSecondary,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}>
                  <Text
                    numberOfLines={1}
                    style={[styles.placeActionSecondaryText, { color: theme.text }]}>
                    {t('map.place.municipalityRulesButton', {
                      name: placeMunicipality.name,
                    })}
                  </Text>
                </Pressable>
              )}

              {selectedPlace.website && (
                <Pressable
                  onPress={() => void openExternalUrl(selectedPlace.website!)}
                  style={({ pressed }) => [
                    styles.placeActionIconBtn,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                  accessibilityLabel={t('map.place.websiteButton')}>
                  <SymbolView
                    name={{ ios: 'safari.fill', android: 'open_in_new', web: 'open_in_new' }}
                    tintColor={theme.tint}
                    size={18}
                  />
                </Pressable>
              )}
            </View>
          </View>
        ) : selectedMunicipality ? (
          /* Hela förhandskortet är klickbart för att direkt öppna kommunens fullständiga regler */
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/municipality/[code]',
                params: { code: selectedMunicipality.code },
              })
            }
            style={({ pressed }) => [
              styles.previewCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                opacity: pressed ? 0.94 : 1,
              },
            ]}>
            <View style={styles.previewHeader}>
              <View style={styles.previewTitleBlock}>
                <View style={styles.previewNameRow}>
                  <Text style={[styles.previewName, { color: theme.text }]}>
                    {selectedMunicipality.name}
                  </Text>
                  <StatusBadge status={selectedStatus} compact />
                </View>
                <Text style={[styles.previewCounty, { color: theme.textMuted }]}>
                  {selectedMunicipality.county}
                </Text>
              </View>

              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setSelectedCode(null);
                  setSelectedZoneId(null);
                }}
                hitSlop={10}
                accessibilityLabel="Stäng"
                style={[styles.closeButton, { backgroundColor: theme.background }]}>
                <SymbolView
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  tintColor={theme.textMuted}
                  size={16}
                />
              </Pressable>
            </View>

            {/* Om användaren klickade på en särskild zonmarkör */}
            {selectedZone && (
              <View
                style={[
                  styles.selectedZoneBox,
                  { backgroundColor: theme.tintSoft, borderColor: theme.border },
                ]}>
                <Text style={[styles.selectedZoneTitle, { color: theme.tint }]}>
                  {t('map.zoneSelectedPrefix')} {getLocalizedText(selectedZone.name, lang)}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.selectedZoneDesc, { color: theme.text }]}>
                  {getLocalizedText(selectedZone.description, lang)}
                </Text>
              </View>
            )}

            {/* Snabbsummering + kompakta Ja/Nej-prickar för granskade kommuner */}
            {selectedMunicipality.rule ? (
              <>
                <Text
                  numberOfLines={2}
                  style={[styles.previewSummary, { color: theme.textMuted }]}>
                  {getLocalizedText(selectedMunicipality.rule.summary, lang)}
                </Text>

                <View style={styles.miniVerdictsRow}>
                  {(
                    [
                      {
                        key: 'day',
                        label: t('detail.verdictDayParking'),
                        level: selectedMunicipality.rule.verdicts.dayParking.level,
                      },
                      {
                        key: 'night',
                        label: t('detail.verdictOvernight'),
                        level: selectedMunicipality.rule.verdicts.overnightInVehicle.level,
                      },
                      {
                        key: 'camp',
                        label: t('detail.verdictCamping'),
                        level: selectedMunicipality.rule.verdicts.campingPublic.level,
                      },
                    ] as const
                  ).map((item) => (
                    <View
                      key={item.key}
                      style={[
                        styles.miniVerdictPill,
                        { backgroundColor: theme.background, borderColor: theme.border },
                      ]}>
                      <View
                        style={[
                          styles.miniVerdictDot,
                          { backgroundColor: getVerdictColor(item.level) },
                        ]}
                      />
                      <Text
                        numberOfLines={1}
                        style={[styles.miniVerdictText, { color: theme.text }]}>
                        {item.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text style={[styles.previewSummary, { color: theme.textMuted }]}>
                {t('municipalities.unverifiedPreview')}
              </Text>
            )}

            <View style={[styles.openDetailsButton, { backgroundColor: theme.tint }]}>
              <Text style={styles.openDetailsText}>
                {selectedMunicipality.rule
                  ? t('map.openDetailsButton')
                  : t('map.openUnverifiedButton')}
              </Text>
              <SymbolView
                name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }}
                tintColor="#FFFFFF"
                size={18}
              />
            </View>
          </Pressable>
        ) : (
          <View
            style={[
              styles.hintBar,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}>
            <SymbolView
              name={{ ios: 'hand.tap.fill', android: 'touch_app', web: 'touch_app' }}
              tintColor={theme.tint}
              size={18}
            />
            <Text style={[styles.hintText, { color: theme.textMuted }]}>
              {t('map.tapHint')}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
  },
  topOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    gap: 8,
  },
  topBarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  infoPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  offlineDotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  offlineText: {
    fontSize: 11,
    fontWeight: '700',
  },
  layerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  layerDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  smallButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  smallButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  legendCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    maxWidth: 380,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  legendTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  legendList: {
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendDotWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: 460,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    gap: 10,
  },
  gpsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  locateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  locateButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    maxWidth: 520,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  hintText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  previewCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    maxWidth: 540,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  previewTitleBlock: {
    flex: 1,
    gap: 4,
  },
  previewNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  previewName: {
    fontSize: 20,
    fontWeight: '700',
  },
  previewCounty: {
    fontSize: 13,
  },
  placeTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  placeTypeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedZoneBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  selectedZoneTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  selectedZoneDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  previewSummary: {
    fontSize: 14,
    lineHeight: 20,
  },
  miniVerdictsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniVerdictPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  miniVerdictDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  miniVerdictText: {
    fontSize: 12,
    fontWeight: '600',
  },
  placeActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  placeActionPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  placeActionSecondary: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  placeActionSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  placeActionIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  openDetailsText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
