import * as THREE from "three";

export type ChunkMeta = {
  positions: number;
  colors: number;
  indices: number;
  vertexCount: number;
  indexCount: number;
};

export async function loadChunk(binPath: string) {
  const base = binPath.replace(/\.bin$/i, "");
  const meta: ChunkMeta = await fetch(`${base}.json`).then((r) => {
    if (!r.ok) throw new Error(`Missing meta ${base}.json`);
    return r.json();
  });
  const binRes = await fetch(binPath.endsWith(".bin") ? binPath : `${base}.bin`);
  if (!binRes.ok) throw new Error(`Missing bin ${binPath}`);
  const buf = await binRes.arrayBuffer();
  const posBytes = meta.vertexCount * 3 * 4;
  const colBytes = meta.vertexCount * 3 * 4;
  const idxBytes = meta.indexCount * 4;
  const expected = posBytes + colBytes + idxBytes;
  if (buf.byteLength < expected) {
    throw new Error(
      `Chunk ${binPath} too small: got ${buf.byteLength}, need ${expected} (v=${meta.vertexCount})`,
    );
  }

  // Copy into standalone buffers so byteOffset alignment is never an issue
  const positions = new Float32Array(meta.vertexCount * 3);
  const colors = new Float32Array(meta.vertexCount * 3);
  const indices = new Uint32Array(meta.indexCount);
  positions.set(new Float32Array(buf.slice(0, posBytes)));
  colors.set(new Float32Array(buf.slice(posBytes, posBytes + colBytes)));
  indices.set(new Uint32Array(buf.slice(posBytes + colBytes, expected)));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

export function glassMaterial(opacity = 0.28) {
  return new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
