import shapefile from "shapefile";

/**
 * @param {Buffer} shp
 * @param {Buffer} dbf
 */
export async function readShapefile(shp, dbf) {
  const source = await shapefile.open(shp, dbf, { encoding: "utf-8" });
  /** @type {import('geojson').Feature[]} */
  const feats = [];
  for (;;) {
    const r = await source.read();
    if (r.done) break;
    if (r.value) feats.push(r.value);
  }
  return feats;
}

/**
 * Find shp/dbf pair in loaded map by path includes + layer suffix.
 * @param {Map<string, Buffer>} files
 * @param {string} pathIncludes
 * @param {string} layerSuffix e.g. Floor, Space
 */
export async function readLayer(files, pathIncludes, layerSuffix) {
  const names = [...files.keys()];
  const shpName = names.find(
    (n) => n.includes(pathIncludes) && n.endsWith(`_${layerSuffix}.shp`),
  );
  const dbfName = names.find(
    (n) => n.includes(pathIncludes) && n.endsWith(`_${layerSuffix}.dbf`),
  );
  if (!shpName || !dbfName) return [];
  return readShapefile(files.get(shpName), files.get(dbfName));
}
