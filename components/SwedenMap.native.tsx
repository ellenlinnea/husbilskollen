// Mobilversion av Sverigekartan för Android och iOS via WebView + Leaflet.

import { useEffect, useMemo, useRef, type ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  WebView as RNWebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

import type { SwedenMapProps } from '@/components/SwedenMap.types';
import { buildSwedenMapHtml } from '@/utils/mapHtml';

interface WebViewHandle {
  postMessage: (data: string) => void;
}

// Typanpassad wrapper för kompatibilitet mellan react-native-webview och React 19 / TypeScript 6
const TypedWebView = RNWebView as unknown as ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewHandle> }
>;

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
  const webViewRef = useRef<WebViewHandle | null>(null);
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

  const postCommand = (payload: Record<string, unknown>) => {
    webViewRef.current?.postMessage(JSON.stringify(payload));
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data?.type === 'selectMunicipality') {
        onSelectMunicipality(data.code ?? null, data.zoneId);
      } else if (data?.type === 'selectPlace') {
        onSelectPlace(data.placeId ?? null);
      } else if (data?.type === 'clearSelection') {
        onSelectMunicipality(null);
        onSelectPlace(null);
      }
    } catch {
      // Ignorera ogiltiga meddelanden
    }
  };

  useEffect(() => {
    postCommand({ type: 'toggleLayers', showStellplatser, showRestAreas });
  }, [showStellplatser, showRestAreas]);

  useEffect(() => {
    postCommand({ type: 'selectCode', code: selectedCode, fitBounds: false });
  }, [selectedCode]);

  useEffect(() => {
    if (!userLocation) return;
    postCommand({
      type: 'focusLocation',
      lat: userLocation.lat,
      lng: userLocation.lng,
      code: selectedCode,
    });
  }, [userLocation, selectedCode]);

  useEffect(() => {
    if (resetSignal === 0) return;
    postCommand({ type: 'resetView' });
  }, [resetSignal]);

  return (
    <View style={styles.container}>
      <TypedWebView
        ref={webViewRef}
        source={{ html }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
