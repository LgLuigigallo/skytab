    (() => {
      "use strict";

      const STORAGE_KEY = "skytab.settings.v1";
      const OPENSKY_ENDPOINT = "https://opensky-network.org/api/states/all";
      const AIRPLANES_LIVE_ENDPOINT = "https://api.airplanes.live/v2/point";
      const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";
      const NOMINATIM_REVERSE_ENDPOINT = "https://nominatim.openstreetmap.org/reverse";
      const DEFAULT_CORS_PROXY = "https://api.allorigins.win/raw?url=";
      const FALLBACK_CORS_PROXIES = [
        "https://api.allorigins.win/raw?url=",
        "https://corsproxy.org/?"
      ];
      const EARTH_RADIUS_KM = 6371.0088;
      const MAX_FLIGHT_ROWS = 8;

      const DEFAULT_SETTINGS = {
        locationName: "Roma",
        lat: 41.902782,
        lon: 12.496366,
        radiusKm: 35,
        refreshSec: 60,
        visibleFlights: 6,
        theme: "dark",
        kioskMode: false,
        openskyClientId: "",
        openskyClientSecret: "",
        corsProxyUrl: DEFAULT_CORS_PROXY
      };

      const FIELD_SPECS = [
        { key: "time", chars: 5, align: "center" },
        { key: "flight", chars: 12, align: "left", raw: true },
        { key: "airline", chars: 16, align: "left" },
        { key: "departure", chars: 4, align: "center" },
        { key: "arrival", chars: 4, align: "center" }
      ];

      const COUNTRY_ALIAS = new Map([
        ["Italy", "Italy"],
        ["United States", "USA"],
        ["United Kingdom", "UK"],
        ["Germany", "Germany"],
        ["France", "France"],
        ["Spain", "Spain"],
        ["Switzerland", "Switzerland"],
        ["Netherlands", "Netherlands"],
        ["Belgium", "Belgium"],
        ["Austria", "Austria"],
        ["Greece", "Greece"],
        ["Ireland", "Ireland"],
        ["Portugal", "Portugal"],
        ["Türkiye", "Turkey"],
        ["Turkey", "Turkey"]
      ]);

      const COUNTRY_CODES = new Map([
        ["Albania", "AL"],
        ["Austria", "AT"],
        ["Belgium", "BE"],
        ["Bulgaria", "BG"],
        ["Canada", "CA"],
        ["Croatia", "HR"],
        ["Cyprus", "CY"],
        ["Czech Republic", "CZ"],
        ["Denmark", "DK"],
        ["Estonia", "EE"],
        ["Finland", "FI"],
        ["France", "FR"],
        ["Germany", "DE"],
        ["Greece", "GR"],
        ["Hungary", "HU"],
        ["Iceland", "IS"],
        ["Ireland", "IE"],
        ["Italy", "IT"],
        ["Latvia", "LV"],
        ["Lithuania", "LT"],
        ["Luxembourg", "LU"],
        ["Malta", "MT"],
        ["Netherlands", "NL"],
        ["Norway", "NO"],
        ["Poland", "PL"],
        ["Portugal", "PT"],
        ["Romania", "RO"],
        ["Serbia", "RS"],
        ["Slovakia", "SK"],
        ["Slovenia", "SI"],
        ["Spain", "ES"],
        ["Sweden", "SE"],
        ["Switzerland", "CH"],
        ["Türkiye", "TR"],
        ["Turkey", "TR"],
        ["Ukraine", "UA"],
        ["United Kingdom", "GB"],
        ["United States", "US"]
      ]);

      const AIRLINE_ALIAS = new Map([
        ["AAL", "AMERICAN"],
        ["ACA", "AIR CANADA"],
        ["AFR", "AIR FRANCE"],
        ["AEE", "AEGEAN"],
        ["ANA", "ALL NIPPON"],
        ["AUA", "AUSTRIAN"],
        ["BAW", "BRITISH AIR"],
        ["BCS", "DHL"],
        ["BEL", "BRUSSELS"],
        ["CLH", "LUFTHANSA CITY"],
        ["CPA", "CATHAY"],
        ["DAL", "DELTA"],
        ["DLH", "LUFTHANSA"],
        ["EIN", "AER LINGUS"],
        ["EJU", "EASYJET EUROPE"],
        ["ENT", "ENTER AIR"],
        ["ETD", "ETIHAD"],
        ["EZY", "EASYJET"],
        ["EWG", "EUROWINGS"],
        ["FIN", "FINNAIR"],
        ["HVN", "VIETNAM AIR"],
        ["IBE", "IBERIA"],
        ["ISS", "NEOS"],
        ["ITY", "ITA AIRWAYS"],
        ["JAL", "JAPAN AIR"],
        ["JBU", "JETBLUE"],
        ["KAL", "KOREAN AIR"],
        ["KLM", "KLM"],
        ["LOT", "LOT"],
        ["MSR", "EGYPTAIR"],
        ["QTR", "QATAR"],
        ["RAM", "ROYAL AIR MAROC"],
        ["RYR", "RYANAIR"],
        ["SAS", "SAS"],
        ["SIA", "SINGAPORE"],
        ["SWA", "SOUTHWEST"],
        ["SWR", "SWISS"],
        ["TAP", "TAP"],
        ["THY", "TURKISH"],
        ["TRA", "TRANSAVIA"],
        ["TUI", "TUI"],
        ["TVS", "SMARTWINGS"],
        ["UAE", "EMIRATES"],
        ["UAL", "UNITED"],
        ["VOE", "VOLOTEA"],
        ["VLG", "VUELING"],
        ["WMT", "WIZZ AIR MALTA"],
        ["WUK", "WIZZ AIR UK"],
        ["WZZ", "WIZZ AIR"]
      ]);

      const AIRLINE_COUNTRY_CODES = new Map([
        ["AAL", "US"],
        ["ACA", "CA"],
        ["AFR", "FR"],
        ["AEE", "GR"],
        ["ANA", "JP"],
        ["AUA", "AT"],
        ["BAW", "GB"],
        ["BCS", "DE"],
        ["BEL", "BE"],
        ["DAL", "US"],
        ["DLH", "DE"],
        ["EIN", "IE"],
        ["EJU", "AT"],
        ["EZY", "GB"],
        ["EWG", "DE"],
        ["FIN", "FI"],
        ["IBE", "ES"],
        ["ISS", "IT"],
        ["ITY", "IT"],
        ["JAL", "JP"],
        ["JBU", "US"],
        ["KAL", "KR"],
        ["KLM", "NL"],
        ["LOT", "PL"],
        ["QTR", "QA"],
        ["RYR", "IE"],
        ["SAS", "DK"],
        ["SIA", "SG"],
        ["SWR", "CH"],
        ["TAP", "PT"],
        ["THY", "TR"],
        ["UAE", "AE"],
        ["UAL", "US"],
        ["VOE", "ES"],
        ["VLG", "ES"],
        ["WMT", "MT"],
        ["WUK", "GB"],
        ["WZZ", "HU"]
      ]);

      const FAMOUS_AIRLINE_CODES = new Set([
        "AAL", "ACA", "AFR", "AEE", "ANA", "AUA", "BAW", "DAL", "DLH",
        "EIN", "EJU", "EZY", "EWG", "FIN", "IBE", "ITY", "JAL", "JBU",
        "KAL", "KLM", "LOT", "QTR", "RYR", "SAS", "SIA", "SWA", "SWR",
        "TAP", "THY", "UAE", "UAL", "VOE", "VLG", "WMT", "WUK", "WZZ"
      ]);

      const AIRPORTS = {
        FCO: [41.8003, 12.2389], CIA: [41.7994, 12.5949], LIN: [45.4451, 9.2767],
        MXP: [45.6306, 8.7281], BGY: [45.6739, 9.7042], VCE: [45.5053, 12.3519],
        BLQ: [44.5354, 11.2887], NAP: [40.8845, 14.2908], PMO: [38.1759, 13.0910],
        CTA: [37.4668, 15.0664], CAG: [39.2515, 9.0543], FLR: [43.8100, 11.2051],
        PSA: [43.6839, 10.3927], BRI: [41.1389, 16.7606], TRN: [45.2008, 7.6496],
        VRN: [45.3957, 10.8885], GOA: [44.4133, 8.8375], OLB: [40.8987, 9.5176],
        LHR: [51.4700, -0.4543], LGW: [51.1537, -0.1821], STN: [51.8850, 0.2350],
        LTN: [51.8747, -0.3683], MAN: [53.3650, -2.2722], DUB: [53.4213, -6.2701],
        AMS: [52.3105, 4.7683], BRU: [50.9014, 4.4844], CRL: [50.4592, 4.4538],
        CDG: [49.0097, 2.5479], ORY: [48.7233, 2.3794], NTE: [47.1532, -1.6107],
        NCE: [43.6653, 7.2150], MRS: [43.4393, 5.2214],
        TLS: [43.6291, 1.3638], FRA: [50.0379, 8.5622], MUC: [48.3538, 11.7861],
        DUS: [51.2895, 6.7668], BER: [52.3667, 13.5033], ZRH: [47.4581, 8.5555],
        GVA: [46.2381, 6.1089], VIE: [48.1103, 16.5697], MAD: [40.4983, -3.5676],
        BCN: [41.2974, 2.0833], AGP: [36.6749, -4.4991], PMI: [39.5517, 2.7388],
        VLC: [39.4893, -0.4816], SVQ: [37.4180, -5.8931], TFS: [28.0445, -16.5725],
        TFN: [28.4827, -16.3415], LPA: [27.9319, -15.3866], FUE: [28.4527, -13.8638],
        ACE: [28.9455, -13.6052], LIS: [38.7742, -9.1342], OPO: [41.2481, -8.6814],
        ATH: [37.9364, 23.9445], SKG: [40.5197, 22.9709], HER: [35.3397, 25.1803],
        IST: [41.2753, 28.7519], SAW: [40.8986, 29.3092], DXB: [25.2532, 55.3657],
        DOH: [25.2731, 51.6081], JFK: [40.6413, -73.7781], EWR: [40.6895, -74.1745],
        BOS: [42.3656, -71.0096], ATL: [33.6407, -84.4277], ORD: [41.9742, -87.9073],
        LAX: [33.9416, -118.4085], SFO: [37.6213, -122.3790], DFW: [32.8998, -97.0403],
        SEA: [47.4502, -122.3088], IAD: [38.9531, -77.4565], MIA: [25.7959, -80.2870],
        PHL: [39.8744, -75.2424], CLT: [35.2144, -80.9473], DTW: [42.2162, -83.3554],
        YYZ: [43.6777, -79.6248],
        CPH: [55.6180, 12.6560], ARN: [59.6498, 17.9238], OSL: [60.1976, 11.1004],
        HEL: [60.3172, 24.9633], WAW: [52.1657, 20.9671], PRG: [50.1008, 14.2632],
        BUD: [47.4298, 19.2611], OTP: [44.5711, 26.0850], MLA: [35.8575, 14.4775],
        TIA: [41.4147, 19.7206], BEG: [44.8184, 20.3091]
      };

      const ROUTE_HINTS = parseRouteHints([
        "ITY:FCO-LIN,FCO-MXP,FCO-CTA,FCO-PMO,FCO-CAG,FCO-BRI,FCO-NAP,FCO-TRN,FCO-VCE,FCO-CDG,FCO-AMS,FCO-MAD,FCO-BCN,FCO-JFK,FCO-BOS,FCO-MIA,FCO-LAX",
        "RYR:FCO-STN,FCO-DUB,FCO-MAD,FCO-BCN,FCO-PMI,FCO-TFS,FCO-LPA,FCO-ACE,FCO-FUE,CIA-STN,CIA-BGY,CIA-MAD,CIA-DUB,CIA-CRL",
        "WZZ:FCO-BUD,FCO-WAW,FCO-OTP,FCO-TIA,FCO-BEG,FCO-LTN",
        "WMT:FCO-TFS,FCO-MAD,FCO-BCN,FCO-BUD,FCO-WAW,FCO-OTP,FCO-TIA",
        "WUK:FCO-LTN,FCO-LGW",
        "EZY:FCO-LGW,FCO-LTN,FCO-CDG,FCO-ORY,FCO-BER,FCO-AMS,FCO-NCE",
        "EJU:FCO-LGW,FCO-CDG,FCO-ORY,FCO-BER,FCO-AMS,FCO-NCE",
        "VLG:FCO-BCN,FCO-ORY,FCO-PMI,FCO-AGP,FCO-VLC,FCO-SVQ",
        "VOE:FCO-NTE,FCO-PMO,FCO-CTA,FCO-OLB,FCO-TFS",
        "BAW:FCO-LHR,FCO-LGW", "AFR:FCO-CDG", "KLM:FCO-AMS", "DLH:FCO-FRA,FCO-MUC",
        "SWR:FCO-ZRH,FCO-GVA", "AUA:FCO-VIE", "EIN:FCO-DUB", "IBE:FCO-MAD",
        "TAP:FCO-LIS,FCO-OPO", "THY:FCO-IST,FCO-SAW", "UAE:FCO-DXB", "QTR:FCO-DOH",
        "AAL:FCO-JFK,FCO-ORD,FCO-DFW,FCO-PHL,FCO-CLT,FCO-MIA", "DAL:FCO-JFK,FCO-ATL,FCO-BOS,FCO-DTW",
        "UAL:FCO-EWR,FCO-IAD,FCO-ORD,FCO-SFO", "ACA:FCO-YYZ", "SAS:FCO-CPH,FCO-ARN,FCO-OSL",
        "FIN:FCO-HEL", "AEE:FCO-ATH,FCO-SKG,ATH-HER", "LOT:FCO-WAW", "EWG:FCO-DUS,FCO-BER",
        "SIA:FCO-CPH", "JAL:FCO-LHR", "ANA:FCO-FRA", "KAL:FCO-CDG"
      ]);

      const els = {
        body: document.body,
        placeLabel: document.getElementById("placeLabel"),
        clockTime: document.getElementById("clockTime"),
        clockDate: document.getElementById("clockDate"),
        flightRows: document.getElementById("flightRows"),
        flightCountLabel: document.getElementById("flightCountLabel"),
        apiStatusLabel: document.getElementById("apiStatusLabel"),
        radiusLabel: document.getElementById("radiusLabel"),
        loadingLed: document.getElementById("loadingLed"),
        refreshLabel: document.getElementById("refreshLabel"),
        flightRefreshButton: document.getElementById("flightRefreshButton"),
        apiRefreshButton: document.getElementById("apiRefreshButton"),
        settingsButton: document.getElementById("settingsButton"),
        settingsModal: document.getElementById("settingsModal"),
        closeSettingsButton: document.getElementById("closeSettingsButton"),
        cancelSettingsButton: document.getElementById("cancelSettingsButton"),
        saveSettingsButton: document.getElementById("saveSettingsButton"),
        searchButton: document.getElementById("searchButton"),
        settingsForm: document.getElementById("settingsForm"),
        locationInput: document.getElementById("locationInput"),
        latInput: document.getElementById("latInput"),
        lonInput: document.getElementById("lonInput"),
        radiusInput: document.getElementById("radiusInput"),
        refreshInput: document.getElementById("refreshInput"),
        visibleFlightsInput: document.getElementById("visibleFlightsInput"),
        openskyClientIdInput: document.getElementById("openskyClientIdInput"),
        openskyClientSecretInput: document.getElementById("openskyClientSecretInput"),
        corsProxyInput: document.getElementById("corsProxyInput"),
        credentialsFileInput: document.getElementById("credentialsFileInput"),
        importCredentialsButton: document.getElementById("importCredentialsButton"),
        deviceLocationButton: document.getElementById("deviceLocationButton"),
        testApiButton: document.getElementById("testApiButton"),
        clearCredentialsButton: document.getElementById("clearCredentialsButton"),
        kioskInput: document.getElementById("kioskInput"),
        fullscreenButton: document.getElementById("fullscreenButton"),
        geocodeFeedback: document.getElementById("geocodeFeedback"),
        apiFeedback: document.getElementById("apiFeedback"),
        toast: document.getElementById("toast")
      };

      const app = {
        settings: loadSettings(),
        rowEls: [],
        refreshTimer: null,
        clockTimer: null,
        toastTimer: null,
        resizeTimer: null,
        lastFlights: [],
        refreshInProgress: false
      };

      init();

      function init() {
        applyTheme(app.settings.theme);
        applyKioskMode(app.settings.kioskMode);
        buildBoard();
        bindEvents();
        syncSettingsForm();
        updateStaticLabels();
        startClock();
        renderFlights([]);
        startFlightLoop(true);
      }

      function loadSettings() {
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
          return sanitizeSettings({ ...DEFAULT_SETTINGS, ...saved });
        } catch {
          return { ...DEFAULT_SETTINGS };
        }
      }

      function sanitizeSettings(settings) {
        const lat = toFiniteNumber(settings.lat, DEFAULT_SETTINGS.lat);
        const lon = toFiniteNumber(settings.lon, DEFAULT_SETTINGS.lon);
        const radiusKm = clamp(toFiniteNumber(settings.radiusKm, DEFAULT_SETTINGS.radiusKm), 1, 250);
        const refreshSec = [30, 60, 120, 300].includes(Number(settings.refreshSec))
          ? Number(settings.refreshSec)
          : DEFAULT_SETTINGS.refreshSec;
        const visibleFlights = clamp(
          Math.round(toFiniteNumber(settings.visibleFlights, DEFAULT_SETTINGS.visibleFlights)),
          1,
          MAX_FLIGHT_ROWS
        );

        return {
          locationName: String(settings.locationName || DEFAULT_SETTINGS.locationName).trim() || DEFAULT_SETTINGS.locationName,
          lat: clamp(lat, -90, 90),
          lon: clamp(lon, -180, 180),
          radiusKm,
          refreshSec,
          visibleFlights,
          theme: ["dark", "light", "amber"].includes(settings.theme) ? settings.theme : DEFAULT_SETTINGS.theme,
          kioskMode: Boolean(settings.kioskMode),
          openskyClientId: String(settings.openskyClientId || settings.clientId || settings.openskyUser || ""),
          openskyClientSecret: String(settings.openskyClientSecret || settings.clientSecret || settings.openskyPass || ""),
          corsProxyUrl: sanitizeCorsProxyUrl(settings.corsProxyUrl || DEFAULT_SETTINGS.corsProxyUrl)
        };
      }

      function saveSettings() {
        app.settings = sanitizeSettings(app.settings);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(app.settings));
        applyTheme(app.settings.theme);
        applyKioskMode(app.settings.kioskMode);
        updateStaticLabels();
        ensureBoardShape();
      }

      function bindEvents() {
        els.settingsButton.addEventListener("click", openSettings);
        els.flightRefreshButton.addEventListener("click", () => startFlightLoop(true));
        els.apiRefreshButton.addEventListener("click", () => testOpenSkyApi({ fromTopbar: true }));
        els.closeSettingsButton.addEventListener("click", closeSettings);
        els.cancelSettingsButton.addEventListener("click", closeSettings);
        els.saveSettingsButton.addEventListener("click", () => {
          readSettingsForm();
          saveSettings();
          renderFlights(app.lastFlights);
          startFlightLoop(true);
          closeSettings();
          showToast("Settings saved");
        });

        els.searchButton.addEventListener("click", searchLocation);
        els.deviceLocationButton.addEventListener("click", useDeviceLocation);
        els.importCredentialsButton.addEventListener("click", () => els.credentialsFileInput.click());
        els.credentialsFileInput.addEventListener("change", importCredentialsFile);
        els.testApiButton.addEventListener("click", () => testOpenSkyApi({ fromTopbar: false }));
        els.clearCredentialsButton.addEventListener("click", clearCredentials);
        els.fullscreenButton.addEventListener("click", toggleFullscreen);
        els.kioskInput.addEventListener("change", () => {
          readSettingsForm();
          saveSettings();
        });

        els.locationInput.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            searchLocation();
          }
        });

        els.settingsForm.addEventListener("change", (event) => {
          if (event.target.name === "theme") {
            readSettingsForm();
            saveSettings();
          }
        });

        els.settingsModal.addEventListener("click", (event) => {
          if (event.target === els.settingsModal) closeSettings();
        });

        document.addEventListener("keydown", (event) => {
          if (event.key === "Escape" && !els.settingsModal.hidden) closeSettings();
          if ((event.key === "f" || event.key === "F") && event.altKey) toggleFullscreen();
        });

        document.addEventListener("fullscreenchange", updateFullscreenButton);
        window.addEventListener("resize", scheduleResponsiveBoardUpdate);
        window.addEventListener("orientationchange", scheduleResponsiveBoardUpdate);
        window.addEventListener("online", () => startFlightLoop(true));
      }

      function openSettings() {
        syncSettingsForm();
        setFeedback("");
        setApiFeedback("");
        els.settingsModal.hidden = false;
        window.setTimeout(() => els.locationInput.focus(), 0);
      }

      function closeSettings() {
        els.settingsModal.hidden = true;
      }

      function syncSettingsForm() {
        els.locationInput.value = app.settings.locationName;
        els.latInput.value = roundCoord(app.settings.lat);
        els.lonInput.value = roundCoord(app.settings.lon);
        els.radiusInput.value = Math.round(app.settings.radiusKm);
        els.refreshInput.value = String(app.settings.refreshSec);
        els.visibleFlightsInput.value = String(app.settings.visibleFlights);
        els.openskyClientIdInput.value = app.settings.openskyClientId;
        els.openskyClientSecretInput.value = app.settings.openskyClientSecret;
        els.corsProxyInput.value = app.settings.corsProxyUrl;
        els.kioskInput.checked = app.settings.kioskMode;

        document.querySelectorAll("input[name='theme']").forEach((radio) => {
          radio.checked = radio.value === app.settings.theme;
        });

        updateFullscreenButton();
      }

      function readSettingsForm() {
        const themeInput = document.querySelector("input[name='theme']:checked");
        app.settings = sanitizeSettings({
          ...app.settings,
          locationName: els.locationInput.value.trim() || app.settings.locationName,
          lat: els.latInput.value,
          lon: els.lonInput.value,
          radiusKm: els.radiusInput.value,
          refreshSec: els.refreshInput.value,
          visibleFlights: els.visibleFlightsInput.value,
          openskyClientId: els.openskyClientIdInput.value.trim(),
          openskyClientSecret: els.openskyClientSecretInput.value,
          corsProxyUrl: els.corsProxyInput.value.trim(),
          theme: themeInput ? themeInput.value : app.settings.theme,
          kioskMode: els.kioskInput.checked
        });
        syncSettingsForm();
      }

      async function importCredentialsFile() {
        const file = els.credentialsFileInput.files && els.credentialsFileInput.files[0];
        if (!file) return;

        try {
          const credentials = JSON.parse(await file.text());
          const clientId =
            credentials.clientId ||
            credentials.client_id ||
            credentials.OPENSKY_CLIENT_ID ||
            credentials.openskyClientId;
          const clientSecret =
            credentials.clientSecret ||
            credentials.client_secret ||
            credentials.OPENSKY_CLIENT_SECRET ||
            credentials.openskyClientSecret;

          if (!clientId || !clientSecret) {
            setApiFeedback("JSON missing clientId/clientSecret", "error");
            return;
          }

          app.openskyToken = "";
          app.openskyTokenExpiresAt = 0;
          app.settings.openskyClientId = String(clientId);
          app.settings.openskyClientSecret = String(clientSecret);
          saveSettings();
          syncSettingsForm();
          setApiFeedback("Credentials imported", "ok");
          showToast("OpenSky credentials imported");
        } catch (error) {
          setApiFeedback("Invalid credentials JSON", "error");
          console.warn("Credentials import failed", error);
        } finally {
          els.credentialsFileInput.value = "";
        }
      }

      function clearCredentials() {
        app.settings.openskyClientId = "";
        app.settings.openskyClientSecret = "";
        saveSettings();
        syncSettingsForm();
        setApiFeedback("Credentials cleared", "ok");
        updateApiStatus("API ANON");
      }

      async function searchLocation() {
        const query = els.locationInput.value.trim();
        if (!query) {
          setFeedback("Enter a location", "error");
          return;
        }

        setFeedback("Searching...");
        els.searchButton.disabled = true;

        try {
          const params = new URLSearchParams({
            format: "json",
            q: query,
            limit: "1",
            addressdetails: "1",
            "accept-language": "it"
          });

          const response = await fetch(`${NOMINATIM_ENDPOINT}?${params.toString()}`, {
            headers: { "Accept": "application/json" }
          });

          if (!response.ok) {
            throw new Error(`Nominatim ${response.status}`);
          }

          const results = await response.json();
          if (!Array.isArray(results) || results.length === 0) {
            setFeedback("Location not found", "error");
            return;
          }

          const place = results[0];
          const lat = Number(place.lat);
          const lon = Number(place.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            setFeedback("Invalid coordinates", "error");
            return;
          }

          app.settings.locationName = compactPlaceName(place, query);
          app.settings.lat = lat;
          app.settings.lon = lon;
          readSettingsForm();
          app.settings.locationName = compactPlaceName(place, query);
          app.settings.lat = lat;
          app.settings.lon = lon;
          saveSettings();
          syncSettingsForm();
          startFlightLoop(true);
          setFeedback(`Found: ${app.settings.locationName}`, "ok");
        } catch (error) {
          setFeedback("Geocoding unavailable", "error");
          console.warn("Geocoding unavailable", error);
        } finally {
          els.searchButton.disabled = false;
        }
      }

      async function useDeviceLocation() {
        if (!navigator.geolocation) {
          setFeedback("Device position unavailable", "error");
          return;
        }

        readSettingsForm();
        setFeedback("Requesting device position...");
        els.deviceLocationButton.disabled = true;

        try {
          const position = await getDevicePosition();
          const lat = Number(position.coords.latitude);
          const lon = Number(position.coords.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            setFeedback("Invalid device coordinates", "error");
            return;
          }

          let locationName = "Current position";
          try {
            locationName = await reverseGeocodePlace(lat, lon) || locationName;
          } catch (reverseError) {
            console.warn("Reverse geocoding unavailable", reverseError);
          }

          app.settings = sanitizeSettings({
            ...app.settings,
            locationName,
            lat,
            lon
          });
          saveSettings();
          syncSettingsForm();
          startFlightLoop(true);
          setFeedback(`Using: ${app.settings.locationName}`, "ok");
          showToast("Device position loaded");
        } catch (error) {
          setFeedback(geolocationErrorMessage(error), "error");
          console.warn("Device geolocation failed", error);
        } finally {
          els.deviceLocationButton.disabled = false;
        }
      }

      function getDevicePosition() {
        return new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 60000
          });
        });
      }

      async function reverseGeocodePlace(lat, lon) {
        const params = new URLSearchParams({
          format: "json",
          lat: String(lat),
          lon: String(lon),
          zoom: "10",
          addressdetails: "1",
          "accept-language": "en"
        });
        const response = await fetch(`${NOMINATIM_REVERSE_ENDPOINT}?${params.toString()}`, {
          headers: { "Accept": "application/json" }
        });
        if (!response.ok) throw new Error(`Nominatim reverse ${response.status}`);

        const place = await response.json();
        return compactPlaceName(place, "Current position");
      }

      function geolocationErrorMessage(error) {
        if (error && error.code === 1) return "Position permission denied";
        if (error && error.code === 2) return "Device position unavailable";
        if (error && error.code === 3) return "Position request timed out";
        return "Device position unavailable";
      }

      function compactPlaceName(place, fallback) {
        const address = place.address || {};
        return (
          address.city ||
          address.town ||
          address.village ||
          address.municipality ||
          address.county ||
          String(place.display_name || fallback).split(",")[0] ||
          fallback
        ).trim();
      }

      function setFeedback(message, type = "") {
        els.geocodeFeedback.textContent = message;
        els.geocodeFeedback.classList.toggle("is-ok", type === "ok");
        els.geocodeFeedback.classList.toggle("is-error", type === "error");
      }

      function setApiFeedback(message, type = "") {
        els.apiFeedback.textContent = message;
        els.apiFeedback.classList.toggle("is-ok", type === "ok");
        els.apiFeedback.classList.toggle("is-error", type === "error");
      }

      function applyTheme(theme) {
        els.body.dataset.theme = theme;
      }

      function applyKioskMode(isEnabled) {
        els.body.dataset.kiosk = String(Boolean(isEnabled));
      }

      function updateApiStatus(message, isError = false) {
        els.apiStatusLabel.textContent = message;
        els.loadingLed.classList.toggle("is-error", isError);
      }

      async function toggleFullscreen() {
        try {
          if (document.fullscreenElement) {
            await document.exitFullscreen();
          } else {
            await document.documentElement.requestFullscreen();
          }
          updateFullscreenButton();
        } catch (error) {
          showToast("Fullscreen unavailable");
          console.warn("Fullscreen unavailable", error);
        }
      }

      function updateFullscreenButton() {
        els.fullscreenButton.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
      }

      function updateStaticLabels() {
        const place = normalizeBoardText(app.settings.locationName);
        els.placeLabel.textContent = app.settings.kioskMode
          ? place
          : `${place} / ${roundCoord(app.settings.lat)}, ${roundCoord(app.settings.lon)}`;
        els.radiusLabel.textContent = `RANGE ${Math.round(app.settings.radiusKm)} KM`;
      }

      function startClock() {
        window.clearTimeout(app.clockTimer);

        const tick = () => {
          const now = new Date();
          els.clockTime.textContent = new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
          }).format(now);
          els.clockTime.dateTime = now.toISOString();

          els.clockDate.textContent = new Intl.DateTimeFormat("en-GB", {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric"
          }).format(now);

          // Align the next update with the second boundary to avoid visible drift.
          const delay = 1000 - now.getMilliseconds() + 18;
          app.clockTimer = window.setTimeout(tick, delay);
        };

        tick();
      }

      function buildBoard(rowLimit = getEffectiveFlightLimit()) {
        els.flightRows.innerHTML = "";
        els.flightRows.style.setProperty("--row-count", rowLimit);
        app.rowEls = [];

        for (let rowIndex = 0; rowIndex < rowLimit; rowIndex += 1) {
          const rowEl = document.createElement("div");
          rowEl.className = "flight-row is-empty";
          rowEl.dataset.index = String(rowIndex);
          rowEl.cellsByField = new Map();

          FIELD_SPECS.forEach((spec) => {
            const fieldEl = document.createElement("div");
            fieldEl.className = `flap-field flap-field-${spec.key}`;
            fieldEl.style.setProperty("--chars", spec.chars);
            fieldEl.setAttribute("aria-label", spec.key);

            const chars = [];
            for (let i = 0; i < spec.chars; i += 1) {
              const charEl = document.createElement("span");
              charEl.className = "flap-char";
              charEl.dataset.char = " ";
              const span = document.createElement("span");
              span.className = "char-new";
              span.textContent = "\u00a0";
              charEl.appendChild(span);
              fieldEl.appendChild(charEl);
              chars.push(charEl);
            }

            rowEl.cellsByField.set(spec.key, chars);
            rowEl.appendChild(fieldEl);
          });

          els.flightRows.appendChild(rowEl);
          app.rowEls.push(rowEl);
        }
      }

      function ensureBoardShape() {
        const rowLimit = getEffectiveFlightLimit();
        els.flightRows.style.setProperty("--row-count", rowLimit);
        if (app.rowEls.length !== rowLimit) buildBoard(rowLimit);
        return rowLimit;
      }

      function getConfiguredFlightLimit() {
        return clamp(
          Math.round(toFiniteNumber(app.settings.visibleFlights, DEFAULT_SETTINGS.visibleFlights)),
          1,
          MAX_FLIGHT_ROWS
        );
      }

      function getEffectiveFlightLimit() {
        const configured = getConfiguredFlightLimit();
        const width = window.innerWidth || document.documentElement.clientWidth || 1024;
        const height = window.innerHeight || document.documentElement.clientHeight || 768;
        let viewportCap = MAX_FLIGHT_ROWS;

        if (width <= 430) viewportCap = height <= 740 ? 3 : 4;
        else if (width <= 560) viewportCap = 4;
        else if (width <= 720 || height <= 680) viewportCap = 5;

        return clamp(Math.min(configured, viewportCap), 1, MAX_FLIGHT_ROWS);
      }

      function scheduleResponsiveBoardUpdate() {
        window.clearTimeout(app.resizeTimer);
        app.resizeTimer = window.setTimeout(() => {
          const previous = app.rowEls.length;
          const next = getEffectiveFlightLimit();
          if (previous !== next) {
            buildBoard(next);
            renderFlights(app.lastFlights);
          }
        }, 120);
      }

      function startFlightLoop(runNow = false) {
        window.clearInterval(app.refreshTimer);
        if (runNow) refreshFlights();
        app.refreshTimer = window.setInterval(refreshFlights, app.settings.refreshSec * 1000);
      }

      async function refreshFlights() {
        if (app.refreshInProgress) return;
        app.refreshInProgress = true;
        setLoading(true);

        try {
          const { flights, mode } = await fetchTrafficData();
          renderFlights(flights);
          setLoading(false);
          updateApiStatus(mode);
          updateRefreshLabel(new Date());
        } catch (error) {
          console.warn("OpenSky unavailable", error);
          setLoading(false, true);
          renderErrorRow();
          updateApiStatus("API OFF", true);
          updateRefreshLabel(null, "API ERROR");
        } finally {
          app.refreshInProgress = false;
        }
      }

      async function fetchTrafficData() {
        try {
          const { response, mode } = await fetchOpenSkyStates();
          if (!response.ok) throw new Error(`OpenSky ${response.status}`);

          const payload = await response.json();
          return {
            flights: parseOpenSkyStates(payload.states || []),
            mode
          };
        } catch (openSkyError) {
          console.warn("OpenSky unavailable, trying live ADS-B fallback", openSkyError);
          return fetchAirplanesLiveTraffic();
        }
      }

      async function fetchOpenSkyStates({ forceAuth = false } = {}) {
        const directUrl = buildOpenSkyUrl();

        try {
          const response = await fetchWithTimeout(directUrl, {}, 16000);
          if (response.ok) return { response, mode: "API DIRECT" };
        } catch (directError) {
          console.warn("Direct OpenSky blocked, trying CORS proxy", directError);
        }

        let lastError = null;
        for (const proxy of corsProxyCandidates()) {
          try {
            const response = await fetchWithTimeout(buildCorsProxyUrl(directUrl, proxy), {}, 24000);
            if (response.ok) return { response, mode: "API CORS" };
            lastError = new Error(`Proxy CORS ${response.status}`);
          } catch (proxyError) {
            lastError = proxyError;
            console.warn("CORS proxy unavailable", proxyError);
          }
        }

        throw lastError || new Error("CORS proxy unavailable");
      }

      function buildOpenSkyUrl() {
        const params = buildOpenSkyParams();
        const url = new URL(OPENSKY_ENDPOINT);
        params.forEach((value, key) => url.searchParams.set(key, value));
        return url.toString();
      }

      function buildCorsProxyUrl(targetUrl, proxyUrl = app.settings.corsProxyUrl) {
        const proxy = sanitizeCorsProxyUrl(proxyUrl);
        if (proxy.includes("{url}")) return proxy.replace("{url}", encodeURIComponent(targetUrl));
        return `${proxy}${encodeURIComponent(targetUrl)}`;
      }

      function corsProxyCandidates() {
        const candidates = [
          sanitizeCorsProxyUrl(app.settings.corsProxyUrl),
          ...FALLBACK_CORS_PROXIES.map(sanitizeCorsProxyUrl)
        ];
        return [...new Set(candidates)];
      }

      async function fetchAirplanesLiveTraffic() {
        const radiusNm = clamp(Math.ceil(app.settings.radiusKm / 1.852), 1, 250);
        const url = `${AIRPLANES_LIVE_ENDPOINT}/${roundCoord(app.settings.lat)}/${roundCoord(app.settings.lon)}/${radiusNm}`;
        const response = await fetchWithTimeout(url, {}, 18000);
        if (!response.ok) throw new Error(`Airplanes.live ${response.status}`);

        const payload = await response.json();
        return {
          flights: parseAirplanesLiveAircraft(payload.ac || [], Number(payload.now || Date.now())),
          mode: "API LIVE"
        };
      }

      function buildOpenSkyParams() {
        const bbox = boundingBox(app.settings.lat, app.settings.lon, app.settings.radiusKm);
        return new URLSearchParams({
          lamin: bbox.lamin.toFixed(5),
          lomin: bbox.lomin.toFixed(5),
          lamax: bbox.lamax.toFixed(5),
          lomax: bbox.lomax.toFixed(5)
        });
      }

      async function fetchWithTimeout(url, options = {}, timeoutMs = 18000) {
        const controller = new AbortController();
        const abortTimer = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
          return await fetch(url, {
            ...options,
            signal: controller.signal
          });
        } finally {
          window.clearTimeout(abortTimer);
        }
      }

      function hasOpenSkyCredentials() {
        return Boolean(app.settings.openskyClientId && app.settings.openskyClientSecret);
      }

      async function testOpenSkyApi({ fromTopbar = false } = {}) {
        readSettingsForm();
        saveSettings();
        setApiFeedback("Testing API...");
        updateApiStatus("API TEST");
        setLoading(true);

        try {
          const { mode } = await fetchTrafficData();

          updateApiStatus(mode);
          setApiFeedback(mode === "API LIVE" ? "Live ADS-B fallback OK" : "OpenSky API reachable", "ok");
          showToast(mode === "API LIVE" ? "Fallback ADS-B OK" : "API OpenSky OK");
        } catch (error) {
          updateApiStatus("API OFF", true);
          setApiFeedback("OpenSky API unreachable", "error");
          showToast("OpenSky API unreachable");
          console.warn("OpenSky API test failed", error);
        } finally {
          setLoading(false, els.apiStatusLabel.textContent === "API OFF");
        }
      }

      function parseOpenSkyStates(states) {
        return states
          .map((state) => {
            const [
              icao24,
              callsign,
              originCountry,
              timePosition,
              lastContact,
              longitude,
              latitude,
              baroAltitude,
              onGround,
              velocity,
              trueTrack,
              verticalRate
            ] = state;

            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
            if (!isFamousCommercialAirline(callsign)) return null;

            const distance = distanceKm(app.settings.lat, app.settings.lon, latitude, longitude);
            if (distance > app.settings.radiusKm + 0.35) return null;
            const route = inferAirportRoute({ callsign, latitude, longitude, track: trueTrack });

            return {
              id: String(icao24 || callsign || Math.random()),
              icao24: String(icao24 || "").trim().toLowerCase(),
              lastContact: Number(lastContact || timePosition || Math.floor(Date.now() / 1000)),
              time: formatFlightTime(lastContact || timePosition),
              flight: flightWithFlag(countryFlag(originCountry), cleanFlightCode(callsign, icao24)),
              airline: formatAirline(callsign),
              departure: route.departure,
              arrival: route.arrival,
              distance
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.distance - b.distance)
          .slice(0, getConfiguredFlightLimit());
      }

      function parseAirplanesLiveAircraft(aircraft, nowMs) {
        return aircraft
          .map((plane) => {
            const latitude = Number(plane.lat);
            const longitude = Number(plane.lon);
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

            const distance = distanceKm(app.settings.lat, app.settings.lon, latitude, longitude);
            if (distance > app.settings.radiusKm + 0.35) return null;

            const callsign = String(plane.flight || plane.hex || "").trim();
            if (!isFamousCommercialAirline(callsign)) return null;
            const route = inferAirportRoute({ callsign, latitude, longitude, track: plane.track });

            return {
              id: String(plane.hex || callsign || Math.random()),
              icao24: String(plane.hex || "").trim().toLowerCase(),
              lastContact: Math.floor(nowMs / 1000),
              time: formatFlightTime(Math.floor(nowMs / 1000)),
              flight: flightWithFlag(airlineFlag(callsign), cleanFlightCode(callsign, plane.hex)),
              airline: formatAirline(callsign),
              departure: route.departure,
              arrival: route.arrival,
              distance
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.distance - b.distance)
          .slice(0, getConfiguredFlightLimit());
      }

      function renderFlights(flights) {
        app.lastFlights = Array.isArray(flights) ? flights.slice(0, MAX_FLIGHT_ROWS) : [];
        const rowLimit = ensureBoardShape();
        const visibleFlights = app.lastFlights.slice(0, rowLimit);
        const rows = visibleFlights.length > 0 ? visibleFlights : [emptyTrafficRow()];
        const total = app.lastFlights.length;
        const shown = Math.min(total, rowLimit);
        els.flightCountLabel.textContent = total > shown
          ? `${shown}/${total} FLIGHTS`
          : `${total} ${total === 1 ? "FLIGHT" : "FLIGHTS"}`;

        for (let index = 0; index < rowLimit; index += 1) {
          const row = rows[index] || blankRow();
          updateRow(index, row);
        }
      }

      function renderErrorRow() {
        els.flightCountLabel.textContent = "API OFF";
        const rows = [
          { time: "--:--", flight: "! OPEN", airline: "SKY", departure: "---", arrival: "---" }
        ];

        const rowLimit = ensureBoardShape();
        for (let index = 0; index < rowLimit; index += 1) {
          updateRow(index, rows[index] || blankRow());
        }
      }

      function updateRow(index, data) {
        const rowEl = app.rowEls[index];
        const isEmpty = Object.values(data).every((value) => !String(value || "").trim());
        rowEl.classList.toggle("is-empty", isEmpty);

        FIELD_SPECS.forEach((spec) => {
          const fitted = fitField(data[spec.key], spec.chars, spec.align, spec.raw);
          const chars = rowEl.cellsByField.get(spec.key);
          for (let i = 0; i < spec.chars; i += 1) {
            updateChar(chars[i], fitted[i] || " ");
          }
        });
      }

      function updateChar(charEl, nextChar) {
        const previous = charEl.dataset.char || " ";
        charEl.classList.toggle("is-emoji", isEmojiChar(nextChar));
        if (previous === nextChar) return;

        window.clearTimeout(charEl.flipTimer);
        charEl.classList.remove("flip");
        charEl.innerHTML = "";

        const oldSpan = document.createElement("span");
        oldSpan.className = "char-old";
        oldSpan.textContent = printableChar(previous);

        const newSpan = document.createElement("span");
        newSpan.className = "char-new";
        newSpan.textContent = printableChar(nextChar);

        charEl.append(oldSpan, newSpan);
        charEl.dataset.char = nextChar;

        // Intentional reflow: restart the animation when the same node changes in sequence.
        void charEl.offsetWidth;
        charEl.classList.add("flip");

        charEl.flipTimer = window.setTimeout(() => {
          charEl.classList.remove("flip");
          charEl.innerHTML = "";
          const stable = document.createElement("span");
          stable.className = "char-new";
          stable.textContent = printableChar(charEl.dataset.char || " ");
          charEl.appendChild(stable);
        }, 560);
      }

      function emptyTrafficRow() {
        return {
          time: "--:--",
          flight: "NO",
          airline: "FLIGHT",
          departure: "---",
          arrival: "---"
        };
      }

      function blankRow() {
        return {
          time: "",
          flight: "",
          airline: "",
          departure: "",
          arrival: ""
        };
      }

      function setLoading(isLoading, isError = false) {
        els.loadingLed.classList.toggle("is-loading", isLoading);
        els.loadingLed.classList.toggle("is-error", isError);
        els.flightRefreshButton.disabled = isLoading;
        els.apiRefreshButton.disabled = isLoading;
        els.testApiButton.disabled = isLoading;
        if (isLoading) els.refreshLabel.textContent = "SYNC...";
      }

      function updateRefreshLabel(date, fallback = "") {
        if (fallback) {
          els.refreshLabel.textContent = fallback;
          return;
        }

        const time = new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false
        }).format(date);
        els.refreshLabel.textContent = `SYNC ${time}`;
      }

      function boundingBox(lat, lon, radiusKm) {
        const latRad = degreesToRadians(lat);
        const angular = radiusKm / EARTH_RADIUS_KM;
        const latDelta = radiansToDegrees(angular);
        const lonDelta = radiansToDegrees(angular / Math.max(Math.cos(latRad), 0.000001));

        return {
          lamin: clamp(lat - latDelta, -90, 90),
          lamax: clamp(lat + latDelta, -90, 90),
          lomin: normalizeLon(lon - lonDelta),
          lomax: normalizeLon(lon + lonDelta)
        };
      }

      function distanceKm(lat1, lon1, lat2, lon2) {
        const dLat = degreesToRadians(lat2 - lat1);
        const dLon = degreesToRadians(lon2 - lon1);
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(degreesToRadians(lat1)) *
          Math.cos(degreesToRadians(lat2)) *
          Math.sin(dLon / 2) ** 2;
        return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      }

      function formatFlightTime(epochSeconds) {
        if (!Number.isFinite(epochSeconds)) return "--:--";
        return new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).format(new Date(epochSeconds * 1000));
      }

      function cleanFlightCode(callsign, icao24) {
        const code = String(callsign || "").trim();
        return code || String(icao24 || "N/A").toUpperCase();
      }

      function flightWithFlag(flag, flightCode) {
        const code = cleanFlightCode(flightCode, "").replace(/\s+/g, "");
        const codeUnits = Array.from(code);
        return flag ? [flag, ...codeUnits] : codeUnits;
      }

      function formatOrigin(originCountry) {
        const country = String(originCountry || "N/A").trim();
        return COUNTRY_ALIAS.get(country) || country;
      }

      function countryFlag(originCountry) {
        const country = String(originCountry || "").trim();
        const code = COUNTRY_CODES.get(country);
        if (!code) return "";

        return flagFromIsoCode(code);
      }

      function airlineFlag(callsign) {
        const code = airlineCodeFromCallsign(callsign);
        return flagFromIsoCode(AIRLINE_COUNTRY_CODES.get(code) || "");
      }

      function flagFromIsoCode(code) {
        const clean = String(code || "").trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(clean)) return "";

        return Array.from(clean)
          .map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)))
          .join("");
      }

      function formatAirline(callsign) {
        const code = airlineCodeFromCallsign(callsign);
        if (!code) return "PRIVATE";
        return AIRLINE_ALIAS.get(code) || code;
      }

      function isFamousCommercialAirline(callsign) {
        return FAMOUS_AIRLINE_CODES.has(airlineCodeFromCallsign(callsign));
      }

      function airlineCodeFromCallsign(callsign) {
        const clean = String(callsign || "")
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "");
        const match = clean.match(/^[A-Z]{3}/);
        return match ? match[0] : "";
      }

      function parseRouteHints(lines) {
        return lines.flatMap((line) => {
          const [airline, routes = ""] = line.split(":");
          return routes.split(",")
            .map((route) => route.trim().toUpperCase().split("-"))
            .filter(([from, to]) => AIRPORTS[from] && AIRPORTS[to])
            .map(([from, to]) => ({ airline: airline.trim().toUpperCase(), from, to }));
        });
      }

      function inferAirportRoute({ callsign, latitude, longitude, track }) {
        const airline = airlineCodeFromCallsign(callsign);
        const routes = ROUTE_HINTS.filter((route) => route.airline === airline);
        if (routes.length === 0) return { departure: "---", arrival: "---" };

        let best = null;
        routes.forEach((route) => {
          [
            [route.from, route.to],
            [route.to, route.from]
          ].forEach(([departure, arrival]) => {
            const score = scoreRouteDirection(departure, arrival, latitude, longitude, track);
            if (score && (!best || score.value < best.value)) {
              best = { ...score, departure, arrival };
            }
          });
        });

        if (!best || best.segmentKm > 150 || best.headingDiff > 85 || best.value > 275) {
          return { departure: "---", arrival: "---" };
        }

        return { departure: best.departure, arrival: best.arrival };
      }

      function scoreRouteDirection(departure, arrival, latitude, longitude, track) {
        const from = AIRPORTS[departure];
        const to = AIRPORTS[arrival];
        if (!from || !to) return null;

        const segment = pointToRouteDistanceKm(latitude, longitude, from, to);
        const bearing = bearingDegrees(from[0], from[1], to[0], to[1]);
        const headingDiff = Number.isFinite(Number(track))
          ? angleDifference(Number(track), bearing)
          : 40;
        const outsidePenalty = segment.progress < 0 || segment.progress > 1 ? 70 : 0;
        const value = segment.distanceKm * 1.18 + headingDiff * 2.35 + outsidePenalty;

        return {
          value,
          segmentKm: segment.distanceKm,
          headingDiff
        };
      }

      function pointToRouteDistanceKm(lat, lon, from, to) {
        const refLat = degreesToRadians((from[0] + to[0] + lat) / 3);
        const scale = Math.cos(refLat);
        const point = { x: lon * scale, y: lat };
        const start = { x: from[1] * scale, y: from[0] };
        const end = { x: to[1] * scale, y: to[0] };
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const lengthSq = dx * dx + dy * dy || 1;
        const progress = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq;
        const clamped = clamp(progress, 0, 1);
        const closest = {
          x: start.x + dx * clamped,
          y: start.y + dy * clamped
        };
        const degreesDistance = Math.hypot(point.x - closest.x, point.y - closest.y);

        return {
          distanceKm: degreesDistance * 111.32,
          progress
        };
      }

      function bearingDegrees(lat1, lon1, lat2, lon2) {
        const phi1 = degreesToRadians(lat1);
        const phi2 = degreesToRadians(lat2);
        const deltaLambda = degreesToRadians(lon2 - lon1);
        const y = Math.sin(deltaLambda) * Math.cos(phi2);
        const x = Math.cos(phi1) * Math.sin(phi2) -
          Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
        return (radiansToDegrees(Math.atan2(y, x)) + 360) % 360;
      }

      function angleDifference(a, b) {
        return Math.abs((((a - b) % 360) + 540) % 360 - 180);
      }

      function normalizeAirportCode(value) {
        const clean = normalizeBoardText(value).replace(/[^A-Z0-9]/g, "");
        if (!clean || clean === "NULL" || clean === "NONE") return "---";
        return clean.slice(0, 4);
      }

      function sanitizeCorsProxyUrl(value) {
        const clean = String(value || "").trim();
        if (!clean) return DEFAULT_CORS_PROXY;

        try {
          const url = new URL(clean);
          if (url.protocol !== "https:") return DEFAULT_CORS_PROXY;
          return clean.includes("{url}") || clean.endsWith("=") || clean.endsWith("/") || clean.endsWith("?")
            ? clean
            : `${clean}${clean.includes("?") ? "&url=" : "?url="}`;
        } catch {
          return DEFAULT_CORS_PROXY;
        }
      }

      function fitField(value, chars, align = "left", raw = false) {
        const rawUnits = Array.isArray(value) ? value : Array.from(String(value || "").trim());
        const clean = raw ? rawUnits : normalizeBoardText(value);
        const units = raw ? (clean.length ? clean : [" "]) : Array.from(clean).slice(0, chars);
        const clipped = units.slice(0, chars);
        const padding = Math.max(0, chars - clipped.length);

        if (align === "center") {
          const left = Math.floor(padding / 2);
          const right = padding - left;
          return [
            ...Array(left).fill(" "),
            ...clipped,
            ...Array(right).fill(" ")
          ];
        }

        if (align === "right") return [...Array(padding).fill(" "), ...clipped];
        return [...clipped, ...Array(padding).fill(" ")];
      }

      function normalizeBoardText(value) {
        return String(value || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Za-z0-9/.\-: ]/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .toUpperCase();
      }

      function printableChar(char) {
        return char === " " ? "\u00a0" : char;
      }

      function isEmojiChar(char) {
        return Array.from(String(char || "")).some((part) => part.codePointAt(0) > 127);
      }

      function toFiniteNumber(value, fallback) {
        const number = Number(value);
        return Number.isFinite(number) ? number : fallback;
      }

      function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
      }

      function degreesToRadians(degrees) {
        return degrees * Math.PI / 180;
      }

      function radiansToDegrees(radians) {
        return radians * 180 / Math.PI;
      }

      function normalizeLon(lon) {
        return ((((lon + 180) % 360) + 360) % 360) - 180;
      }

      function roundCoord(value) {
        return Number(value).toFixed(6).replace(/\.?0+$/, "");
      }

      function showToast(message) {
        window.clearTimeout(app.toastTimer);
        els.toast.textContent = message;
        els.toast.classList.add("is-visible");
        app.toastTimer = window.setTimeout(() => {
          els.toast.classList.remove("is-visible");
        }, 2600);
      }
    })();
