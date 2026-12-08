/* Overhead Earth view: Google Photorealistic 3D Tiles when a Map Tiles key
   is configured, otherwise a 3D globe with Esri satellite imagery.
   Every listing is a selectable pin. Choosing one flies the camera there. */
import { chosenPinId, pinBounds, pinsFromListings } from "./earth-pins.mjs";

const CESIUM_JS = "https://cesium.com/downloads/cesiumjs/releases/1.124/Build/Cesium/Cesium.js";
const CESIUM_CSS = "https://cesium.com/downloads/cesiumjs/releases/1.124/Build/Cesium/Widgets/widgets.css";

let cesiumPromise = null;
let mapsConfig = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Cesium failed to load"));
    document.head.appendChild(s);
  });
}

function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  document.head.appendChild(l);
}

export async function loadMapsConfig() {
  if (mapsConfig) return mapsConfig;
  try {
    const res = await fetch("/api/maps/config");
    mapsConfig = await res.json();
  } catch {
    mapsConfig = {
      ok: true,
      overhead: { provider: "esri-satellite-globe", google3d: false, tilesUrl: "", credit: "Esri satellite · Maxar, Earthstar Geographics. Not Google 3D." },
    };
  }
  return mapsConfig;
}

export async function ensureCesium() {
  if (window.Cesium) return window.Cesium;
  if (!cesiumPromise) {
    loadCss(CESIUM_CSS);
    cesiumPromise = loadScript(CESIUM_JS).then(() => window.Cesium);
  }
  return cesiumPromise;
}

function samePins(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i];
    const right = b[i];
    if (left.id !== right.id || left.lat !== right.lat || left.lng !== right.lng || left.label !== right.label) {
      return false;
    }
  }
  return true;
}

export async function initEarthOverhead(container, opts = {}) {
  if (!container) throw new Error("Earth container required");
  const Cesium = await ensureCesium();
  const cfg = await loadMapsConfig();
  const overhead = (cfg && cfg.overhead) || {};

  Cesium.Ion.defaultAccessToken = "";

  const esri = new Cesium.UrlTemplateImageryProvider({
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    credit: "Esri, Maxar, Earthstar Geographics",
    maximumLevel: 19,
  });

  const viewer = new Cesium.Viewer(container, {
    animation: false,
    timeline: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    baseLayerPicker: false,
    navigationHelpButton: false,
    fullscreenButton: true,
    infoBox: false,
    selectionIndicator: false,
    creditContainer: document.createElement("div"),
    imageryProvider: esri,
    terrainProvider: new Cesium.EllipsoidTerrainProvider(),
  });
  viewer.scene.globe.enableLighting = true;
  viewer.scene.screenSpaceCameraController.minimumZoomDistance = 80;
  viewer.scene.screenSpaceCameraController.maximumZoomDistance = 2.0e7;

  let usedGoogle = false;
  if (overhead.google3d && overhead.tilesUrl) {
    try {
      const tileset = await Cesium.Cesium3DTileset.fromUrl(overhead.tilesUrl);
      viewer.scene.primitives.add(tileset);
      usedGoogle = true;
    } catch {
      usedGoogle = false;
    }
  }

  let currentPins = [];
  let selectedId = "";

  function paint() {
    const showAllLabels = currentPins.length > 0 && currentPins.length <= 16;
    viewer.entities.values.forEach((entity) => {
      const on = entity.id === selectedId;
      entity.point.pixelSize = on ? 18 : 11;
      entity.point.color = Cesium.Color.fromCssColorString(on ? "#e8c87a" : "#d7deea");
      entity.label.show = on || showAllLabels;
      entity.label.fillColor = Cesium.Color.fromCssColorString(on ? "#e8c87a" : "#ffffff");
      entity.label.scale = on ? 1.05 : 0.92;
      entity.label.text = on ? (entity.pinTitle || entity.label.text) : (entity.pinLabel || entity.label.text);
    });
  }

  function flyToPin(pin, duration) {
    if (!pin) return;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(pin.lng, pin.lat, opts.height || 900),
      orientation: {
        heading: Cesium.Math.toRadians(Number(opts.heading) || 0),
        pitch: Cesium.Math.toRadians(Number(opts.pitch) || -55),
        roll: 0,
      },
      duration: duration == null ? 1.1 : duration,
    });
  }

  function frame(duration) {
    if (!currentPins.length) return;
    const selected = currentPins.find((pin) => pin.id === selectedId) || currentPins[0];
    const bounds = pinBounds(currentPins);
    if (!bounds || bounds.single || currentPins.length === 1) {
      flyToPin(selected, duration);
      return;
    }
    viewer.camera.flyTo({
      destination: Cesium.Rectangle.fromDegrees(bounds.west, bounds.south, bounds.east, bounds.north),
      duration: duration == null ? 1.2 : duration,
    });
  }

  function addPin(pin) {
    const entity = viewer.entities.add({
      id: pin.id,
      position: Cesium.Cartesian3.fromDegrees(pin.lng, pin.lat),
      point: {
        pixelSize: 11,
        color: Cesium.Color.fromCssColorString("#d7deea"),
        outlineColor: Cesium.Color.fromCssColorString("#0a0c10"),
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      label: {
        text: pin.label,
        font: "600 13px Inter, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -18),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        show: false,
      },
    });
    entity.pinTitle = pin.title;
    entity.pinLabel = pin.label;
  }

  function setListings(listings, options = {}) {
    const pins = pinsFromListings(listings);
    const nextSelected = chosenPinId(pins, options.selectedId != null ? options.selectedId : selectedId);
    if (samePins(pins, currentPins) && nextSelected === selectedId) {
      return { selectedId, count: pins.length };
    }
    const selectionChanged = nextSelected !== selectedId || !samePins(pins, currentPins);
    currentPins = pins;
    selectedId = nextSelected;
    viewer.entities.removeAll();
    pins.forEach(addPin);
    paint();
    if (typeof viewer.resize === "function") viewer.resize();
    if (selectionChanged && options.fly !== false) frame();
    return { selectedId, count: pins.length };
  }

  function select(id) {
    const pin = currentPins.find((item) => item.id === id);
    if (!pin) return "";
    selectedId = pin.id;
    paint();
    flyToPin(pin);
    return selectedId;
  }

  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction((click) => {
    const picked = viewer.scene.pick(click.position);
    const entity = picked && picked.id;
    const id = entity && typeof entity.id === "string" ? entity.id : "";
    if (!currentPins.some((pin) => pin.id === id)) return;
    select(id);
    if (typeof opts.onSelect === "function") opts.onSelect(id);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  if (Array.isArray(opts.listings) && opts.listings.length) {
    setListings(opts.listings, { selectedId: opts.selectedId });
  } else if (Number.isFinite(Number(opts.lat)) && Number.isFinite(Number(opts.lng))) {
    setListings([{
      id: opts.id || "listing",
      lat: Number(opts.lat),
      lng: Number(opts.lng),
      title: opts.title || "Listing",
      label: opts.title || "Listing",
    }]);
  }

  return {
    viewer,
    usedGoogle,
    credit: usedGoogle
      ? "Google Photorealistic 3D Tiles · overhead / orbit"
      : overhead.credit || "Esri satellite globe · not Google 3D",
    setListings,
    select,
    flyTo(nextLat, nextLng) {
      const lat = Number(nextLat);
      const lng = Number(nextLng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(lng, lat, opts.height || 900),
        orientation: {
          heading: 0,
          pitch: Cesium.Math.toRadians(Number(opts.pitch) || -55),
          roll: 0,
        },
        duration: 1.1,
      });
    },
    destroy() {
      try {
        handler.destroy();
        viewer.destroy();
      } catch {
        /* ignore */
      }
    },
  };
}
