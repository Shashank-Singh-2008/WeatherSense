/**
 * WeatherSense AI - Interactive Map Controller
 * Dynamic, location-adaptive meteorological risk heat-zones, Doppler radar simulation,
 * real-time location telemetry pins, and interactive coordinate inspection.
 */

import { store } from './weatherState.js';
import { calculateWeatherImpact } from './impactEngine.js';

export class WeatherMapController {
  constructor(mapContainerId) {
    this.containerId = mapContainerId;
    this.map = null;
    this.activeLayer = 'radar'; // 'radar', 'temp', 'risk', 'wind'
    this.markersLayer = null;
    this.radarLayer = null;
    this.riskLayer = null;
    this.isInitialized = false;
  }

  initMap() {
    const container = document.getElementById(this.containerId);
    if (!container || this.isInitialized) return;

    const loc = store.currentLocation;
    const lat = loc.latitude || 26.8467;
    const lon = loc.longitude || 80.9462;

    if (typeof L === 'undefined') {
      console.warn('Leaflet library not ready');
      return;
    }

    try {
      this.map = L.map(this.containerId, {
        center: [lat, lon],
        zoom: 12,
        zoomControl: false,
        attributionControl: false
      });

      L.control.zoom({ position: 'topright' }).addTo(this.map);

      // Dark / Positron base tile layer
      const isDark = store.theme === 'dark';
      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

      this.baseTiles = L.tileLayer(tileUrl, {
        maxZoom: 18,
        subdomains: 'abcd'
      }).addTo(this.map);

      // Layer groups
      this.riskLayer = L.layerGroup().addTo(this.map);
      this.markersLayer = L.layerGroup().addTo(this.map);

      // Initial render for current location
      this.updateMapForLocation();

      // Click to inspect target coordinates anywhere on the globe
      this.map.on('click', (e) => {
        this.handleMapClick(e.latlng.lat, e.latlng.lng);
      });

      this.isInitialized = true;
    } catch (err) {
      console.error('Error initializing Leaflet map:', err);
    }
  }

  /**
   * Refreshes the map view, primary location pin, and 2-3 local neighbouring areas
   * whenever the user changes their location.
   */
  updateMapForLocation() {
    if (!this.map) return;
    this.updateLocationPin();
    this.renderNeighboringAreas();
  }

  updateLocationPin() {
    if (!this.map || !this.markersLayer) return;
    this.markersLayer.clearLayers();

    const loc = store.currentLocation;
    const lat = loc.latitude;
    const lon = loc.longitude;
    const impact = calculateWeatherImpact(store.weatherData);
    const current = store.weatherData?.weather?.current || {};
    const tempStr = store.formatTemp(current.temperature_2m || 26);
    const humidity = current.relative_humidity_2m || 80;
    const wind = Math.round(current.wind_speed_10m || 15);

    this.map.setView([lat, lon], 12);

    const badgeColor = impact.score >= 70 ? '#ef4444' : (impact.score >= 45 ? '#f59e0b' : (impact.score >= 25 ? '#3b82f6' : '#10b981'));

    // Dynamic primary city pin
    const icon = L.divIcon({
      className: 'custom-map-pin-container',
      html: `<div class="custom-map-pin" style="border-left:4px solid ${badgeColor}; font-weight:700; box-shadow: 0 4px 14px rgba(0,0,0,0.35);">
        📍 <strong>${loc.name}</strong> · ${tempStr}
      </div>`,
      iconSize: [160, 32],
      iconAnchor: [80, 16]
    });

    const marker = L.marker([lat, lon], { icon }).addTo(this.markersLayer);
    marker.bindPopup(`
      <div style="font-family: Inter, sans-serif; padding: 6px; min-width: 190px;">
        <div style="font-weight:800; font-size:14px; color:#0f172a; margin-bottom:2px;">📍 ${loc.name}</div>
        <div style="font-size:11.5px; color:#64748b; margin-bottom:6px;">${loc.admin1 ? `${loc.admin1}, ` : ''}${loc.country || ''}</div>
        <div style="font-size:12px; font-weight:700; color:${badgeColor}; margin-bottom:4px;">
          ${impact.category} Risk · Score: ${impact.score}/100
        </div>
        <div style="font-size:11.5px; color:#475569; margin-bottom:4px;">
          🌡️ Temperature: <strong>${tempStr}</strong><br>
          💧 Humidity: <strong>${humidity}%</strong> · 💨 Wind: <strong>${wind} km/h</strong>
        </div>
        <div style="font-size:11px; color:#64748b; line-height:1.3; border-top:1px solid #e2e8f0; padding-top:4px;">
          ${impact.summaryText || 'Live telemetry active.'}
        </div>
      </div>
    `).openPopup();
  }

  /**
   * Marks only 2-3 clean neighbouring local areas around the selected city
   * (Without circular risk zone overlays or visual clutter).
   */
  renderNeighboringAreas() {
    if (!this.map || !this.riskLayer) return;
    this.riskLayer.clearLayers();

    const loc = store.currentLocation;
    const lat = loc.latitude;
    const lon = loc.longitude;
    const current = store.weatherData?.weather?.current || {};
    const baseTemp = current.temperature_2m || 26;
    const baseHumidity = current.relative_humidity_2m || 80;

    // Exactly 2-3 clean local neighbouring points around the selected city
    const neighbors = [
      { name: `${loc.name} North`, dLat: 0.048, dLon: 0.015, tempOffset: -0.5, humOffset: 2 },
      { name: `${loc.name} East`, dLat: 0.012, dLon: 0.055, tempOffset: 0.4, humOffset: -3 },
      { name: `${loc.name} South`, dLat: -0.048, dLon: -0.018, tempOffset: -0.2, humOffset: 1 }
    ];

    neighbors.forEach((n) => {
      const ptLat = lat + n.dLat;
      const ptLon = lon + n.dLon;
      const nTemp = baseTemp + n.tempOffset;
      const nHum = Math.min(100, Math.max(20, baseHumidity + n.humOffset));
      const nTempStr = store.formatTemp(nTemp);

      const pinIcon = L.divIcon({
        className: 'custom-map-pin-container',
        html: `<div class="custom-map-pin" style="font-size:11px; padding:3px 8px; background:rgba(255,255,255,0.94); border:1px solid #cbd5e1; box-shadow:0 2px 8px rgba(0,0,0,0.2);">
          🏘️ <strong>${n.name}</strong> · ${nTempStr}
        </div>`,
        iconSize: [140, 26],
        iconAnchor: [70, 13]
      });

      const marker = L.marker([ptLat, ptLon], { icon: pinIcon }).addTo(this.riskLayer);
      marker.bindPopup(`
        <div style="font-family:Inter,sans-serif; padding:5px; min-width:160px;">
          <div style="font-size:13px; font-weight:800; color:#0f172a;">🏘️ ${n.name}</div>
          <div style="font-size:11px; color:#64748b; margin-top:2px;">Local Neighbouring Area</div>
          <div style="font-size:11.5px; color:#334155; margin-top:6px; line-height:1.4;">
            🌡️ Temperature: <strong>${nTempStr}</strong><br>
            💧 Humidity: <strong>${nHum}%</strong>
          </div>
        </div>
      `);
    });
  }

  setLayer(layerType) {
    this.activeLayer = layerType;
    if (!this.radarCircle) return;

    if (layerType === 'radar') {
      this.radarCircle.setStyle({ fillOpacity: 0.32, color: '#f97316', fillColor: '#f97316' });
    } else if (layerType === 'temp') {
      this.radarCircle.setStyle({ fillOpacity: 0.20, color: '#06b6d4', fillColor: '#3b82f6' });
    } else if (layerType === 'risk') {
      this.radarCircle.setStyle({ fillOpacity: 0.35, color: '#dc2626', fillColor: '#b91c1c' });
    } else if (layerType === 'wind') {
      this.radarCircle.setStyle({ fillOpacity: 0.22, color: '#8b5cf6', fillColor: '#a855f7' });
    }
  }

  handleMapClick(lat, lon) {
    const popup = L.popup()
      .setLatLng([lat, lon])
      .setContent(`
        <div style="font-family:Inter,sans-serif; padding:4px; font-size:12px;">
          <strong>Target Coordinates</strong><br>
          Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}<br>
          <button id="inspectMapBtn" style="margin-top:6px; padding:5px 10px; background:#6366f1; color:white; border:none; border-radius:6px; font-weight:700; cursor:pointer;">
            📍 Set as Active Location
          </button>
        </div>
      `)
      .openOn(this.map);

    setTimeout(() => {
      const btn = document.getElementById('inspectMapBtn');
      if (btn) {
        btn.onclick = () => {
          store.setLocation({
            name: `Area (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
            admin1: 'Region',
            country: 'Selected Pin',
            latitude: lat,
            longitude: lon
          });
          this.map.closePopup();
        };
      }
    }, 100);
  }

  invalidateSize() {
    if (this.map) {
      setTimeout(() => this.map.invalidateSize(), 200);
    }
  }
}
