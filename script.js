// Don't Haze My Baby — navigation, checklist, live AQI dashboard and Malaysia map.
// Keep the WAQI token in Cloudflare Worker Secrets. Never place it in this file.
const AIR_API_BASE = "https://dont-haze-my-baby-api.joshuayixun.workers.dev";

// Mobile navigation
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Daily checklist
const boxes = [...document.querySelectorAll("#checkItems input[type='checkbox']")];
const progressCount = document.getElementById("progressCount");
const progressBar = document.getElementById("progressBar");

function updateProgress() {
  if (!progressCount || !progressBar) return;
  const completed = boxes.filter((box) => box.checked).length;
  progressCount.textContent = `${completed}/${boxes.length}`;
  progressBar.style.width = `${boxes.length ? (completed / boxes.length) * 100 : 0}%`;
}

boxes.forEach((box) => box.addEventListener("change", updateProgress));

document.getElementById("resetChecklist")?.addEventListener("click", () => {
  boxes.forEach((box) => { box.checked = false; });
  updateProgress();
});

updateProgress();

// Live AQI dashboard
const areaSelect = document.getElementById("areaSelect");
const refreshButton = document.getElementById("refreshAir");
const aqiValue = document.getElementById("aqiValue");
const aqiStatus = document.getElementById("aqiStatus");
const stationName = document.getElementById("stationName");
const readingTime = document.getElementById("readingTime");
const dataMessage = document.getElementById("dataMessage");

function classifyAQI(value) {
  if (value <= 50) return { label: "Good", color: "#347f78", tip: "Air quality is generally satisfactory." };
  if (value <= 100) return { label: "Moderate", color: "#b28a22", tip: "Unusually sensitive people may wish to limit prolonged outdoor exertion." };
  if (value <= 150) return { label: "Unhealthy for Sensitive Groups", color: "#d98236", tip: "Children and other sensitive groups should reduce prolonged outdoor exertion." };
  if (value <= 200) return { label: "Unhealthy", color: "#c95c4b", tip: "Reduce outdoor exposure, especially for children." };
  if (value <= 300) return { label: "Very Unhealthy", color: "#a94d55", tip: "Avoid outdoor exertion and follow local health advice." };
  return { label: "Hazardous", color: "#873b49", tip: "Avoid outdoor exposure and follow health authority guidance." };
}

function showUnavailable(message) {
  if (aqiValue) {
    aqiValue.textContent = "—";
    aqiValue.style.color = "#637b80";
  }
  if (aqiStatus) aqiStatus.textContent = "Live reading unavailable";
  if (stationName) stationName.textContent = message || "No nearby station returned a current reading.";
  if (readingTime) readingTime.textContent = "Try again later.";
}

async function loadAirQuality() {
  if (!areaSelect || !refreshButton) return;

  if (!AIR_API_BASE) {
    showUnavailable("Dashboard setup is incomplete. Add the Cloudflare Worker URL.");
    return;
  }

  refreshButton.disabled = true;
  refreshButton.textContent = "Loading…";
  if (aqiStatus) aqiStatus.textContent = "Finding the nearest available station…";

  try {
    const response = await fetch(
      `${AIR_API_BASE}/api/air?area=${encodeURIComponent(areaSelect.value)}`,
      { cache: "no-store" }
    );
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);

    const value = Number(result.aqi);
    if (!Number.isFinite(value)) throw new Error("The data provider returned an invalid AQI value.");

    const status = classifyAQI(value);
    if (aqiValue) {
      aqiValue.textContent = String(value);
      aqiValue.style.color = status.color;
    }
    if (aqiStatus) aqiStatus.textContent = status.label;
    if (stationName) stationName.textContent = result.station || "Station name not supplied";
    if (readingTime) readingTime.textContent = `Updated: ${result.updated || "Timestamp not supplied"}`;
    if (dataMessage) {
      dataMessage.textContent = `${status.tip} Source: World Air Quality Index (WAQI). Originating data provider: ${result.provider || "as credited by WAQI"}. This is a third-party AQI, not Malaysia DOE's official API.`;
    }
  } catch (error) {
    showUnavailable(error.message);
    if (dataMessage) {
      dataMessage.textContent = "The selected area did not return a usable live reading. Please try again later. Data is not fabricated.";
    }
  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = "Refresh reading ↻";
  }
}

refreshButton?.addEventListener("click", loadAirQuality);
areaSelect?.addEventListener("change", loadAirQuality);

if (areaSelect && refreshButton) {
  loadAirQuality();
  window.setInterval(loadAirQuality, 15 * 60 * 1000);
}

// Interactive Malaysia map: OpenStreetMap base layer + WAQI AQI overlay.
function initAirQualityMap() {
  const mapElement = document.getElementById("airQualityMap");
  const loadingElement = document.getElementById("mapLoading");
  if (!mapElement) return;

  // Ensure Leaflet has a real drawing area, even if a CSS rule was missed.
  mapElement.style.width = "100%";
  mapElement.style.height = "480px";
  mapElement.style.minHeight = "360px";
  mapElement.style.position = "relative";

  if (typeof window.L === "undefined") {
    if (loadingElement) {
      loadingElement.textContent = "The map library could not load. Please refresh the page or check the internet connection.";
    }
    return;
  }

  try {
    const map = window.L.map(mapElement, {
      scrollWheelZoom: true,
      zoomControl: true
    }).setView([4.2, 109.0], 6);

    const baseLayer = window.L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }
    );

    baseLayer.on("tileload", () => {
      if (loadingElement) loadingElement.style.display = "none";
    });

    baseLayer.on("tileerror", () => {
      if (loadingElement) {
        loadingElement.textContent = "The base map could not load. Please check your internet connection and refresh.";
      }
    });

    baseLayer.addTo(map);

    const waqiLayer = window.L.tileLayer(
      `${AIR_API_BASE}/api/map-tiles/{z}/{x}/{y}.png`,
      {
        tileSize: 256,
        opacity: 0.78,
        maxZoom: 16,
        attribution: 'Air quality data &copy; <a href="https://waqi.info/">WAQI</a>'
      }
    );

    let overlayErrorShown = false;
    waqiLayer.on("tileerror", () => {
      if (overlayErrorShown) return;
      overlayErrorShown = true;
      // Keep the OpenStreetMap base visible; report only the missing AQI overlay.
      if (loadingElement) {
        loadingElement.textContent = "The map is available, but the WAQI air-quality overlay could not load. Please check the Cloudflare map-tile route.";
        loadingElement.style.display = "grid";
        loadingElement.style.position = "absolute";
        loadingElement.style.inset = "12px";
        loadingElement.style.zIndex = "500";
        loadingElement.style.background = "rgba(255,255,255,.88)";
      }
    });

    waqiLayer.addTo(map);

    // Leaflet may initialize before the surrounding layout has settled.
    window.setTimeout(() => map.invalidateSize(), 300);
    window.addEventListener("resize", () => map.invalidateSize());
  } catch (error) {
    if (loadingElement) {
      loadingElement.textContent = `Map could not be started: ${error.message}`;
    }
  }
}

initAirQualityMap();
