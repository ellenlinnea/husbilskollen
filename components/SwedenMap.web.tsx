// Webbversion av Sverigekartan (renderar Leaflet i en isolerad iframe).

import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { SwedenMapProps } from '@/components/SwedenMap.types';
import { buildSwedenMapHtml } from '@/utils/mapHtml';

export function SwedenMap({
  municipalities,
  places,
  showStellplatser,
  showRestAreas,
  selectedCode,
  userLocation,
  lang,
  colorScheme,
  resetSignal,
  onSelectMunicipality,
  onSelectPlace,
}: SwedenMapProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const onSelectMuniRef = useRef(onSelectMunicipality);
  const onSelectPlaceRef = useRef(onSelectPlace);
  onSelectMuniRef.current = onSelectMunicipality;
  onSelectPlaceRef.current = onSelectPlace;

  // Bygger endast om kartans HTML när datagrund, språk eller färgtema ändras (ej vid lager-toggle)
  const initialLayersRef = useRef({ showStellplatser, showRestAreas });
  const html = useMemo(
    () =>
      buildSwedenMapHtml({
        municipalities,
        places,
        initialShowStellplatser: initialLayersRef.current.showStellplatser,
        initialShowRestAreas: initialLayersRef.current.showRestAreas,
        lang,
        colorScheme,
      }),
    [municipalities, places, lang, colorScheme]
  );

  // Lyssnar på klick-händelser inifrån kartans iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.type === 'selectMunicipality') {
          onSelectMuniRef.current(data.code ?? null, data.zoneId);
        } else if (data?.type === 'selectPlace') {
          onSelectPlaceRef.current(data.placeId ?? null);
        } else if (data?.type === 'clearSelection') {
          onSelectMuniRef.current(null);
          onSelectPlaceRef.current(null);
        }
      } catch {
        // Ignorera orelaterade postMessage-anrop i webbläsaren
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Tänder och släcker lagren för ställplatser/rastplatser direkt utan omladdning
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ type: 'toggleLayers', showStellplatser, showRestAreas }),
      '*'
    );
  }, [showStellplatser, showRestAreas]);

  // Synkar vald kommun till kartan
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ type: 'selectCode', code: selectedCode, fitBounds: false }),
      '*'
    );
  }, [selectedCode]);

  // Flyger till användarens GPS-position när den uppdateras
  useEffect(() => {
    if (!userLocation) return;
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({
        type: 'focusLocation',
        lat: userLocation.lat,
        lng: userLocation.lng,
        code: selectedCode,
      }),
      '*'
    );
  }, [userLocation, selectedCode]);

  // Zoomar ut till hela Sverige vid återställning
  useEffect(() => {
    if (resetSignal === 0) return;
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ type: 'resetView' }),
      '*'
    );
  }, [resetSignal]);

  return (
    <View style={styles.container}>
      <iframe
        ref={iframeRef}
        title="Husbilskollen Sverigekarta"
        srcDoc={html}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
