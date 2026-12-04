"use client";

import { useLayoutEffect, useRef } from "react";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * The trees of an Igbo forest and village, low-poly and vertex-coloured so a
 * whole species is one instanced draw call: iroko, oil palm (nkwụ), breadfruit
 * (ukwa) and undergrowth.
 */

/** Small seeded PRNG so the land grows the same way on every visit. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


export const M = (pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) =>
  new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale));

export function part(geo: BufferGeometry, color: string, matrix: Matrix4, rand: () => number, vary = 0.14) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  g.deleteAttribute("uv");
  g.applyMatrix4(matrix);
  const base = new Color(color);
  const count = g.attributes.position!.count;
  const colors = new Float32Array(count * 3);
  for (let f = 0; f < count; f += 3) {
    // each face gets its own shade, like brush dabs
    const k = 1 - vary + rand() * vary * 2;
    for (let v = f; v < Math.min(f + 3, count); v++) {
      colors[v * 3] = base.r * k;
      colors[v * 3 + 1] = base.g * k;
      colors[v * 3 + 2] = base.b * k;
    }
  }
  g.setAttribute("color", new BufferAttribute(colors, 3));
  return g;
}

export function irokoGeometry() {
  const r = seeded(11);
  const parts = [part(new CylinderGeometry(0.3, 0.55, 11, 7), "#3b2b1f", M([0, 5.5, 0]), r)];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    parts.push(part(new BoxGeometry(0.1, 1.7, 1.2), "#34261b", M([Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.5], [0, -a, 0.12]), r));
  }
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2;
    const d = 0.6 + r() * 2;
    parts.push(
      part(new IcosahedronGeometry(1.7 + r() * 1.2, 0), i % 2 ? "#1f3a24" : "#284a2b", M([Math.cos(a) * d, 10.5 + r() * 2.2, Math.sin(a) * d]), r, 0.2),
    );
  }
  return mergeGeometries(parts)!;
}

export function palmGeometry() {
  const r = seeded(23);
  const parts: BufferGeometry[] = [];
  const lean = 0.06;
  let top = new Vector3();
  for (let i = 0; i < 5; i++) {
    const y = 0.75 + i * 1.5;
    const x = lean * i * i;
    parts.push(part(new CylinderGeometry(0.19, 0.24, 1.55, 6), i % 2 ? "#4a3826" : "#3f2f20", M([x, y, 0], [0, 0, -lean * i * 0.5]), r));
    top = new Vector3(x + 0.1, y + 0.75, 0);
  }
  const fronds = 12;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + r() * 0.3;
    const tilt = 0.9 + r() * 0.9;
    const frond = new ConeGeometry(0.34, 3.6, 4);
    frond.translate(0, 1.8, 0);
    frond.scale(1, 1, 0.14);
    const m = new Matrix4()
      .makeTranslation(top.x, top.y, top.z)
      .multiply(new Matrix4().makeRotationY(a))
      .multiply(new Matrix4().makeRotationZ(-tilt));
    parts.push(part(frond, i % 3 ? "#2e5a2b" : "#3d6b30", m, r, 0.2));
  }
  // bunches of palm fruit, the colour of the oil they give
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    parts.push(part(new IcosahedronGeometry(0.26, 0), "#8a2a10", M([top.x + Math.cos(a) * 0.3, top.y - 0.3, Math.sin(a) * 0.3]), r));
  }
  return mergeGeometries(parts)!;
}

export function ukwaGeometry() {
  const r = seeded(37);
  const parts = [part(new CylinderGeometry(0.26, 0.4, 4.6, 7), "#4b3a2a", M([0, 2.3, 0]), r)];
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2;
    const d = 0.5 + r() * 1.9;
    parts.push(part(new IcosahedronGeometry(1.3 + r() * 0.9, 0), i % 2 ? "#2f5a2c" : "#3a6630", M([Math.cos(a) * d, 5.2 + r() * 1.6, Math.sin(a) * d]), r, 0.2));
  }
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2;
    const d = 1 + r() * 1.4;
    parts.push(part(new IcosahedronGeometry(0.24, 1), "#7f9c3c", M([Math.cos(a) * d, 4.3 + r() * 0.6, Math.sin(a) * d]), r, 0.08));
  }
  return mergeGeometries(parts)!;
}

export function bushGeometry() {
  const r = seeded(41);
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const a = r() * Math.PI * 2;
    parts.push(part(new IcosahedronGeometry(0.45 + r() * 0.45, 0), i % 2 ? "#1d3a22" : "#24452a", M([Math.cos(a) * 0.5, 0.3 + r() * 0.3, Math.sin(a) * 0.5]), r, 0.22));
  }
  return mergeGeometries(parts)!;
}

export type Placement = { x: number; z: number; rot: number; scale: number };

export const foliage = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

export function Grove({ geometry, placements }: { geometry: BufferGeometry; placements: Placement[] }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    placements.forEach((p, i) => {
      o.position.set(p.x, 0, p.z);
      o.rotation.set(0, p.rot, 0);
      o.scale.setScalar(p.scale);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [placements]);
  return <instancedMesh key={placements.length} ref={ref} args={[geometry, foliage, placements.length]} />;
}
