/** Pure pin data for the Earth 3D listing picker. No Cesium, no DOM. */

export function pinsFromListings(listings) {
  const pins = [];
  const seen = new Set();
  for (const item of listings || []) {
    const id = String(item && item.id != null ? item.id : "").trim();
    const lat = Number(item && item.lat);
    const lng = Number(item && item.lng);
    if (!id || seen.has(id)) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    seen.add(id);
    const title = String((item && item.title) || "").trim().slice(0, 80) || "Home";
    const label = String((item && item.label) || "").trim().slice(0, 40) || title;
    pins.push({ id, lat, lng, title, label });
  }
  return pins;
}

export function chosenPinId(pins, selectedId) {
  const wanted = String(selectedId || "");
  if (pins.some((pin) => pin.id === wanted)) return wanted;
  return pins[0] ? pins[0].id : "";
}

/** Padded geographic box. `single` means the camera should fly to one pin. */
export function pinBounds(pins) {
  if (!pins.length) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const pin of pins) {
    west = Math.min(west, pin.lng);
    east = Math.max(east, pin.lng);
    south = Math.min(south, pin.lat);
    north = Math.max(north, pin.lat);
  }
  const latSpan = north - south;
  const lngSpan = east - west;
  const latPad = Math.max(0.012, latSpan * 0.45);
  const lngPad = Math.max(0.012, lngSpan * 0.45);
  return {
    west: Math.max(-180, west - lngPad),
    south: Math.max(-90, south - latPad),
    east: Math.min(180, east + lngPad),
    north: Math.min(90, north + latPad),
    single: latSpan < 0.002 && lngSpan < 0.002,
  };
}
