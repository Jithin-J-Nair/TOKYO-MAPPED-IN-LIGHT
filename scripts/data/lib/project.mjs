import proj4 from "proj4";

/** JGD2011 geographic */
export const EPSG_6668 =
  "+proj=longlat +ellps=GRS80 +no_defs +type=crs";

/** Japan Plane Rectangular CS IX */
export const EPSG_6677 =
  "+proj=tmerc +lat_0=36 +lon_0=139.8333333333333 +k=0.9999 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs +type=crs";

proj4.defs("EPSG:6668", EPSG_6668);
proj4.defs("EPSG:6677", EPSG_6677);

/**
 * Lon/lat (EPSG:6668) → plane metres (EPSG:6677).
 * @returns {[number, number]}
 */
export function toPlane(lon, lat) {
  return proj4("EPSG:6668", "EPSG:6677", [lon, lat]);
}

/**
 * Plane metres relative to station origin → Three.js local (x east, z = -north).
 * @param {number} east
 * @param {number} north
 * @param {{ x: number, z: number }} origin plane metres
 */
export function toLocal(east, north, origin) {
  return {
    x: round1(east - origin.x),
    z: round1(-(north - origin.z)),
  };
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function round0(n) {
  return Math.round(n);
}
