import yauzl from "yauzl";
import iconv from "iconv-lite";

/**
 * Load selected zip entries into memory. Entry names are decoded as cp932.
 * @param {string} zipPath
 * @param {(name: string) => boolean} filter
 * @returns {Promise<Map<string, Buffer>>}
 */
export function loadZipBuffers(zipPath, filter) {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { decodeStrings: false, lazyEntries: true }, (err, zip) => {
      if (err) return reject(err);
      /** @type {Map<string, Buffer>} */
      const files = new Map();

      const readEntryBuf = (entry) =>
        new Promise((res, rej) => {
          zip.openReadStream(entry, (e, stream) => {
            if (e) return rej(e);
            const chunks = [];
            stream.on("data", (c) => chunks.push(c));
            stream.on("end", () => res(Buffer.concat(chunks)));
            stream.on("error", rej);
          });
        });

      zip.readEntry();
      zip.on("entry", async (entry) => {
        try {
          const name = iconv.decode(Buffer.from(entry.fileName), "cp932");
          if (!/\/$/.test(name) && filter(name)) {
            files.set(name, await readEntryBuf(entry));
          }
          zip.readEntry();
        } catch (e) {
          reject(e);
        }
      });
      zip.on("end", () => resolve(files));
      zip.on("error", reject);
    });
  });
}

/** Leading facility number from a folder segment like `1.…` or `nw`. */
export function facilityKey(folderSegment) {
  if (!folderSegment) return null;
  if (folderSegment === "nw" || folderSegment.startsWith("nw")) return "nw";
  const m = folderSegment.match(/^(\d+)\./);
  return m ? m[1] : null;
}

export function areaIdFromKey(key) {
  if (key === "1") return "station-core";
  if (key === "2") return "area-02";
  if (key === "nw") return "network";
  const n = Number(key);
  if (n >= 3 && n <= 17) return `area-${String(n).padStart(2, "0")}`;
  return null;
}
