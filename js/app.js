/**
 * WeatherSense AI - Main Application Controller
 * Connects reactive state, navigation router, search autocomplete, modals, canvas particles, and UI views.
 */

import { store } from './weatherState.js';
import { searchLocations, getWMOInfo } from './api.js';
import { calculateWeatherImpact } from './impactEngine.js';
import { WeatherCanvasFX } from './weatherCanvas.js';
import { WeatherAIChat } from './aiChat.js';
import { WeatherMapController } from './mapModule.js';
import { WeatherSimulator } from './simulator.js';
import { analyzeBestTimes, ACTIVITIES } from './bestTime.js';
import { planRoute } from './routePlanner.js';
import { WeatherTrendsController } from './trends.js';
import { initFirebase, loadUserPreferencesFromFirestore, saveUserPreferencesToFirestore } from './firebaseConfig.js';

class WeatherApp {
  constructor() {
    this.currentView = 'dashboard';
    this.canvasFX = null;
    this.aiChat = null;
    this.mapCtrl = null;
    this.simulator = new WeatherSimulator();
    this.trendsCtrl = new WeatherTrendsController();
    this.searchDebounceTimer = null;
    this.activeActivity = 'running';
  }

  async init() {
    this.bindDOM();
    this.initCanvas();
    this.initControllers();
    this.setupEventListeners();
    this.setupRouter();

    // Check stored theme
    if (store.theme === 'dark') {
      document.body.classList.add('dark-mode');
    }

    // Initialize Google Firebase Backend
    try {
      await initFirebase();
    } catch (fbErr) {
      console.warn('Firebase initialization notice:', fbErr);
    }

    // Subscribe to state changes
    store.subscribe((event, payload) => this.handleStateChange(event, payload));

    // Load initial weather for default city (Lucknow)
    await store.refreshWeather();

    // Subtle chatbot invitation after initial website dashboard renders
    setTimeout(() => {
      this.initChatbotInvitation();
    }, 1600);
  }

  bindDOM() {
    // Navigation
    this.navItems = document.querySelectorAll('.nav-item[data-view]');
    this.viewPanels = document.querySelectorAll('.view-panel');
    this.sidebar = document.querySelector('.sidebar');
    this.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    this.sidebarBackdrop = document.getElementById('sidebarBackdrop');

    // Search
    this.searchInput = document.getElementById('topSearchInput');
    this.searchResultsDropdown = document.getElementById('searchResultsDropdown');
    this.locationBadgeText = document.getElementById('currentLocationText');
    this.geoBtn = document.getElementById('geoBtn');
    this.themeToggleBtn = document.getElementById('themeToggleBtn');
    this.unitToggleBtn = document.getElementById('unitToggleBtn');
    this.refreshBtn = document.getElementById('refreshBtn');

    // Dashboard Hero Elements
    this.heroTemp = document.getElementById('heroTemp');
    this.heroCondition = document.getElementById('heroCondition');
    this.heroFeelsLike = document.getElementById('heroFeelsLike');
    this.heroHumidity = document.getElementById('heroHumidity');
    this.heroWind = document.getElementById('heroWind');
    this.heroPressure = document.getElementById('heroPressure');
    this.heroVisibility = document.getElementById('heroVisibility');
    this.heroLocation = document.getElementById('heroLocation');

    // Impact Score Elements
    this.impactScoreNumber = document.getElementById('impactScoreNumber');
    this.impactGaugeFill = document.getElementById('impactGaugeFill');
    this.impactBadge = document.getElementById('impactBadge');
    this.impactSummaryText = document.getElementById('impactSummaryText');
    this.impactMetricsContainer = document.getElementById('impactMetricsContainer');
    this.whyScoreBtn = document.getElementById('whyScoreBtn');

    // Alerts Elements
    this.alertsContainer = document.getElementById('alertsContainer');
    this.alertsCountBadge = document.getElementById('alertsCountBadge');
    this.emergencySidebarBtn = document.getElementById('emergencySidebarBtn');

    // Hourly Elements
    this.hourlyScroll = document.getElementById('hourlyScroll');

    // Mini Simulator Elements
    this.scenarioSelect = document.getElementById('scenarioSelect');
    this.simText = document.getElementById('simulationText');
    this.simImpactFlow = document.getElementById('simImpactFlow');
    this.simRunBtn = document.getElementById('simRunBtn');

    // AI Chat Elements
    this.chatInput = document.getElementById('chatInput');
    this.chatSendBtn = document.getElementById('chatSendBtn');

    // Modals
    this.modalOverlay = document.getElementById('modalOverlay');
    this.modalBody = document.getElementById('modalBody');
    this.modalTitle = document.getElementById('modalTitle');
    this.modalSubtitle = document.getElementById('modalSubtitle');
    this.modalCloseBtn = document.getElementById('modalCloseBtn');
  }

  initCanvas() {
    const canvas = document.getElementById('weatherHeroCanvas');
    if (canvas) {
      this.canvasFX = new WeatherCanvasFX(canvas);
      this.canvasFX.start();
    }
  }

  initControllers() {
    this.aiChat = new WeatherAIChat();
    this.mapCtrl = new WeatherMapController('leafletMap');
    this.expandedMapCtrl = new WeatherMapController('leafletMapExpanded');
  }

  setupEventListeners() {
    // Mobile Drawer
    if (this.mobileMenuBtn) {
      this.mobileMenuBtn.onclick = () => {
        this.sidebar.classList.toggle('mobile-open');
        this.sidebarBackdrop.classList.toggle('active');
      };
    }
    if (this.sidebarBackdrop) {
      this.sidebarBackdrop.onclick = () => {
        this.sidebar.classList.remove('mobile-open');
        this.sidebarBackdrop.classList.remove('active');
      };
    }

    // Search Autocomplete
    if (this.searchInput) {
      this.searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(this.searchDebounceTimer);

        if (query.length < 2) {
          this.searchResultsDropdown.style.display = 'none';
          return;
        }

        this.searchDebounceTimer = setTimeout(async () => {
          const results = await searchLocations(query);
          this.renderSearchResults(results);
        }, 250);
      });

      this.searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const firstResult = this.searchResultsDropdown.querySelector('.search-result-item');
          if (firstResult) firstResult.click();
          else this.handleAIQuestionFromSearch(this.searchInput.value);
        }
      });
    }

    // Hide search results on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-container')) {
        if (this.searchResultsDropdown) {
          this.searchResultsDropdown.style.display = 'none';
        }
      }
    });

    // Geo Location button
    if (this.geoBtn) {
      this.geoBtn.onclick = () => this.useCurrentGeolocation();
    }

    // Theme toggle
    if (this.themeToggleBtn) {
      this.themeToggleBtn.onclick = () => store.toggleTheme();
    }

    // Unit toggle
    if (this.unitToggleBtn) {
      this.unitToggleBtn.onclick = () => store.toggleTempUnit();
    }

    // Refresh
    if (this.refreshBtn) {
      this.refreshBtn.onclick = () => {
        this.refreshBtn.style.transform = 'rotate(360deg)';
        store.refreshWeather();
        setTimeout(() => this.refreshBtn.style.transform = 'none', 600);
      };
    }

    // Location badge button click
    const locBadge = document.getElementById('locationBadgeBtn');
    if (locBadge) {
      locBadge.onclick = () => {
        this.searchInput.focus();
        this.searchInput.placeholder = 'Search any city worldwide...';
      };
    }

    // Mini Simulator Run
    if (this.simRunBtn) {
      this.simRunBtn.onclick = () => this.runMiniSimulation();
    }
    if (this.scenarioSelect) {
      this.scenarioSelect.onchange = () => this.runMiniSimulation();
    }

    // Dashboard Mini Chat Send & Voice
    if (this.chatSendBtn) {
      this.chatSendBtn.onclick = () => this.handleMiniChatSubmit();
    }
    if (this.chatInput) {
      this.chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleMiniChatSubmit();
      });
    }

    const popupDashBtn = document.getElementById('openPopupFromDashboardBtn');
    if (popupDashBtn) {
      popupDashBtn.onclick = () => this.toggleFloatingChat(true);
    }

    const closeAnswerBtn = document.getElementById('dashboardChatCloseAnswerBtn');
    if (closeAnswerBtn) {
      closeAnswerBtn.onclick = () => {
        const box = document.getElementById('dashboardChatAnswerBox');
        if (box) box.style.display = 'none';
      };
    }

    // Dashboard Voice Microphone Button
    const dashVoiceBtn = document.getElementById('dashboardVoiceBtn');
    if (dashVoiceBtn && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      const dashRec = new SpeechRec();
      dashRec.continuous = false;
      dashRec.lang = 'en-IN';

      dashVoiceBtn.onclick = () => {
        dashVoiceBtn.classList.add('listening');
        try {
          dashRec.start();
        } catch (e) {
          dashRec.stop();
          dashVoiceBtn.classList.remove('listening');
        }
      };

      dashRec.onresult = (evt) => {
        const transcript = evt.results[0][0].transcript;
        if (this.chatInput) {
          this.chatInput.value = transcript;
          this.handleMiniChatSubmit();
        }
        dashVoiceBtn.classList.remove('listening');
      };

      dashRec.onerror = () => dashVoiceBtn.classList.remove('listening');
      dashRec.onend = () => dashVoiceBtn.classList.remove('listening');
    }

    // Prompt pills click in Dashboard
    document.querySelectorAll('.chat-prompt-pill').forEach(pill => {
      pill.onclick = () => {
        const q = pill.getAttribute('data-question') || pill.innerText.trim();
        this.chatInput.value = q;
        this.handleMiniChatSubmit();
      };
    });

    // Full Chat Send Button & Enter Key
    const fullSendBtn = document.getElementById('fullChatSendBtn');
    const fullInput = document.getElementById('fullChatInput');
    if (fullSendBtn) {
      fullSendBtn.onclick = () => this.handleFullChatSubmit();
    }
    if (fullInput) {
      fullInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleFullChatSubmit();
      });
    }

    // Full Chat Voice Microphone Button
    const fullVoiceBtn = document.getElementById('fullChatVoiceBtn');
    if (fullVoiceBtn && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.lang = 'en-IN';

      fullVoiceBtn.onclick = () => {
        fullVoiceBtn.classList.add('listening');
        try {
          recognition.start();
        } catch (e) {
          recognition.stop();
          fullVoiceBtn.classList.remove('listening');
        }
      };

      recognition.onresult = (evt) => {
        const transcript = evt.results[0][0].transcript;
        if (fullInput) fullInput.value = transcript;
        fullVoiceBtn.classList.remove('listening');
      };

      recognition.onerror = () => fullVoiceBtn.classList.remove('listening');
      recognition.onend = () => fullVoiceBtn.classList.remove('listening');
    }

    // Persona Chips in Chat View
    document.querySelectorAll('.persona-chip[data-mode]').forEach(chip => {
      chip.onclick = () => {
        document.querySelectorAll('.persona-chip[data-mode]').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const mode = chip.getAttribute('data-mode');
        this.updateChatPersonaMode(mode);
      };
    });

    // Floating Chat Trigger, Hint & Controls
    const floatTrigger = document.getElementById('floatingChatTriggerBtn');
    const floatHint = document.getElementById('floatingChatHint');
    const floatHintClose = document.getElementById('floatingHintCloseBtn');
    const floatClose = document.getElementById('floatingCloseBtn');
    const floatExpand = document.getElementById('floatingExpandBtn');
    const floatSend = document.getElementById('floatingSendBtn');
    const floatInput = document.getElementById('floatingChatInput');
    const floatVoice = document.getElementById('floatingVoiceBtn');

    if (floatHint) {
      floatHint.onclick = (e) => {
        if (e.target.closest('.floating-hint-close-btn')) return;
        floatHint.classList.remove('visible');
        this.toggleFloatingChat(true);
      };
    }
    if (floatHintClose) {
      floatHintClose.onclick = (e) => {
        e.stopPropagation();
        floatHint?.classList.remove('visible');
      };
    }

    if (floatTrigger) {
      floatTrigger.onclick = () => {
        if (floatHint) floatHint.classList.remove('visible');
        this.toggleFloatingChat();
      };
    }
    if (floatClose) {
      floatClose.onclick = () => this.toggleFloatingChat(false);
    }
    if (floatExpand) {
      floatExpand.onclick = () => {
        this.toggleFloatingChat(false);
        this.switchView('ai-chat');
      };
    }
    if (floatSend) {
      floatSend.onclick = () => this.handleFloatingChatSubmit();
    }
    if (floatInput) {
      floatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleFloatingChatSubmit();
      });
    }

    if (floatVoice && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recFloat = new SpeechRec();
      recFloat.continuous = false;
      recFloat.lang = 'en-IN';

      floatVoice.onclick = () => {
        floatVoice.classList.add('listening');
        try {
          recFloat.start();
        } catch (e) {
          recFloat.stop();
          floatVoice.classList.remove('listening');
        }
      };

      recFloat.onresult = (evt) => {
        const transcript = evt.results[0][0].transcript;
        if (floatInput) floatInput.value = transcript;
        floatVoice.classList.remove('listening');
      };

      recFloat.onerror = () => floatVoice.classList.remove('listening');
      recFloat.onend = () => floatVoice.classList.remove('listening');
    }

    // Floating Persona Chips
    document.querySelectorAll('.persona-chip[data-floating-mode]').forEach(chip => {
      chip.onclick = () => {
        document.querySelectorAll('.persona-chip[data-floating-mode]').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const mode = chip.getAttribute('data-floating-mode');
        this.updateFloatingPersonaMode(mode);
      };
    });

    // Chat Unit Preference Selectors (°C, °F, Dual)
    const syncChatUnitButtons = (unit) => {
      document.querySelectorAll('[data-chat-unit], [data-floating-unit]').forEach(btn => {
        const u = btn.getAttribute('data-chat-unit') || btn.getAttribute('data-floating-unit');
        if (u === unit) btn.classList.add('active');
        else btn.classList.remove('active');
      });
    };

    syncChatUnitButtons(store.units.temp || 'c');

    document.querySelectorAll('[data-chat-unit], [data-floating-unit]').forEach(btn => {
      btn.onclick = () => {
        const unit = btn.getAttribute('data-chat-unit') || btn.getAttribute('data-floating-unit');
        store.units.temp = unit;
        localStorage.setItem('ws_unit_temp', unit);
        syncChatUnitButtons(unit);
        store.notify('units_changed', store.units);
      };
    });

    // Why this score? button
    if (this.whyScoreBtn) {
      this.whyScoreBtn.onclick = () => this.openWhyScoreModal();
    }

    // Emergency Mode Sidebar Button
    if (this.emergencySidebarBtn) {
      this.emergencySidebarBtn.onclick = () => {
        this.switchView('emergency-mode');
      };
    }

    // Modal Close
    if (this.modalCloseBtn) {
      this.modalCloseBtn.onclick = () => this.closeModal();
    }
    if (this.modalOverlay) {
      this.modalOverlay.onclick = (e) => {
        if (e.target === this.modalOverlay) this.closeModal();
      };
    }

    // Map layer buttons
    document.querySelectorAll('.map-layer-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.map-layer-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const layer = btn.getAttribute('data-layer');
        if (this.mapCtrl) this.mapCtrl.setLayer(layer);
      };
    });

    // Dedicated Full AI Chat input
    const fullChatSendBtn = document.getElementById('fullChatSendBtn');
    const fullChatInput = document.getElementById('fullChatInput');
    if (fullChatSendBtn && fullChatInput) {
      fullChatSendBtn.onclick = () => this.handleFullChatSubmit();
      fullChatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleFullChatSubmit();
      });
    }

    // Best Time activity chips
    document.querySelectorAll('.activity-chip').forEach(chip => {
      chip.onclick = () => {
        document.querySelectorAll('.activity-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.activeActivity = chip.getAttribute('data-activity');
        this.renderBestTimeView();
      };
    });

    // Route planner trigger
    const planRouteBtn = document.getElementById('planRouteBtn');
    const routeFromInput = document.getElementById('routeFromInput');
    const routeToInput = document.getElementById('routeToInput');

    if (planRouteBtn) {
      planRouteBtn.onclick = () => this.handleRoutePlan();
    }
    if (routeFromInput) {
      routeFromInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleRoutePlan();
      });
    }
    if (routeToInput) {
      routeToInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleRoutePlan();
      });
    }

    // Settings Default Location Search Autocomplete
    const settingsLocInput = document.getElementById('settingsLocationSearchInput');
    const settingsLocDropdown = document.getElementById('settingsLocationDropdown');

    if (settingsLocInput && settingsLocDropdown) {
      settingsLocInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(this.settingsDebounceTimer);
        if (query.length < 2) {
          settingsLocDropdown.style.display = 'none';
          return;
        }

        this.settingsDebounceTimer = setTimeout(async () => {
          const results = await searchLocations(query);
          if (results.length === 0) {
            settingsLocDropdown.innerHTML = `<div class="search-item" style="color:var(--text-muted);">No locations found</div>`;
          } else {
            settingsLocDropdown.innerHTML = results.map(loc => `
              <div class="search-item" onclick="window.app.setDefaultCity('${loc.name.replace(/'/g, "\\'")}', '${(loc.admin1 || '').replace(/'/g, "\\'")}', '${(loc.country || '').replace(/'/g, "\\'")}', ${loc.latitude}, ${loc.longitude})">
                <strong>${loc.name}</strong>
                <span style="font-size:11px; color:var(--text-muted);">${loc.admin1 ? `${loc.admin1}, ` : ''}${loc.country || ''}</span>
              </div>
            `).join('');
          }
          settingsLocDropdown.style.display = 'block';
        }, 250);
      });

      document.addEventListener('click', (e) => {
        if (!settingsLocInput.contains(e.target) && !settingsLocDropdown.contains(e.target)) {
          settingsLocDropdown.style.display = 'none';
        }
      });
    }

    // Settings GPS Default Button
    const settingsGeoBtn = document.getElementById('settingsGeoDefaultBtn');
    if (settingsGeoBtn) {
      settingsGeoBtn.onclick = () => {
        if (!navigator.geolocation) {
          alert('Geolocation is not supported by your browser.');
          return;
        }
        settingsGeoBtn.innerHTML = '<span>⏳ Detecting GPS Location...</span>';
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            this.setDefaultCity('Current Location', 'GPS Detected', '', lat, lon);
            settingsGeoBtn.innerHTML = '<span>🎯</span> Use Current GPS Location as Default';
          },
          (err) => {
            console.warn('Geolocation error:', err);
            alert('Unable to retrieve GPS location. Please verify location permissions.');
            settingsGeoBtn.innerHTML = '<span>🎯</span> Use Current GPS Location as Default';
          }
        );
      };
    }

    // Settings Save Button
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    if (saveSettingsBtn) {
      saveSettingsBtn.onclick = () => {
        const currentUnit = store.units.temp || 'c';
        localStorage.setItem('ws_unit_temp', currentUnit);
        const toast = document.getElementById('settingsSavedToast');
        if (toast) {
          toast.textContent = `✅ Temperature preference (${currentUnit === 'f' ? 'Fahrenheit °F' : 'Celsius °C'}) saved!`;
          toast.style.display = 'inline';
          setTimeout(() => { toast.style.display = 'none'; }, 3000);
        }
      };
    }
  }

  setupRouter() {
    this.navItems.forEach(item => {
      item.onclick = () => {
        const targetView = item.getAttribute('data-view');
        this.switchView(targetView);
        if (window.innerWidth <= 900) {
          this.sidebar.classList.remove('mobile-open');
          this.sidebarBackdrop.classList.remove('active');
        }
      };
    });
  }

  switchView(viewName) {
    this.currentView = viewName;

    // Update nav active states
    this.navItems.forEach(item => {
      if (item.getAttribute('data-view') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update view panels
    this.viewPanels.forEach(panel => {
      if (panel.id === `view-${viewName}`) {
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
      }
    });

    // View-specific initializations
    if (viewName === 'weather-map') {
      setTimeout(() => {
        if (!this.expandedMapCtrl.isInitialized) {
          this.expandedMapCtrl.initMap();
        } else {
          this.expandedMapCtrl.invalidateSize();
        }
      }, 100);
    } else if (viewName === 'dashboard') {
      setTimeout(() => {
        if (!this.mapCtrl.isInitialized) {
          this.mapCtrl.initMap();
        } else {
          this.mapCtrl.invalidateSize();
        }
      }, 100);
    } else if (viewName === 'history-trends') {
      setTimeout(() => this.trendsCtrl.renderCharts(), 100);
    } else if (viewName === 'best-time') {
      this.renderBestTimeView();
    } else if (viewName === 'simulator') {
      this.renderFullSimulator();
    } else if (viewName === 'route-planner') {
      this.handleRoutePlan();
    }
  }

  handleStateChange(event, payload) {
    if (event === 'weather_updated') {
      this.renderDashboard();
      if (this.currentView === 'history-trends') this.trendsCtrl.renderCharts();
      if (this.currentView === 'best-time') this.renderBestTimeView();
      if (!this.mapCtrl.isInitialized) {
        this.mapCtrl.initMap();
      } else {
        this.mapCtrl.updateMapForLocation();
      }
      if (!this.expandedMapCtrl.isInitialized) {
        // Will initialize on tab open
      } else {
        this.expandedMapCtrl.updateMapForLocation();
      }
    } else if (event === 'units_changed') {
      this.renderDashboard();
      const currentUnit = store.units.temp || 'c';
      document.querySelectorAll('[data-chat-unit], [data-floating-unit], [data-settings-unit]').forEach(btn => {
        const u = btn.getAttribute('data-chat-unit') || btn.getAttribute('data-floating-unit') || btn.getAttribute('data-settings-unit');
        if (u === currentUnit) btn.classList.add('active');
        else btn.classList.remove('active');
      });
    }
  }

  renderDashboard() {
    const data = store.weatherData;
    if (!data || !data.weather) return;

    const current = data.weather.current || {};
    const loc = store.currentLocation;
    const wmo = getWMOInfo(current.weather_code || 0);
    const impact = calculateWeatherImpact(data);

    // Update Hero Card
    if (this.locationBadgeText) {
      this.locationBadgeText.textContent = `📍 ${loc.name}, ${loc.admin1 || loc.country} ▾`;
    }
    if (this.heroLocation) {
      this.heroLocation.textContent = `● NOW · ${loc.name}`;
    }
    if (this.heroTemp) {
      const u = store.units.temp || 'c';
      const unitLabel = u === 'f' ? '°F' : (u === 'both' ? '°C/°F' : '°C');
      this.heroTemp.innerHTML = `${store.formatTempRaw(current.temperature_2m)}<span class="weather-temp-unit">${unitLabel}</span>`;
    }
    if (this.heroCondition) {
      this.heroCondition.innerHTML = `${wmo.icon} ${wmo.label}`;
    }
    if (this.heroFeelsLike) {
      this.heroFeelsLike.textContent = `Feels like ${store.formatTemp(current.apparent_temperature)}`;
    }
    if (this.heroHumidity) this.heroHumidity.textContent = `${current.relative_humidity_2m || 80}%`;
    if (this.heroWind) this.heroWind.textContent = store.formatSpeed(current.wind_speed_10m || 15);
    if (this.heroPressure) this.heroPressure.textContent = `${Math.round(current.surface_pressure || 1010)} hPa`;
    if (this.heroVisibility) this.heroVisibility.textContent = '6.5 km';

    // Update Particle Canvas
    if (this.canvasFX) {
      this.canvasFX.setCondition(current.weather_code || 0);
    }

    // Update Impact Score Radial Gauge
    if (this.impactScoreNumber) {
      this.impactScoreNumber.textContent = impact.score;
    }
    if (this.impactGaugeFill) {
      // Circumference = 2 * PI * 50 = 314
      const offset = 314 - (314 * impact.score) / 100;
      this.impactGaugeFill.style.strokeDashoffset = offset;
      this.impactGaugeFill.style.stroke = impact.color;
    }
    if (this.impactBadge) {
      this.impactBadge.textContent = impact.category;
      this.impactBadge.className = `impact-badge ${impact.categoryClass}`;
    }
    if (this.impactSummaryText) {
      this.impactSummaryText.textContent = impact.summaryText;
    }

    // Update Impact Metrics mini pills
    if (this.impactMetricsContainer) {
      const b = impact.breakdown;
      this.impactMetricsContainer.innerHTML = `
        <div class="impact-metric-pill">
          <div class="metric-header">
            <span>${b.rain.icon} ${b.rain.label}</span>
            <strong>${b.rain.score}/100</strong>
          </div>
          <div class="impact-bar-mini">
            <div class="impact-bar-mini-fill" style="width:${b.rain.score}%; background:#3b82f6;"></div>
          </div>
        </div>
        <div class="impact-metric-pill">
          <div class="metric-header">
            <span>${b.flood.icon} ${b.flood.label}</span>
            <strong>${b.flood.score}/100</strong>
          </div>
          <div class="impact-bar-mini">
            <div class="impact-bar-mini-fill" style="width:${b.flood.score}%; background:#ef4444;"></div>
          </div>
        </div>
        <div class="impact-metric-pill">
          <div class="metric-header">
            <span>${b.wind.icon} ${b.wind.label}</span>
            <strong>${b.wind.score}/100</strong>
          </div>
          <div class="impact-bar-mini">
            <div class="impact-bar-mini-fill" style="width:${b.wind.score}%; background:#f59e0b;"></div>
          </div>
        </div>
        <div class="impact-metric-pill">
          <div class="metric-header">
            <span>${b.heat.icon} ${b.heat.label}</span>
            <strong>${b.heat.score}/100</strong>
          </div>
          <div class="impact-bar-mini">
            <div class="impact-bar-mini-fill" style="width:${b.heat.score}%; background:#10b981;"></div>
          </div>
        </div>
      `;
    }

    // Update Alerts List (Compact Dashboard View)
    if (this.alertsContainer) {
      this.alertsContainer.innerHTML = `
        <div class="alert-item" style="padding:7px 10px; border-left:3px solid ${impact.score >= 50 ? '#ef4444' : '#38bdf8'}; background:rgba(0,0,0,0.22); border-radius:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <strong style="color:#ffffff; font-size:12px;">
              ${impact.score >= 50 ? '⚠️ Hydro-Inundation Advisory' : '🌤️ Atmospheric Stability'}
            </strong>
            <span style="font-size:9.5px; font-weight:700; background:rgba(255,255,255,0.2); padding:1px 6px; border-radius:4px; text-transform:uppercase;">
              ${impact.category}
            </span>
          </div>
          <p style="color:#f1f5f9; font-size:11px; margin-top:2px; line-height:1.3;">
            ${impact.summaryText}
          </p>
        </div>

        <div class="alert-item" style="padding:7px 10px; border-left:3px solid #f59e0b; background:rgba(0,0,0,0.22); border-radius:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <strong style="color:#ffffff; font-size:12px;">⚡ Regional Transit Status</strong>
            <span style="font-size:9.5px; font-weight:700; background:rgba(255,255,255,0.2); padding:1px 6px; border-radius:4px; text-transform:uppercase;">
              ${impact.score >= 40 ? 'ELEVATED' : 'STABLE'}
            </span>
          </div>
          <p style="color:#f1f5f9; font-size:11px; margin-top:2px; line-height:1.3;">
            Wind: ${store.formatSpeed(current.wind_speed_10m || 15)} · Moisture: ${current.relative_humidity_2m || 80}%.
          </p>
        </div>
      `;
    }

    // Update Emergency Shelter Directory
    const sheltersContainer = document.getElementById('sheltersContainer');
    if (sheltersContainer) {
      sheltersContainer.innerHTML = `
        <div style="padding:12px; background:var(--bg-card-subtle); border-radius:8px;">
          <strong style="color:var(--text-primary);">${loc.name} Municipal Emergency Center</strong>
          <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Central Disaster Shelter & Coordination Wing · Capacity: 500 · Medical & Backup Power Available</p>
        </div>
        <div style="padding:12px; background:var(--bg-card-subtle); border-radius:8px;">
          <strong style="color:var(--text-primary);">${loc.name} Outer Satellite Refuge Hub</strong>
          <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Regional High-Ground Facility · Capacity: 350 · Elevated Logistics Base</p>
        </div>
      `;
    }

    if (this.alertsCountBadge) {
      this.alertsCountBadge.textContent = impact.alerts.length || 1;
    }

    // Render 24h Hourly Forecast
    this.renderHourlyForecast(data.weather.hourly);
  }

  renderHourlyForecast(hourly) {
    if (!this.hourlyScroll || !hourly || !hourly.time) return;

    const currentHour = new Date().getHours();
    let html = '';

    for (let i = 0; i < Math.min(18, hourly.time.length); i++) {
      const timeDate = new Date(hourly.time[i]);
      const hour = timeDate.getHours();
      const temp = Math.round(hourly.temperature_2m[i] || 25);
      const pop = Math.round(hourly.precipitation_probability?.[i] || 30);
      const wmo = getWMOInfo(hourly.weather_code?.[i] || 0);

      const timeLabel = i === 0 ? 'NOW' : (hour === 0 ? '12 AM' : (hour === 12 ? '12 PM' : (hour > 12 ? `${hour - 12} PM` : `${hour} AM`)));
      const isActive = i === 0 ? 'active' : '';

      html += `
        <div class="hour-card ${isActive}">
          <span class="hour-time">${timeLabel}</span>
          <span class="hour-icon">${wmo.icon}</span>
          <span class="hour-temp">${store.formatTemp(temp)}</span>
          <span class="hour-pop">${pop}%</span>
        </div>
      `;
    }

    this.hourlyScroll.innerHTML = html;
  }

  renderSearchResults(results) {
    if (!this.searchResultsDropdown) return;
    if (!results || results.length === 0) {
      this.searchResultsDropdown.innerHTML = `
        <div style="padding:14px; font-size:12px; color:#64748b; text-align:center;">
          No matching cities found. Try another spelling.
        </div>
      `;
      this.searchResultsDropdown.style.display = 'block';
      return;
    }

    this.searchResultsDropdown.innerHTML = results.map(loc => `
      <div class="search-result-item" data-lat="${loc.latitude}" data-lon="${loc.longitude}" data-name="${loc.name}" data-admin="${loc.admin1 || ''}" data-country="${loc.country || ''}">
        <span style="font-size:16px;">📍</span>
        <div>
          <div class="search-result-name">${loc.name}</div>
          <div class="search-result-country">${[loc.admin1, loc.country].filter(Boolean).join(', ')}</div>
        </div>
      </div>
    `).join('');

    this.searchResultsDropdown.querySelectorAll('.search-result-item').forEach(item => {
      item.onclick = () => {
        const lat = parseFloat(item.getAttribute('data-lat'));
        const lon = parseFloat(item.getAttribute('data-lon'));
        const name = item.getAttribute('data-name');
        const admin1 = item.getAttribute('data-admin');
        const country = item.getAttribute('data-country');

        store.setLocation({ name, admin1, country, latitude: lat, longitude: lon });
        this.searchResultsDropdown.style.display = 'none';
        this.searchInput.value = '';
      };
    });

    this.searchResultsDropdown.style.display = 'block';
  }

  useCurrentGeolocation() {
    if (!('geolocation' in navigator)) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    this.locationBadgeText.textContent = '📍 Locating GPS...';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        store.setLocation({
          name: 'My GPS Location',
          admin1: 'Live Geolocation',
          country: '',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        });
      },
      (err) => {
        console.warn('Geolocation denied or failed:', err);
        alert('Could not access GPS location. Please check browser permissions.');
        this.renderDashboard();
      },
      { timeout: 8000 }
    );
  }

  runMiniSimulation() {
    const val = this.scenarioSelect?.value || 'Increase Rainfall by 50%';
    const result = this.simulator.setScenario(val);

    if (this.simText) {
      this.simText.textContent = result.textExplanation;
    }

    if (this.simImpactFlow) {
      this.simImpactFlow.innerHTML = result.flowNodes.map((n, i) => `
        <div class="flow-node">${n.icon} ${n.label}</div>
        ${i < result.flowNodes.length - 1 ? '<span class="flow-arrow">→</span>' : ''}
      `).join('');
    }
  }

  renderFullSimulator() {
    const rainSlider = document.getElementById('simRainSlider');
    const tempSlider = document.getElementById('simTempSlider');
    const windSlider = document.getElementById('simWindSlider');
    const durationSlider = document.getElementById('simDurationSlider');

    const updateSim = () => {
      this.simulator.customParams = {
        rainMultiplier: parseFloat(rainSlider?.value || 1.5),
        tempShift: parseFloat(tempSlider?.value || 0),
        windMultiplier: parseFloat(windSlider?.value || 1.0),
        durationHours: parseInt(durationSlider?.value || 3)
      };

      const res = this.simulator.runSimulation();
      document.getElementById('simRainVal').textContent = `${Math.round((this.simulator.customParams.rainMultiplier - 1) * 100)}%`;
      document.getElementById('simTempVal').textContent = `${this.simulator.customParams.tempShift >= 0 ? '+' : ''}${this.simulator.customParams.tempShift}°C`;
      document.getElementById('simWindVal').textContent = `${Math.round((this.simulator.customParams.windMultiplier - 1) * 100)}%`;
      document.getElementById('simDurationVal').textContent = `${this.simulator.customParams.durationHours} hrs`;

      document.getElementById('fullSimOutputText').textContent = res.textExplanation;
      document.getElementById('simOutFlood').textContent = `${res.floodRisk}%`;
      document.getElementById('simOutTraffic').textContent = `+${res.trafficDelayMins}m`;
      document.getElementById('simOutGrid').textContent = `${res.powerGridRisk}%`;
      document.getElementById('simOutSafety').textContent = `${res.outdoorSafety}%`;
    };

    [rainSlider, tempSlider, windSlider, durationSlider].forEach(s => {
      if (s) s.oninput = updateSim;
    });

    updateSim();
  }

  async handleMiniChatSubmit() {
    const q = this.chatInput?.value.trim();
    if (!q) return;

    const answerBox = document.getElementById('dashboardChatAnswerBox');
    const answerContent = document.getElementById('dashboardChatAnswerContent');

    if (answerBox && answerContent) {
      answerBox.style.display = 'block';
      answerContent.innerHTML = `
        <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:4px;"><strong>Q:</strong> ${this.escapeHTML(q)}</div>
        <div class="typing-indicator" style="padding:4px 0;">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      `;
      this.chatInput.value = '';

      await this.aiChat.ask(
        q,
        (partial) => {
          answerContent.innerHTML = `
            <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:4px;"><strong>Q:</strong> ${this.escapeHTML(q)}</div>
            <div>${this.formatMarkdown(partial)}</div>
          `;
        },
        (complete) => {
          answerContent.innerHTML = `
            <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:4px;"><strong>Q:</strong> ${this.escapeHTML(q)}</div>
            <div>${this.formatMarkdown(complete)}</div>
            <div style="margin-top:8px; display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
              <button onclick="window.app.speakLastMsg('${encodeURIComponent(complete)}')" style="background:none; border:1px solid var(--border-subtle); border-radius:4px; padding:2px 6px; font-size:10.5px; cursor:pointer; color:var(--accent-purple);">
                🔊 Listen
              </button>
              <button onclick="window.app.toggleFloatingChat(true)" style="background:none; border:1px solid var(--border-subtle); border-radius:4px; padding:2px 6px; font-size:10.5px; cursor:pointer; color:var(--accent-purple);">
                💬 Open in Popup
              </button>
              <button onclick="window.app.handleQuickPrompt('${this.escapeHTML(q).replace(/'/g, "\\'")}')" style="background:var(--accent-purple); color:white; border:none; border-radius:4px; padding:2px 8px; font-size:10.5px; cursor:pointer;">
                ↗ Full Chat
              </button>
            </div>
          `;
        }
      );
    } else {
      this.switchView('ai-chat');
      const fullInput = document.getElementById('fullChatInput');
      if (fullInput) {
        fullInput.value = q;
        this.handleFullChatSubmit();
      }
      this.chatInput.value = '';
    }
  }

  initChatbotInvitation() {
    const hint = document.getElementById('floatingChatHint');
    const widget = document.getElementById('floatingChatWidget');
    if (hint && (!widget || !widget.classList.contains('active'))) {
      hint.classList.add('visible');
      setTimeout(() => {
        if (hint) hint.classList.remove('visible');
      }, 9000);
    }
  }

  escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  handleAIQuestionFromSearch(q) {
    if (!q) return;
    this.switchView('ai-chat');
    const fullInput = document.getElementById('fullChatInput');
    if (fullInput) {
      fullInput.value = q;
      this.handleFullChatSubmit();
    }
    this.searchInput.value = '';
    this.searchResultsDropdown.style.display = 'none';
  }

  async handleFullChatSubmit() {
    const input = document.getElementById('fullChatInput');
    const msgBox = document.getElementById('fullChatMessages');
    const q = input?.value.trim();
    if (!q || !msgBox) return;

    // User Message
    const userMsg = document.createElement('div');
    userMsg.className = 'chat-msg user';
    userMsg.innerHTML = `
      <div class="chat-avatar">👤</div>
      <div class="chat-bubble">${q}</div>
    `;
    msgBox.appendChild(userMsg);
    input.value = '';
    msgBox.scrollTop = msgBox.scrollHeight;

    // Assistant Placeholder
    const aiMsg = document.createElement('div');
    aiMsg.className = 'chat-msg assistant';
    aiMsg.innerHTML = `
      <div class="chat-avatar">🌦️</div>
      <div class="chat-bubble">
        <div class="typing-indicator">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      </div>
    `;
    msgBox.appendChild(aiMsg);
    msgBox.scrollTop = msgBox.scrollHeight;

    const bubble = aiMsg.querySelector('.chat-bubble');

    await this.aiChat.ask(
      q,
      (partial) => {
        bubble.innerHTML = this.formatMarkdown(partial);
        msgBox.scrollTop = msgBox.scrollHeight;
      },
      (complete) => {
        bubble.innerHTML = `
          ${this.formatMarkdown(complete)}
          <div style="margin-top:8px; display:flex; justify-content:flex-end;">
            <button onclick="window.app.speakLastMsg('${encodeURIComponent(complete)}')" style="background:none; border:1px solid var(--border-subtle); border-radius:4px; padding:3px 8px; font-size:11px; cursor:pointer; color:var(--accent-purple);">
              🔊 Listen
            </button>
          </div>
        `;
        msgBox.scrollTop = msgBox.scrollHeight;
      }
    );
  }

  speakLastMsg(encodedText) {
    const text = decodeURIComponent(encodedText);
    this.aiChat.speak(text);
  }

  handleQuickPrompt(q) {
    this.switchView('ai-chat');
    const input = document.getElementById('fullChatInput');
    if (input) {
      input.value = q;
      this.handleFullChatSubmit();
    }
  }

  updateChatPersonaMode(mode) {
    const chipRow = document.getElementById('chatQuickActionChips');
    const input = document.getElementById('fullChatInput');
    if (!chipRow) return;

    const locName = store.currentLocation?.name || 'Lucknow';

    if (mode === 'agri') {
      input.placeholder = `Ask about wheat, paddy, or mustard crop decisions in ${locName}...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Should I irrigate my wheat crop in ${locName} this week?')">🌾 Wheat Irrigation</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Is today good to spray pesticide on mustard in ${locName}?')">🌱 Mustard Spraying</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Check soil moisture and rain forecast for rice crops')">🌾 Paddy / Rice Moisture</button>
      `;
    } else if (mode === 'travel') {
      input.placeholder = `Ask about highway corridors, road visibility, and flood spots...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Is highway travel safe around ${locName} tomorrow?')">🚗 Highway Safety</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Check fog and morning visibility on expressway')">🌫️ Expressway Fog</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Waterlogged roads and detour risk')">🌊 Waterlog Points</button>
      `;
    } else if (mode === 'disaster') {
      input.placeholder = `Ask about official severe alerts, lightning, or emergency shelters...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Are there any active severe storm warnings in ${locName}?')">🚨 Severe Storm Alerts</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Check cloud-to-ground lightning strike hazard')">⚡ Lightning Hazard</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Flash flood probability in lowlands')">🌊 Flash Flood Risk</button>
      `;
    } else if (mode === 'activity') {
      input.placeholder = `Find best hour for outdoor events, jogging, or drone flights...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Best morning hour for running or jogging in ${locName}')">🏃 Jogging Window</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Can I fly camera drones safely today?')">🚁 Drone Flight Window</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Is evening good for outdoor wedding/event?')">🎪 Outdoor Gathering</button>
      `;
    } else if (mode === 'simulator') {
      input.placeholder = `Simulate hypothetical rain surges, temperature jumps, or storms...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Simulate: What happens if rain surges by 50% in ${locName}?')">🌧️ +50% Rain Surge</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Simulate: +4°C heatwave with 80% humidity')">🌡️ +4°C Heatwave</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Simulate: 3-hour intense cloudburst on traffic')">🚗 3h Storm Gridlock</button>
      `;
    } else {
      input.placeholder = `Ask anything in English, हिन्दी or Hinglish...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Will it rain tomorrow evening in ${locName}?')">🌧️ Rain Timing</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Is flood risk elevated in low-lying corridors?')">🌊 Flood Assessment</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('Best morning hour for jogging or cycling')">🏃 Best Jogging Hour</button>
        <button class="quick-chip-btn" onclick="window.app.handleQuickPrompt('What if rainfall increases by 50%?')">🔮 Simulate +50% Rain</button>
      `;
    }
  }

  toggleFloatingChat(forceState) {
    const widget = document.getElementById('floatingChatWidget');
    if (!widget) return;
    if (typeof forceState === 'boolean') {
      if (forceState) widget.classList.add('active');
      else widget.classList.remove('active');
    } else {
      widget.classList.toggle('active');
    }
    if (widget.classList.contains('active')) {
      const input = document.getElementById('floatingChatInput');
      if (input) setTimeout(() => input.focus(), 150);
    }
  }

  handleFloatingQuickPrompt(q) {
    const input = document.getElementById('floatingChatInput');
    const widget = document.getElementById('floatingChatWidget');
    if (widget) widget.classList.add('active');
    if (input) {
      input.value = q;
      this.handleFloatingChatSubmit();
    }
  }

  async handleFloatingChatSubmit() {
    const input = document.getElementById('floatingChatInput');
    const msgBox = document.getElementById('floatingChatMessages');
    const q = input?.value.trim();
    if (!q || !msgBox) return;

    // User Message
    const userMsg = document.createElement('div');
    userMsg.className = 'chat-msg user';
    userMsg.innerHTML = `
      <div class="chat-avatar">👤</div>
      <div class="chat-bubble" style="font-size:12.5px;">${q}</div>
    `;
    msgBox.appendChild(userMsg);
    input.value = '';
    msgBox.scrollTop = msgBox.scrollHeight;

    // Assistant Placeholder
    const aiMsg = document.createElement('div');
    aiMsg.className = 'chat-msg assistant';
    aiMsg.innerHTML = `
      <div class="chat-avatar">🌦️</div>
      <div class="chat-bubble" style="font-size:12.5px;">
        <div class="typing-indicator">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      </div>
    `;
    msgBox.appendChild(aiMsg);
    msgBox.scrollTop = msgBox.scrollHeight;

    const bubble = aiMsg.querySelector('.chat-bubble');

    await this.aiChat.ask(
      q,
      (partial) => {
        bubble.innerHTML = this.formatMarkdown(partial);
        msgBox.scrollTop = msgBox.scrollHeight;
      },
      (complete) => {
        bubble.innerHTML = `
          ${this.formatMarkdown(complete)}
          <div style="margin-top:6px; display:flex; justify-content:flex-end;">
            <button onclick="window.app.speakLastMsg('${encodeURIComponent(complete)}')" style="background:none; border:1px solid var(--border-subtle); border-radius:4px; padding:2px 6px; font-size:10.5px; cursor:pointer; color:var(--accent-purple);">
              🔊 Listen
            </button>
          </div>
        `;
        msgBox.scrollTop = msgBox.scrollHeight;
      }
    );
  }

  updateFloatingPersonaMode(mode) {
    const chipRow = document.getElementById('floatingQuickChips');
    const input = document.getElementById('floatingChatInput');
    if (!chipRow) return;

    const locName = store.currentLocation?.name || 'Lucknow';

    if (mode === 'agri') {
      input.placeholder = `Ask crop advice for ${locName}...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Wheat crop irrigation advice')">🌾 Wheat Care</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Mustard pesticide timing')">🌱 Mustard</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Soil moisture status')">💧 Soil Moisture</button>
      `;
    } else if (mode === 'travel') {
      input.placeholder = `Ask highway safety for ${locName}...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Is highway travel safe tomorrow?')">🚗 Highway Safe</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Fog and visibility on expressway')">🌫️ Fog Status</button>
      `;
    } else if (mode === 'disaster') {
      input.placeholder = `Check severe alerts for ${locName}...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Severe storm warnings active')">🚨 Storm Warnings</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Flash flood hazard assessment')">🌊 Flood Hazard</button>
      `;
    } else if (mode === 'activity') {
      input.placeholder = `Find best activity hour in ${locName}...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Best jogging hour today')">🏃 Jogging</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Can I fly drones today?')">🚁 Drone Fly</button>
      `;
    } else if (mode === 'simulator') {
      input.placeholder = `Simulate weather shifts...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Simulate: +50% rain surge impact')">🌧️ +50% Rain</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Simulate: +4°C heatwave')">🌡️ +4°C Heat</button>
      `;
    } else {
      input.placeholder = `Ask WeatherSense AI...`;
      chipRow.innerHTML = `
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Rain forecast for next 24h')">🌧️ Rain 24h</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Show flood hazard index')">🌊 Flood Risk</button>
        <button class="quick-chip-btn" onclick="window.app.handleFloatingQuickPrompt('Best time for jogging today')">🏃 Jogging</button>
      `;
    }
  }

  formatMarkdown(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n•/g, '<br>•')
      .replace(/\n/g, '<br>');
  }

  renderBestTimeView() {
    const result = analyzeBestTimes(this.activeActivity);
    const container = document.getElementById('bestTimeTimeline');
    const summary = document.getElementById('bestTimeSummary');

    if (summary) {
      summary.innerHTML = `
        <strong>Top Recommended Window for ${result.activity.name}:</strong>
        <span style="color:#15803d; font-weight:700;"> ${result.bestWindow}</span>
      `;
    }

    if (container) {
      container.innerHTML = result.slots.slice(0, 14).map(s => `
        <div class="timeline-slot ${s.status}">
          <strong style="font-size:12px;">${s.timeLabel}</strong>
          <div>${s.temp}°</div>
          <div>💧 ${s.pop}%</div>
          <div style="font-size:10px; font-weight:700; text-transform:uppercase;">${s.statusLabel}</div>
        </div>
      `).join('');
    }
  }

  async handleRoutePlan() {
    const fromInput = document.getElementById('routeFromInput');
    const toInput = document.getElementById('routeToInput');
    const container = document.getElementById('routeWaypointsContainer');
    const routeSummary = document.getElementById('routeSummaryBadge');
    const planBtn = document.getElementById('planRouteBtn');

    const fromVal = fromInput?.value.trim() || 'Lucknow';
    const toVal = toInput?.value.trim() || 'Kanpur';

    if (!routeSummary || !container) return;

    // Loading State
    if (planBtn) {
      planBtn.disabled = true;
      planBtn.innerHTML = '<span>⚡ Analyzing Corridor Weather...</span>';
    }
    routeSummary.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--text-muted); padding:6px 0;">
        <span class="typing-dot" style="background:var(--accent-purple); width:8px; height:8px; border-radius:50%; display:inline-block;"></span>
        <span>Geocoding coordinates & computing waypoint atmospheric risks for <strong>${fromVal}</strong> → <strong>${toVal}</strong>...</span>
      </div>
    `;

    try {
      const result = await planRoute(fromVal, toVal);

      let riskColor = '#10b981';
      let riskBadgeClass = 'low';
      if (result.overallRisk.toLowerCase().includes('severe')) {
        riskColor = '#ef4444';
        riskBadgeClass = 'severe';
      } else if (result.overallRisk.toLowerCase().includes('high') || result.overallRisk.toLowerCase().includes('moderate to high')) {
        riskColor = '#f59e0b';
        riskBadgeClass = 'high';
      } else if (result.overallRisk.toLowerCase().includes('moderate')) {
        riskColor = '#3b82f6';
        riskBadgeClass = 'mod';
      }

      routeSummary.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <div>
            <div style="font-size:16px; font-weight:800; color:var(--text-primary);">
              🚗 ${result.from} → ${result.to}
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
              Corridor Driving Distance: <strong>${result.distance}</strong> · Estimated Transit: <strong>${result.duration}</strong>
            </div>
          </div>
          <span class="impact-badge ${riskBadgeClass}" style="font-size:12px; padding:6px 12px;">
            ${result.overallRisk}
          </span>
        </div>
        <div style="padding:10px 14px; background:var(--bg-card); border-radius:8px; border:1px solid var(--border-card); font-size:12.5px; line-height:1.5;">
          <strong>🎯 Departure Advisory:</strong> ${result.recommendation}
        </div>
      `;

      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; margin-top:16px;">
          <h4 style="font-size:14px; font-weight:700;">Corridor Waypoint Hazard Breakdown</h4>
          <span style="font-size:11px; color:var(--text-muted);">${result.waypoints.length} Checkpoints Interpolated</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${result.waypoints.map((wp, idx) => `
            <div class="route-waypoint-card" style="display:flex; justify-content:space-between; align-items:center; padding:14px 18px; background:var(--bg-card-subtle); border:1px solid var(--border-subtle); border-radius:12px; transition:all 0.2s;">
              <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:28px; height:28px; border-radius:50%; background:var(--accent-purple); color:white; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; flex-shrink:0;">
                  ${idx + 1}
                </div>
                <div>
                  <div style="font-size:13.5px; font-weight:700; color:var(--text-primary);">${wp.name}</div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                    Position: <strong>${wp.km}</strong> · Wind: ${wp.wind} · Humidity: ${wp.humidity}
                  </div>
                </div>
              </div>
              <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:3px;">
                <div style="display:flex; align-items:center; gap:6px;">
                  <span style="font-size:14px;">${wp.condition}</span>
                  <strong style="font-size:14px; color:var(--text-primary);">${store.formatTemp(wp.tempRaw)}</strong>
                </div>
                <span class="impact-badge ${wp.rainRisk >= 70 ? 'severe' : (wp.rainRisk >= 45 ? 'high' : 'low')}" style="font-size:10.5px; padding:2px 8px;">
                  ${wp.roadStatus}
                </span>
                <span style="font-size:10px; color:var(--text-muted);">Rain Risk: ${wp.rainRisk}%</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } catch (err) {
      console.error('Route analysis error:', err);
      routeSummary.innerHTML = `
        <div style="color:#ef4444; font-size:13px; padding:8px;">
          ⚠️ Unable to analyze route for <strong>"${fromVal}"</strong> and <strong>"${toVal}"</strong>. Please check city spelling or internet connection.
        </div>
      `;
    } finally {
      if (planBtn) {
        planBtn.disabled = false;
        planBtn.innerHTML = 'Analyze Route';
      }
    }
  }

  setQuickRoute(fromCity, toCity) {
    const fromInput = document.getElementById('routeFromInput');
    const toInput = document.getElementById('routeToInput');
    if (fromInput) fromInput.value = fromCity;
    if (toInput) toInput.value = toCity;
    this.handleRoutePlan();
  }

  updateDefaultLocationBadge() {
    const badge = document.getElementById('settingsCurrentDefaultBadge');
    if (badge && store.currentLocation) {
      const loc = store.currentLocation;
      badge.textContent = `${loc.name}${loc.admin1 ? `, ${loc.admin1}` : ''}`;
    }
  }

  async setDefaultCity(name, admin1, country, lat, lon) {
    const locObj = {
      name,
      admin1: admin1 || '',
      country: country || '',
      latitude: lat,
      longitude: lon
    };
    await store.setDefaultLocation(locObj);
    this.updateDefaultLocationBadge();
    const dropdown = document.getElementById('settingsLocationDropdown');
    if (dropdown) dropdown.style.display = 'none';
    const input = document.getElementById('settingsLocationSearchInput');
    if (input) input.value = '';

    const toast = document.getElementById('settingsSavedToast');
    if (toast) {
      toast.textContent = `✅ Default location updated to ${name}!`;
      toast.style.display = 'inline';
      setTimeout(() => { toast.style.display = 'none'; }, 3500);
    }
  }

  openWhyScoreModal() {
    const impact = calculateWeatherImpact(store.weatherData);
    const b = impact.breakdown;

    this.modalTitle.textContent = 'Weather Impact Score Breakdown';
    this.modalSubtitle.textContent = `Calculated Composite Score: ${impact.score}/100 (${impact.category})`;

    this.modalBody.innerHTML = `
      <div style="margin-bottom:18px;">
        <p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">
          ${impact.summaryText}
        </p>
      </div>

      <div style="display:flex; flex-direction:column; gap:12px;">
        <div style="background:var(--bg-card-subtle); padding:12px; border-radius:8px; border:1px solid var(--border-subtle);">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
            <span>🌧️ Precipitation & Inflow</span>
            <span style="color:#3b82f6;">${b.rain.score}/100 (${b.rain.level})</span>
          </div>
          <p style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Current precipitation rate combined with 6-hour probability forecast.</p>
        </div>

        <div style="background:var(--bg-card-subtle); padding:12px; border-radius:8px; border:1px solid var(--border-subtle);">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
            <span>🌊 Soil Moisture & Flood Vulnerability</span>
            <span style="color:#ef4444;">${b.flood.score}/100 (${b.flood.level})</span>
          </div>
          <p style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Calculates stormwater runoff capacity, water accumulation, and drainage saturation.</p>
        </div>

        <div style="background:var(--bg-card-subtle); padding:12px; border-radius:8px; border:1px solid var(--border-subtle);">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
            <span>💨 Wind Gust & Structural Hazard</span>
            <span style="color:#f59e0b;">${b.wind.score}/100 (${b.wind.level})</span>
          </div>
          <p style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Sustained wind speeds and maximum gusts for commuter and building safety.</p>
        </div>

        <div style="background:var(--bg-card-subtle); padding:12px; border-radius:8px; border:1px solid var(--border-subtle);">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
            <span>🌡️ Thermal Comfort / Heat Stress</span>
            <span style="color:#10b981;">${b.heat.score}/100 (${b.heat.level})</span>
          </div>
          <p style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Heat index and humidity impact on outdoor physical activity.</p>
        </div>
      </div>
    `;

    this.modalOverlay.classList.add('active');
  }

  openAlertModal(alertId) {
    const impact = calculateWeatherImpact(store.weatherData);
    const alertItem = impact.alerts.find(a => a.id === alertId) || impact.alerts[0];

    this.modalTitle.textContent = alertItem.title;
    this.modalSubtitle.textContent = `Priority: ${alertItem.priority} · Affected Regions: ${alertItem.regions}`;

    this.modalBody.innerHTML = `
      <div style="background:#fee2e2; border-left:4px solid #b91c1c; padding:14px; border-radius:6px; margin-bottom:16px;">
        <strong style="color:#991b1b; font-size:13px;">Active Meteorological Hazard</strong>
        <p style="color:#7f1d1d; font-size:12px; margin-top:4px;">${alertItem.description}</p>
      </div>

      <h4 style="font-size:14px; margin-bottom:8px;">Safety Instructions</h4>
      <ul style="font-size:12.5px; color:var(--text-secondary); padding-left:20px; line-height:1.6;">
        <li>Avoid driving through waterlogged underpasses or submerged roads.</li>
        <li>Keep emergency power banks charged and flashlights ready.</li>
        <li>Secure outdoor furniture and loose rooftop items.</li>
        <li>Call local municipal disaster hotline for urgent rescue or drainage issues.</li>
      </ul>
    `;

    this.modalOverlay.classList.add('active');
  }

  closeModal() {
    this.modalOverlay.classList.remove('active');
  }
}

// Global App Instance
window.app = new WeatherApp();
document.addEventListener('DOMContentLoaded', () => window.app.init());
