"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Vector3,
} from "three";
import type { WorkSummary } from "@/shared/types";
import { groundFor, makeCoverTexture, makePagesTexture } from "./cover-texture";
import { Grove, bushGeometry, irokoGeometry, palmGeometry, seeded, ukwaGeometry, type Placement } from "./flora";
import {
  EYE,
  SPACING,
  START_Z,
  STUMP_H,
  VIEW_GAP,
  bookSide,
  bookX,
  bookZ,
  cameraZ,
  fireZ,
  pathX,
} from "./path";

/*
 * A moonlit Igbo forest: iroko and oil palm, breadfruit (ukwa) heavy with
 * fruit, red laterite underfoot, fireflies in the dark. The walk starts at a
 * compound gate and ends at the storyteller's fire, where tales by moonlight
 * were told. Trees are low-poly and instanced so a long walk stays cheap.
 */

const NIGHT = "#0c1a18";
const BOOK = { w: 0.92, h: 1.28, d: 0.2 };


function plant(count: number) {
  const rand = seeded(7 + count);
  const near = START_Z + 22;
  const far = fireZ(count) - 26;
  const fire = fireZ(count);
  const trees: Placement[][] = [[], [], []];
  const bushes: Placement[] = [];

  for (let z = near; z > far; z -= 1.25) {
    for (const side of [-1, 1]) {
      const kind = rand() < 0.4 ? 0 : rand() < 0.6 ? 1 : 2;
      let d = 3.7 + Math.pow(rand(), 1.6) * 17;
      if (Math.abs(z - fire) < 8) d = Math.max(d, 7.5); // keep the fire's clearing open
      if (z < fire - 8) d = 0.6 + rand() * 18; // the forest closes in behind the fire
      trees[kind]!.push({ x: pathX(z) + side * d, z: z + (rand() - 0.5) * 1.1, rot: rand() * Math.PI * 2, scale: 0.75 + rand() * 0.55 });
    }
  }
  for (let z = near; z > far; z -= 0.7) {
    for (const side of [-1, 1]) {
      if (rand() < 0.35) continue;
      let d = 3 + rand() * 9;
      if (Math.abs(z - fire) < 6) d = Math.max(d, 5.5);
      bushes.push({ x: pathX(z) + side * d, z: z + (rand() - 0.5), rot: rand() * Math.PI * 2, scale: 0.6 + rand() * 0.8 });
    }
  }
  return { trees, bushes };
}


function Forest({ count }: { count: number }) {
  const geos = useMemo(() => ({ iroko: irokoGeometry(), palm: palmGeometry(), ukwa: ukwaGeometry(), bush: bushGeometry() }), []);
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos]);
  const { trees, bushes } = useMemo(() => plant(count), [count]);
  return (
    <>
      <Grove geometry={geos.iroko} placements={trees[0]!} />
      <Grove geometry={geos.palm} placements={trees[1]!} />
      <Grove geometry={geos.ukwa} placements={trees[2]!} />
      <Grove geometry={geos.bush} placements={bushes} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Ground and the red earth path.

function Ground({ count }: { count: number }) {
  const near = START_Z + 30;
  const far = fireZ(count) - 30;
  const length = near - far;
  const path = useMemo(() => {
    const segs = Math.ceil(length);
    const g = new PlaneGeometry(2.5, length, 4, segs);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.02, (near + far) / 2);
    const pos = g.attributes.position!;
    const rand = seeded(5);
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      const edge = Math.abs(pos.getX(i)) > 1 ? (rand() - 0.5) * 0.35 : 0;
      pos.setX(i, pos.getX(i) + pathX(z) + edge);
    }
    g.computeVertexNormals();
    return g;
  }, [length, near, far]);
  useEffect(() => () => path.dispose(), [path]);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, (near + far) / 2]}>
        <planeGeometry args={[220, length]} />
        <meshStandardMaterial color="#15231a" roughness={1} />
      </mesh>
      <mesh geometry={path}>
        <meshStandardMaterial color="#7a2c14" roughness={1} />
      </mesh>
    </>
  );
}

// ---------------------------------------------------------------------------
// The compound gate at the start: laterite posts, nzu bands, a thatched cap.

function Gate() {
  const z = START_Z - 6;
  const x = pathX(z);
  return (
    <group position={[x, 0, z]}>
      {[-1.7, 1.7].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position={[0, 1.7, 0]}>
            <boxGeometry args={[0.45, 3.4, 0.45]} />
            <meshStandardMaterial color="#9c3b1e" roughness={0.9} />
          </mesh>
          {[0.6, 1.4, 2.2].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.47, 0.08, 0.47]} />
              <meshStandardMaterial color="#efeee9" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 3.55, 0]}>
        <boxGeometry args={[4.3, 0.42, 0.6]} />
        <meshStandardMaterial color="#7a2c14" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.56, 0.31]}>
        <boxGeometry args={[3.6, 0.1, 0.02]} />
        <meshStandardMaterial color="#efeee9" />
      </mesh>
      <mesh position={[0, 4.2, 0]} rotation-y={Math.PI / 4}>
        <coneGeometry args={[3.3, 1.1, 4]} />
        <meshStandardMaterial color="#7d6338" roughness={1} flatShading />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// The storyteller's fire, with stools drawn up around it.

function Fire({ count }: { count: number }) {
  const z = fireZ(count);
  const x = pathX(z);
  const light = useRef<PointLight>(null);
  const flames = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (light.current) light.current.intensity = 55 + Math.sin(t * 9) * 8 + Math.sin(t * 23) * 6;
    flames.current?.children.forEach((c, i) => {
      c.scale.y = 1 + Math.sin(t * (7 + i * 2.3) + i) * 0.18;
      c.rotation.y = t * (0.6 + i * 0.3);
    });
  });
  return (
    <group position={[x, 0, z]}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, (i * Math.PI) / 4]}>
          <cylinderGeometry args={[0.09, 0.11, 1.3, 6]} />
          <meshStandardMaterial color="#2b1b10" roughness={1} />
        </mesh>
      ))}
      <group ref={flames} position={[0, 0.2, 0]}>
        {[
          [0.42, 1.3, "#ff7a1a"],
          [0.3, 1.0, "#ffb02e"],
          [0.16, 0.7, "#ffe08a"],
        ].map(([r, h, c]) => (
          <mesh key={c as string} position={[0, (h as number) / 2, 0]}>
            <coneGeometry args={[r as number, h as number, 7]} />
            <meshBasicMaterial color={c as string} transparent opacity={0.9} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <pointLight ref={light} position={[0, 1.2, 0]} color="#ff9a3c" intensity={55} distance={22} decay={1.6} />
      <Sparkles count={40} scale={[1.2, 3, 1.2]} position={[0, 2, 0]} size={5} speed={1.2} color="#ffb347" />
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        return (
          <mesh key={i} position={[Math.cos(a) * 2.6, 0.25, Math.sin(a) * 2.6]}>
            <cylinderGeometry args={[0.3, 0.34, 0.5, 8]} />
            <meshStandardMaterial color="#4a3423" roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Sky: moon and stars travel with the walker so they never get closer.

function Sky() {
  const group = useRef<Group>(null);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    group.current?.position.set(camera.position.x, 0, camera.position.z);
  });
  return (
    <group ref={group}>
      <mesh position={[-28, 38, -80]}>
        <sphereGeometry args={[5, 32, 16]} />
        <meshBasicMaterial color="#f4efd8" fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[-28, 38, -80.5]}>
        <sphereGeometry args={[9, 32, 16]} />
        <meshBasicMaterial color="#9fb7c9" transparent opacity={0.12} fog={false} />
      </mesh>
      <Stars radius={90} depth={30} count={2500} factor={4} saturation={0} fade speed={0.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// A tale: a book standing on a cut stump beside the path.

const pagesTexture = typeof document !== "undefined" ? makePagesTexture() : null;

function Book({
  work,
  index,
  active,
  onSelect,
}: {
  work: WorkSummary;
  index: number;
  active: boolean;
  onSelect: (i: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const inner = useRef<Group>(null);
  const book = useRef<Mesh>(null);
  const x = bookX(index);
  const z = bookZ(index);
  const side = bookSide(index);
  const baseRot = -side * 0.5;

  const materials = useMemo(() => {
    const cover = makeCoverTexture({ slug: work.slug, title: work.title, author: work.author?.name, coverUrl: work.coverUrl });
    const spine = groundFor(work.slug).spine;
    const pages = new MeshStandardMaterial({ map: pagesTexture, roughness: 0.9 });
    const back = new MeshStandardMaterial({ color: spine, roughness: 0.7 });
    const front = new MeshStandardMaterial({ map: cover, emissiveMap: cover, emissive: "#ffffff", emissiveIntensity: 0.12, roughness: 0.6 });
    // box faces: +x, -x, +y, -y, +z (front), -z (back)
    return [pages, back, pages, pages, front, back];
  }, [work.slug, work.title, work.author?.name, work.coverUrl]);

  useEffect(
    () => () => {
      const front = materials[4]!;
      front.map?.dispose();
      new Set(materials).forEach((m) => m.dispose());
    },
    [materials],
  );

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  useFrame(({ camera, clock }, dt) => {
    const g = inner.current;
    if (!g) return;
    const lit = active || hovered;
    const facing = Math.atan2(camera.position.x - x, camera.position.z - z) - baseRot;
    g.rotation.y = MathUtils.damp(g.rotation.y, lit ? facing : 0, 4, dt);
    const bob = Math.sin(clock.elapsedTime * 1.1 + index) * 0.035;
    g.position.y = MathUtils.damp(g.position.y, STUMP_H + BOOK.h / 2 + 0.08 + (lit ? 0.18 : 0) + bob, 5, dt);
    const s = MathUtils.damp(g.scale.x, hovered ? 1.12 : active ? 1.06 : 1, 6, dt);
    g.scale.setScalar(s);
    const front = (book.current?.material as MeshStandardMaterial[] | undefined)?.[4];
    if (front) front.emissiveIntensity = MathUtils.damp(front.emissiveIntensity, active ? 0.5 : hovered ? 0.35 : 0.12, 4, dt);
  });

  return (
    <group position={[x, 0, z]} rotation-y={baseRot}>
      <mesh position={[0, STUMP_H / 2, 0]}>
        <cylinderGeometry args={[0.4, 0.5, STUMP_H, 9]} />
        <meshStandardMaterial color="#3d2a1b" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, STUMP_H + 0.001, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.4, 9]} />
        <meshStandardMaterial color="#8a6a48" roughness={1} />
      </mesh>
      <group ref={inner} position={[0, STUMP_H + BOOK.h / 2 + 0.08, 0]} rotation-x={-0.06}>
        <mesh
          ref={book}
          material={materials}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = "";
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(index);
          }}
        >
          <boxGeometry args={[BOOK.w, BOOK.h, BOOK.d]} />
        </mesh>
      </group>
    </group>
  );
}

/** A warm lantern glow that drifts to whichever tale the walker faces. */
function Lantern({ active }: { active: number }) {
  const light = useRef<PointLight>(null);
  useFrame((_, dt) => {
    const l = light.current;
    if (!l) return;
    const on = active >= 0;
    const i = Math.max(active, 0);
    const tx = bookX(i) - bookSide(i) * 0.9;
    const tz = bookZ(i) + 1.1;
    l.position.x = MathUtils.damp(l.position.x, tx, 3, dt);
    l.position.z = MathUtils.damp(l.position.z, tz, 3, dt);
    l.intensity = MathUtils.damp(l.intensity, on ? 9 : 0, 3, dt);
  });
  return <pointLight ref={light} position={[0, 2.3, 0]} color="#ffc47a" intensity={0} distance={7} decay={1.8} />;
}

// ---------------------------------------------------------------------------
// The walker: scroll moves them down the path, the pointer turns their head.

function Walker({ progress, count, active }: { progress: RefObject<number>; count: number; active: number }) {
  const look = useRef(new Vector3(pathX(START_Z - 9), 1.6, START_Z - 9));
  const scratch = useRef({ target: new Vector3(), book: new Vector3() });

  useFrame(({ camera, pointer, clock }, dt) => {
    const z = cameraZ(progress.current ?? 0, count);
    const cam = camera.position;
    cam.z = MathUtils.damp(cam.z, z, 3.2, dt);
    cam.x = MathUtils.damp(cam.x, pathX(cam.z) + pointer.x * 0.35, 3, dt);
    cam.y = MathUtils.damp(cam.y, EYE + pointer.y * 0.15 + Math.sin(clock.elapsedTime * 1.4) * 0.02, 3, dt);

    const { target, book } = scratch.current;
    const ahead = cam.z - 9;
    target.set(pathX(ahead), 1.5, ahead);
    if (active >= 0) {
      book.set(bookX(active), STUMP_H + BOOK.h / 2, bookZ(active));
      const dist = Math.abs(cam.z - VIEW_GAP - bookZ(active));
      target.lerp(book, 0.5 * (1 - Math.min(1, dist / (SPACING * 0.75))));
    }
    target.x += pointer.x * 1.2;
    look.current.x = MathUtils.damp(look.current.x, target.x, 3, dt);
    look.current.y = MathUtils.damp(look.current.y, target.y, 3, dt);
    look.current.z = MathUtils.damp(look.current.z, target.z, 3, dt);
    camera.lookAt(look.current);
  });
  return null;
}

// ---------------------------------------------------------------------------

export interface ForestSceneProps {
  works: WorkSummary[];
  progress: RefObject<number>;
  active: number;
  onSelect: (index: number) => void;
  /** Stop rendering while the forest is off-screen or its route is hidden. */
  paused?: boolean;
}

export default function ForestScene({ works, progress, active, onSelect, paused }: ForestSceneProps) {
  const count = works.length;
  const length = START_Z - fireZ(count);
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      dpr={[1, 1.75]}
      camera={{ position: [pathX(START_Z), EYE, START_Z], fov: 55, near: 0.1, far: 140 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      <color attach="background" args={[NIGHT]} />
      <fog attach="fog" args={[NIGHT, 7, 46]} />
      <hemisphereLight args={["#3b5578", "#1a120c", 1.1]} />
      <ambientLight intensity={0.15} color="#8fa8c8" />
      <directionalLight position={[-12, 22, 8]} intensity={1.5} color="#cfe0ff" />

      <Sky />
      <Ground count={count} />
      <Forest count={count} />
      <Gate />
      <Fire count={count} />
      <Lantern active={active} />
      <Sparkles
        count={Math.min(700, Math.round(length * 1.6))}
        scale={[18, 4, length]}
        position={[0, 2.1, START_Z - length / 2]}
        size={6}
        speed={0.35}
        noise={1.2}
        color="#ffd27a"
      />

      {works.map((work, i) => (
        <Book key={work.id} work={work} index={i} active={i === active} onSelect={onSelect} />
      ))}

      <Walker progress={progress} count={count} active={active} />
    </Canvas>
  );
}
