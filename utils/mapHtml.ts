// Genererar komplett HTML för den interaktiva Sverigekartan (Leaflet + OpenStreetMap).
// Visar alla 290 kommungränser, kända förbudszoner samt av/på-lager för ställplatser och rastplatser.

import type { AppLanguage } from '@/i18n';
import { getLocalizedText, type Municipality, type RuleStatus } from '@/types/municipality';
import type { ParkingPlace } from '@/types/place';
import { MUNICIPALITIES_GEO } from '@/utils/geo';

interface MapZoneMarker {
  code: string;
  zoneId: string;
  name: string;
  status: Exclude<RuleStatus, 'unverified'>;
  lat: number;
  lng: number;
}

interface MapMetadataItem {
  name: string;
  county: string;
  status: RuleStatus;
}

interface CompactPlacePoint {
  id: string;
  t: 's' | 'r';
  n: string;
  lat: number;
  lng: number;
}

/**
 * Bygger HTML-dokumentet för Sverigekartan med 290 kommungränser, zoner samt ställ- och rastplatser.
 */
export function buildSwedenMapHtml(params: {
  municipalities: Municipality[];
  places: ParkingPlace[];
  initialShowStellplatser: boolean;
  initialShowRestAreas: boolean;
  lang: AppLanguage;
  colorScheme: 'light' | 'dark';
}): string {
  const {
    municipalities,
    places,
    initialShowStellplatser,
    initialShowRestAreas,
    lang,
    colorScheme,
  } = params;

  const metaByCode: Record<string, MapMetadataItem> = {};
  const zoneMarkers: MapZoneMarker[] = [];

  for (const item of municipalities) {
    const status: RuleStatus = item.rule?.status ?? 'unverified';
    metaByCode[item.code] = {
      name: item.name,
      county: item.county,
      status,
    };

    if (item.rule?.zones) {
      for (const zone of item.rule.zones) {
        if (typeof zone.lat === 'number' && typeof zone.lng === 'number') {
          zoneMarkers.push({
            code: item.code,
            zoneId: zone.id,
            name: getLocalizedText(zone.name, lang),
            status: zone.status,
            lat: zone.lat,
            lng: zone.lng,
          });
        }
      }
    }
  }

  // Kompakt format för snabb inläsning av alla 1 377 ställ- och rastplatser
  const compactPlaces: CompactPlacePoint[] = places.map((p) => ({
    id: p.id,
    t: p.type === 'stellplats' ? 's' : 'r',
    n: p.name,
    lat: p.lat,
    lng: p.lng,
  }));

  const isDark = colorScheme === 'dark';
  // Vanliga öppna OpenStreetMap-rutor (kräver ingen API-nyckel)
  const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  const bgColor = isDark ? '#101614' : '#EAF0EC';
  const borderDefault = isDark ? '#3B4D46' : '#5F716A';
  const selectedBorder = isDark ? '#52B797' : '#163F33';

  const geoJsonSerialized = JSON.stringify(MUNICIPALITIES_GEO);
  const metaSerialized = JSON.stringify(metaByCode);
  const zonesSerialized = JSON.stringify(zoneMarkers);
  const placesSerialized = JSON.stringify(compactPlaces);

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: ${bgColor};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
    }
    .leaflet-control-attribution {
      font-size: 10px !important;
      background: ${isDark ? 'rgba(16,22,20,0.75)' : 'rgba(255,255,255,0.78)'} !important;
      color: ${isDark ? '#A8B8B1' : '#4E5F58'} !important;
    }
    .leaflet-control-attribution a {
      color: ${isDark ? '#52B797' : '#1E5645'} !important;
    }
    ${
      isDark
        ? `.leaflet-tile-pane {
      filter: invert(100%) hue-rotate(180deg) brightness(92%) contrast(90%);
    }`
        : ''
    }
    .leaflet-tooltip.muni-tooltip {
      background: ${isDark ? '#1A2320' : '#FFFFFF'};
      color: ${isDark ? '#F2F6F4' : '#16211D'};
      border: 1px solid ${isDark ? '#2A3732' : '#DFE5E1'};
      border-radius: 8px;
      padding: 4px 9px;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 3px 10px rgba(0,0,0,0.14);
    }
    .user-pulse {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #2563EB;
      border: 3px solid #FFFFFF;
      box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.28);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var GEO_DATA = ${geoJsonSerialized};
      var META = ${metaSerialized};
      var ZONES = ${zonesSerialized};
      var PLACES = ${placesSerialized};
      var IS_DARK = ${isDark ? 'true' : 'false'};
      var BORDER_DEFAULT = ${JSON.stringify(borderDefault)};
      var SELECTED_BORDER = ${JSON.stringify(selectedBorder)};

      function sendToHost(payload) {
        var msg = JSON.stringify(payload);
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(msg, '*');
        }
      }

      if (typeof L === 'undefined') {
        document.getElementById('map').innerHTML =
          '<div style="display:flex;height:100%;align-items:center;justify-content:center;padding:24px;text-align:center;color:${isDark ? '#F2F6F4' : '#16211D'};font-size:15px;">' +
          'Kartan kräver internet vid första laddningen. Använd fliken Kommuner – alla 290 kommuner fungerar helt offline.' +
          '</div>';
        return;
      }

      var SWEDEN_BOUNDS = [[55.1, 10.6], [69.2, 24.3]];
      var map = L.map('map', {
        zoomControl: false,
        minZoom: 4,
        maxZoom: 16,
        preferCanvas: true
      }).fitBounds(SWEDEN_BOUNDS, { padding: [18, 18] });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer(${JSON.stringify(tileUrl)}, {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      var STATUS_FILL = {
        standard: '#1E7E4D',
        restricted_zones: '#D97706',
        strict_ban: '#DC2626',
        unverified: IS_DARK ? '#64748B' : '#94A3B8'
      };

      var selectedCode = null;
      var layersByCode = {};
      var userMarker = null;

      function getStyle(code, isHovered) {
        var info = META[code] || { status: 'unverified' };
        var isSelected = code === selectedCode;
        var baseOpacity = info.status === 'unverified' ? (IS_DARK ? 0.16 : 0.13) : 0.36;

        return {
          fillColor: STATUS_FILL[info.status] || STATUS_FILL.unverified,
          fillOpacity: isSelected ? Math.min(baseOpacity + 0.25, 0.65) : (isHovered ? baseOpacity + 0.14 : baseOpacity),
          color: isSelected ? SELECTED_BORDER : BORDER_DEFAULT,
          weight: isSelected ? 3 : (isHovered ? 1.8 : 0.8),
          opacity: isSelected ? 1 : 0.7
        };
      }

      L.geoJSON(GEO_DATA, {
        style: function (feature) {
          return getStyle(feature.properties.code, false);
        },
        onEachFeature: function (feature, layer) {
          var code = feature.properties.code;
          var info = META[code];
          layersByCode[code] = layer;

          if (info) {
            layer.bindTooltip(info.name, {
              sticky: true,
              direction: 'top',
              className: 'muni-tooltip',
              opacity: 0.96
            });
          }

          layer.on('mouseover', function () {
            if (code !== selectedCode) {
              layer.setStyle(getStyle(code, true));
            }
          });

          layer.on('mouseout', function () {
            if (code !== selectedCode) {
              layer.setStyle(getStyle(code, false));
            }
          });

          layer.on('click', function (e) {
            L.DomEvent.stopPropagation(e);
            selectMunicipality(code, false);
            sendToHost({ type: 'selectMunicipality', code: code });
          });
        }
      }).addTo(map);

      // Ritar ut kända lokala förbudszoner
      var zoneLayerGroup = L.layerGroup().addTo(map);
      ZONES.forEach(function (z) {
        var color = STATUS_FILL[z.status] || '#D97706';
        var marker = L.circleMarker([z.lat, z.lng], {
          radius: 6,
          fillColor: color,
          color: '#FFFFFF',
          weight: 2,
          fillOpacity: 0.95
        }).addTo(zoneLayerGroup);

        marker.bindTooltip(z.name, {
          direction: 'top',
          className: 'muni-tooltip',
          offset: [0, -6]
        });

        marker.on('click', function (e) {
          L.DomEvent.stopPropagation(e);
          selectMunicipality(z.code, false);
          map.flyTo([z.lat, z.lng], Math.max(map.getZoom(), 9), { duration: 0.6 });
          sendToHost({ type: 'selectMunicipality', code: z.code, zoneId: z.zoneId });
        });
      });

      // Separata lager för ställplatser (havsblå) och rastplatser (indigolila)
      var stellplatserLayer = L.layerGroup();
      var restAreasLayer = L.layerGroup();

      PLACES.forEach(function (p) {
        var isStellplats = p.t === 's';
        var marker = L.circleMarker([p.lat, p.lng], {
          radius: isStellplats ? 5.5 : 4.5,
          fillColor: isStellplats ? '#0284C7' : '#6366F1',
          color: '#FFFFFF',
          weight: 1.5,
          fillOpacity: 0.92
        });

        marker.bindTooltip(p.n, {
          direction: 'top',
          className: 'muni-tooltip',
          offset: [0, -5]
        });

        marker.on('click', function (e) {
          L.DomEvent.stopPropagation(e);
          map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 11), { duration: 0.5 });
          sendToHost({ type: 'selectPlace', placeId: p.id });
        });

        if (isStellplats) {
          marker.addTo(stellplatserLayer);
        } else {
          marker.addTo(restAreasLayer);
        }
      });

      function setLayerVisibility(showStellplatser, showRestAreas) {
        if (showStellplatser) {
          if (!map.hasLayer(stellplatserLayer)) map.addLayer(stellplatserLayer);
        } else {
          if (map.hasLayer(stellplatserLayer)) map.removeLayer(stellplatserLayer);
        }

        if (showRestAreas) {
          if (!map.hasLayer(restAreasLayer)) map.addLayer(restAreasLayer);
        } else {
          if (map.hasLayer(restAreasLayer)) map.removeLayer(restAreasLayer);
        }
      }

      setLayerVisibility(${initialShowStellplatser ? 'true' : 'false'}, ${initialShowRestAreas ? 'true' : 'false'});

      function selectMunicipality(code, fit) {
        var prev = selectedCode;
        selectedCode = code || null;

        if (prev && layersByCode[prev]) {
          layersByCode[prev].setStyle(getStyle(prev, false));
        }
        if (selectedCode && layersByCode[selectedCode]) {
          var targetLayer = layersByCode[selectedCode];
          targetLayer.setStyle(getStyle(selectedCode, false));
          if (fit && targetLayer.getBounds) {
            map.fitBounds(targetLayer.getBounds(), {
              padding: [40, 40],
              maxZoom: 10
            });
          }
        }
      }

      map.on('click', function () {
        if (selectedCode) {
          selectMunicipality(null, false);
        }
        sendToHost({ type: 'clearSelection' });
      });

      function handleCommand(raw) {
        var cmd;
        try {
          cmd = typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch (e) {
          return;
        }
        if (!cmd || !cmd.type) return;

        if (cmd.type === 'selectCode') {
          selectMunicipality(cmd.code, Boolean(cmd.fitBounds));
        } else if (cmd.type === 'toggleLayers') {
          setLayerVisibility(Boolean(cmd.showStellplatser), Boolean(cmd.showRestAreas));
        } else if (cmd.type === 'focusLocation') {
          var icon = L.divIcon({
            className: '',
            html: '<div class="user-pulse"></div>',
            iconSize: [22, 22],
            iconAnchor: [11, 11]
          });
          if (userMarker) {
            userMarker.setLatLng([cmd.lat, cmd.lng]);
          } else {
            userMarker = L.marker([cmd.lat, cmd.lng], { icon: icon, interactive: false }).addTo(map);
          }
          if (cmd.code) {
            selectMunicipality(cmd.code, false);
          }
          map.flyTo([cmd.lat, cmd.lng], 9, { duration: 0.9 });
        } else if (cmd.type === 'resetView') {
          selectMunicipality(null, false);
          map.flyToBounds(SWEDEN_BOUNDS, { padding: [18, 18], duration: 0.7 });
        }
      }

      window.addEventListener('message', function (event) {
        handleCommand(event.data);
      });
      document.addEventListener('message', function (event) {
        handleCommand(event.data);
      });

      sendToHost({ type: 'mapReady' });
    })();
  </script>
</body>
</html>`;
}
