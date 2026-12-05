/** Local ENU meters relative to Tokyo Station (WGS84). */

export const TOKYO_ORIGIN = {
  lat: 35.681236,
  lon: 139.767125,
  name: "Tokyo Station",
} as const;

const R = 6378137;

export function project(lat: number, lon: number): { x: number; z: number } {
  const lat0 = (TOKYO_ORIGIN.lat * Math.PI) / 180;
  const x =
    (((lon - TOKYO_ORIGIN.lon) * Math.PI) / 180) * Math.cos(lat0) * R;
  const z = (((lat - TOKYO_ORIGIN.lat) * Math.PI) / 180) * R;
  return { x, z };
}

export function unproject(x: number, z: number): { lat: number; lon: number } {
  const lat0 = (TOKYO_ORIGIN.lat * Math.PI) / 180;
  const lat = TOKYO_ORIGIN.lat + (z / R) * (180 / Math.PI);
  const lon =
    TOKYO_ORIGIN.lon + (x / (R * Math.cos(lat0))) * (180 / Math.PI);
  return { lat, lon };
}

export function formatCoords(lat: number, lon: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}${ns} ${Math.abs(lon).toFixed(2)}${ew}`;
}
