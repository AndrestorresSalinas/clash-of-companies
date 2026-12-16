"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Instance, Instances, Lightformer, MeshReflectorMaterial, OrbitControls, Sky } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { CityVisual, CityZone } from "../City";
import { CORE_SLOTS, MAP_SIZE, ROADS, TRUCK_LOOP, allFootprints, type CoreSlotId, type Rect } from "@/engine/layout";
import { STRUCTURES, MAX_STRUCTURE_LEVEL, type StructureId } from "@/engine/structures";
import { BRANCH_IDS, type BaseSlot, type Marker } from "./shared";
import { BioLab, Car, Crane, EmptyPlot, Factory, FleetDepot, HQBuilding, LoopPlant, PowerYard, StructureModel, Tree } from "./models";
import { asphaltTexture, fbm, grassTexture, ridged, rng, rockTexture, smoothstep } from "./textures";

export interface Base3DProps {
  v: CityVisual;
  structures?: Record<string, number>;
  uncollected?: Record<string, number>;
  onCollect?: (id: string) => void;
  onSelect?: (z: CityZone) => void;
  /** When set, empty and upgradeable plots show a build button. */
  onPlot?: (id: StructureId) => void;
  plotCosts?: Partial<Record<StructureId, number | null>>;
  markers?: Partial<Record<BaseSlot, Marker>>;
  scanning?: BaseSlot | null;
  autoRotate?: boolean;
  /** Start further away (used for small previews). */
  far?: boolean;
  /** Non-interactive cinematic background (landing page): slow orbit, no labels. */
  showcase?: boolean;
  /** "island" (default): stylised floating island on a transparent background. "valley": realistic alpine valley. */
  scenery?: "island" | "valley";
  /** Show level labels on buildings (default true). */
  labels?: boolean;
  className?: string;
}

const HALF = MAP_SIZE / 2;
const SUN: [number, number, number] = [60, 45, 30];
const LAKE = { x: -48, z: -40, rx: 46, rz: 20 };

const center = (r: Rect): [number, number, number] => [r.x + r.w / 2 - HALF, 0, r.y + r.d / 2 - HALF];

/* ---------------- landscape ---------------- */
function terrainHeight(x: number, z: number) {
  const r = Math.max(Math.abs(x), Math.abs(z));
  const t = smoothstep(HALF + 3, HALF + 40, r);
  let h = t * fbm(x / 45 + 10, z / 45 + 10, 5) * 14;
  const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  h = h * smoothstep(0.85, 1.4, e) - (1 - smoothstep(0.6, 1.05, e)) * 3;
  return h - 0.06; // meadow sits flush with the campus
}

function Terrain() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 900, 220, 220);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);
      const n = fbm(x / 18, z / 18, 3);
      const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
      if (e < 1.12 && h < 0.2) c.set("#c8b98d").lerp(new THREE.Color("#8d7c5a"), smoothstep(-0.5, -2.5, h));
      else c.setRGB(0.19 + n * 0.1, 0.38 + n * 0.15 - Math.min(0.1, Math.max(0, h) / 80), 0.11 + n * 0.05);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.97} />
    </mesh>
  );
}

const PEAKS: [number, number, number, number][] = [
  [-180, -150, 70, 85], [-80, -230, 85, 120], [30, -260, 75, 100], [-270, -50, 80, 95], [-280, 90, 65, 75],
  [130, -230, 65, 85], [-170, -290, 95, 140], [-320, -200, 95, 125], [230, -170, 60, 65], [-240, 220, 60, 60],
  [250, 220, 55, 45], [300, 40, 60, 55], [60, 300, 60, 50], [-60, 320, 70, 60],
];

function Mountains() {
  const geo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    PEAKS.forEach(([px, pz, rad, hgt], k) => {
      const g = new THREE.ConeGeometry(rad, hgt, 72, 36, true);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const lv = (y + hgt / 2) / hgt;
        const a = Math.atan2(z, x);
        const rn = ridged(Math.cos(a) * 2.2 + k * 7, Math.sin(a) * 2.2 + lv * 3 + k, 5);
        const f = 0.55 + rn * 0.75;
        pos.setXYZ(i, x * f, y + (rn - 0.5) * hgt * 0.22 * (1 - lv), z * f);
      }
      g.translate(px, hgt / 2 - 12, pz);
      g.computeVertexNormals();
      const nrm = g.attributes.normal as THREE.BufferAttribute;
      const colors = new Float32Array(pos.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const lv = (pos.getY(i) + 12) / hgt;
        const ny = nrm.getY(i);
        const n = fbm(pos.getX(i) / 9, pos.getZ(i) / 9, 3);
        if (lv > 0.6 + n * 0.2 && ny > 0.45) c.setRGB(0.95, 0.97, 1.0);
        else if (lv < 0.16 + n * 0.08) c.setRGB(0.22, 0.34, 0.2);
        else c.setRGB(0.27 + n * 0.12, 0.27 + n * 0.1, 0.3 + n * 0.1);
        colors.set([c.r, c.g, c.b], i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geos.push(g);
    });
    return geos;
  }, []);
  return (
    <group>
      {geo.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial vertexColors roughness={0.92} flatShading={false} />
        </mesh>
      ))}
    </group>
  );
}

function Lake() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAKE.x, -1.25, LAKE.z]}>
      <planeGeometry args={[LAKE.rx * 2.4, LAKE.rz * 2.4]} />
      <MeshReflectorMaterial
        blur={[400, 120]} resolution={512} mixBlur={0.9} mixStrength={2.2} roughness={0.35}
        depthScale={0.4} minDepthThreshold={0.4} maxDepthThreshold={1.2} color="#1f8fa3" metalness={0.5} mirror={0.8}
      />
    </mesh>
  );
}

/** Instanced forest around the campus. */
function Forest() {
  const spots = useMemo(() => {
    const r = rng(42);
    const out: { p: [number, number, number]; s: number; pine: boolean }[] = [];
    for (let i = 0; out.length < 900 && i < 6000; i++) {
      const a = r() * Math.PI * 2, d = HALF + 6 + Math.pow(r(), 0.7) * 150;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
      if (e < 1.2) continue;
      if (fbm(x / 30, z / 30, 3) < 0.42) continue; // clearings
      out.push({ p: [x, terrainHeight(x, z), z], s: 0.9 + r() * 1.4, pine: d > 40 || r() < 0.4 });
    }
    return out;
  }, []);
  const pines = spots.filter((t) => t.pine), round = spots.filter((t) => !t.pine);
  return (
    <group>
      <Instances limit={pines.length} castShadow>
        <coneGeometry args={[0.55, 2.0, 8]} />
        <meshStandardMaterial color="#2a5530" roughness={0.95} />
        {pines.map((t, i) => <Instance key={i} position={[t.p[0], t.p[1] + 1.2 * t.s, t.p[2]]} scale={t.s} />)}
      </Instances>
      <Instances limit={round.length} castShadow>
        <icosahedronGeometry args={[0.7, 1]} />
        <meshStandardMaterial color="#3f7a34" roughness={0.95} />
        {round.map((t, i) => <Instance key={i} position={[t.p[0], t.p[1] + 1.1 * t.s, t.p[2]]} scale={t.s} />)}
      </Instances>
      <Instances limit={spots.length}>
        <cylinderGeometry args={[0.08, 0.1, 1, 6]} />
        <meshStandardMaterial color="#5a3e26" roughness={1} />
        {spots.map((t, i) => <Instance key={i} position={[t.p[0], t.p[1] + 0.4 * t.s, t.p[2]]} scale={[t.s, t.s * 0.8, t.s]} />)}
      </Instances>
    </group>
  );
}

function Clouds() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.004; });
  const puffs = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: 14 }).map(() => {
      const a = r() * Math.PI * 2, d = 120 + r() * 160;
      return { p: [Math.cos(a) * d, 70 + r() * 40, Math.sin(a) * d] as [number, number, number], s: 8 + r() * 10 };
    });
  }, []);
  return (
    <group ref={ref}>
      {puffs.map((c, i) => (
        <group key={i} position={c.p}>
          {[[0, 0, 0, 1], [1.1, -0.2, 0.3, 0.75], [-1.0, -0.25, -0.2, 0.7], [0.3, 0.35, -0.6, 0.6]].map(([x, y, z, s], j) => (
            <mesh key={j} position={[x * c.s, y * c.s, z * c.s]} scale={c.s * s}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={1} transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}


/* ---------------- floating island ---------------- */
const ISLAND_HALF = HALF + 1.6;
const ISLAND_DEPTH = 16;

/** Rocky, layered underside tapering to a point, like a chunk of earth lifted out of the ground. */
function IslandUnderside() {
  const geo = useMemo(() => {
    const U = 128, V = 40;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const c = new THREE.Color();
    const layers = ["#b07a45", "#9a6538", "#c48a52", "#8a5630", "#9a8a7a", "#857565"];
    for (let j = 0; j <= V; j++) {
      const t = j / V;
      for (let i = 0; i < U; i++) {
        const u = i / U;
        // walk the square perimeter
        const side = Math.floor(u * 4), f = (u * 4) % 1;
        const sq = [[-1 + 2 * f, -1], [1, -1 + 2 * f], [1 - 2 * f, 1], [-1, 1 - 2 * f]][side];
        const n = fbm(u * 18 + 3, t * 4 + 1, 4);
        // straight layered cliff for the top third, then a rocky taper to a point
        const CLIFF = 0.32;
        const taper = t < CLIFF ? 1 - t * 0.12 : (1 - CLIFF * 0.12) * Math.pow(1 - (t - CLIFF) / (1 - CLIFF), 0.75);
        const jag = t < 0.04 ? 1 : t < CLIFF ? 0.985 + n * 0.04 : 0.88 + n * 0.24;
        const k = ISLAND_HALF * taper * jag;
        const round = 0.88 + 0.12 * Math.cos(f * Math.PI * 2); // soften the corners lower down
        const kk = t < CLIFF ? k : k * THREE.MathUtils.lerp(1, round, (t - CLIFF) / (1 - CLIFF));
        const y = -0.5 - (t < CLIFF ? t * ISLAND_DEPTH : CLIFF * ISLAND_DEPTH + (t - CLIFF) * ISLAND_DEPTH * (0.8 + n * 0.4));
        pos.push(sq[0] * kk, t === 0 ? -0.5 : y, sq[1] * kk);
        if (t < 0.07) c.set("#3c7a2c");
        else {
          const band = Math.floor(t * 14 + n * 1.6);
          c.set(t > 0.5 ? layers[4 + (band % 2)] : layers[band % 4]);
          c.offsetHSL(0, 0, (n - 0.5) * 0.12);
        }
        col.push(c.r, c.g, c.b);
      }
    }
    const tip = pos.length / 3;
    pos.push(0, -0.5 - ISLAND_DEPTH * 1.05, 0); col.push(0.33, 0.29, 0.26);
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const a = j * U + i, b = j * U + ((i + 1) % U), c2 = (j + 1) * U + i, d = (j + 1) * U + ((i + 1) % U);
      idx.push(a, c2, b, b, c2, d);
    }
    for (let i = 0; i < U; i++) idx.push(V * U + i, tip, V * U + ((i + 1) % U));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={0.95} flatShading side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Grass rim around the campus, with trees, rocks and a little waterfall off one edge. */
function IslandRim() {
  const grass = useMemo(() => grassTexture([8, 8]), []);
  const trees = useMemo(() => {
    const r = rng(77);
    const out: { p: [number, number, number]; s: number; pine: boolean; seed: number }[] = [];
    for (let i = 0; out.length < 46 && i < 800; i++) {
      const a = r() * 4, f = (a % 1) * 2 - 1, side = Math.floor(a);
      const d = HALF + 0.35 + r() * 1.0;
      const [x, z] = [[f * d, -d], [d, f * d], [f * d, d], [-d, f * d]][side];
      if (side === 2 && x > 3 && x < 7) continue; // keep the waterfall clear
      out.push({ p: [x, 0, z], s: 0.8 + r() * 0.6, pine: r() < 0.45, seed: 200 + i });
    }
    return out;
  }, []);
  const rocks = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 7 }).map(() => {
      const a = r() * Math.PI * 2, d = ISLAND_HALF + 4 + r() * 6;
      return { p: [Math.cos(a) * d, -3 - r() * 7, Math.sin(a) * d] as [number, number, number], s: 0.5 + r() * 1.2, sp: 0.3 + r() * 0.6 };
    });
  }, []);
  const rockRef = useRef<THREE.Group>(null);
  const fall = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    rockRef.current?.children.forEach((c, i) => { c.position.y = rocks[i].p[1] + Math.sin(t * rocks[i].sp + i) * 0.4; c.rotation.y = t * 0.1 * rocks[i].sp; });
    if (fall.current?.map) fall.current.map.offset.y = -t * 0.6;
  });
  const waterTex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 32; cv.height = 128;
    const ctx = cv.getContext("2d")!;
    const gr = ctx.createLinearGradient(0, 0, 32, 0);
    gr.addColorStop(0, "#5fd6ff"); gr.addColorStop(0.5, "#c9f4ff"); gr.addColorStop(1, "#5fd6ff");
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 32, 128);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 26; i++) ctx.fillRect((i * 13) % 32, (i * 37) % 128, 2, 10 + (i % 4) * 4);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2);
    return t;
  }, []);
  return (
    <group>
      {/* grass ring (campus plateau covers the middle) */}
      <mesh position={[0, -0.26, 0]} receiveShadow castShadow>
        <boxGeometry args={[ISLAND_HALF * 2, 0.5, ISLAND_HALF * 2]} />
        <meshStandardMaterial map={grass} color="#6aa84a" roughness={0.95} />
      </mesh>
      {trees.map((t, i) => <Tree key={i} p={t.p} s={t.s} kind={t.pine ? "pine" : "round"} seed={t.seed} />)}
      {/* pond + waterfall */}
      <mesh position={[5, 0.012, ISLAND_HALF - 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 1.6]} />
        <meshStandardMaterial color="#3cc6e8" roughness={0.15} metalness={0.2} />
      </mesh>
      <mesh position={[5, -5.5, ISLAND_HALF + 0.08]}>
        <planeGeometry args={[1.6, 11]} />
        <meshStandardMaterial ref={fall} map={waterTex} transparent opacity={0.85} roughness={0.2} emissive="#7fdcff" emissiveIntensity={0.25} />
      </mesh>
      <group ref={rockRef}>
        {rocks.map((r, i) => (
          <group key={i} position={r.p} scale={r.s}>
            <mesh castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#6a5446" roughness={0.95} flatShading /></mesh>
            <mesh position={[0, 0.75, 0]} scale={[1.05, 0.3, 1.05]}><dodecahedronGeometry args={[0.9, 0]} /><meshStandardMaterial color="#4f9a3a" roughness={1} flatShading /></mesh>
          </group>
        ))}
      </group>
      {/* soft glow below the island */}
      <mesh position={[0, -ISLAND_DEPTH - 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[ISLAND_HALF * 1.3, 48]} />
        <meshBasicMaterial color="#2ED3E6" transparent opacity={0.08} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ---------------- campus ---------------- */
function Plateau({ hedges, island }: { hedges: number; island?: boolean }) {
  const grass = useMemo(() => grassTexture([6, 6]), []);
  const rock = useMemo(() => rockTexture([6, 1]), []);
  const sides = <meshStandardMaterial map={rock} roughness={0.95} />;
  const perimeter = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < MAP_SIZE; i++) out.push([i - HALF + 0.5, 0, -HALF + 0.25]);
    for (let i = 0; i < MAP_SIZE; i++) out.push([HALF - 0.25, 0, i - HALF + 0.5]);
    for (let i = MAP_SIZE - 1; i >= 0; i--) out.push([i - HALF + 0.5, 0, HALF - 0.25]);
    for (let i = MAP_SIZE - 1; i >= 0; i--) out.push([-HALF + 0.25, 0, i - HALF + 0.5]);
    return out;
  }, []);
  return (
    <group>
      <mesh position={island ? [0, -0.06, 0] : [0, -1, 0]} receiveShadow castShadow>
        <boxGeometry args={island ? [MAP_SIZE, 0.12, MAP_SIZE] : [MAP_SIZE, 2, MAP_SIZE]} />
        {sides}
        {/* box material order: +x, -x, +y, -y, +z, -z */}
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MAP_SIZE, MAP_SIZE]} />
        <meshStandardMaterial map={grass} roughness={0.95} />
      </mesh>
      {perimeter.slice(0, hedges).map((p, i) => (
        <mesh key={i} position={[p[0], 0.22, p[2]]} castShadow receiveShadow>
          <boxGeometry args={[i % MAP_SIZE === MAP_SIZE - 1 ? 0.5 : 1.0, 0.44, 0.5]} />
          <meshStandardMaterial map={grass} color="#3d6f2a" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Roads() {
  const asphalt = useMemo(() => asphaltTexture([4, 4]), []);
  return (
    <group>
      {ROADS.map((r, i) => {
        const [x, , z] = center(r);
        const horiz = r.w > r.d;
        const len = horiz ? r.w : r.d;
        return (
          <group key={i} position={[x, 0.02, z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[r.w, r.d]} />
              <meshStandardMaterial map={asphalt} roughness={0.9} />
            </mesh>
            {Array.from({ length: Math.floor(len / 1.2) }).map((_, k) => {
              const o = -len / 2 + 0.6 + k * 1.2;
              return (
                <mesh key={k} position={horiz ? [o, 0.005, 0] : [0, 0.005, o]} rotation={[-Math.PI / 2, 0, horiz ? 0 : Math.PI / 2]}>
                  <planeGeometry args={[0.5, 0.06]} />
                  <meshStandardMaterial color="#f1ead2" roughness={0.6} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

function Trucks({ n, ev }: { n: number; ev: boolean }) {
  const pts = useMemo(() => [...TRUCK_LOOP, TRUCK_LOOP[0]].map(([x, z]) => new THREE.Vector3(x - HALF, 0, z - HALF)), []);
  const lengths = useMemo(() => pts.slice(1).map((p, i) => p.distanceTo(pts[i])), [pts]);
  const total = lengths.reduce((a, b) => a + b, 0);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((s) => {
    refs.current.forEach((g, i) => {
      if (!g) return;
      let d = ((s.clock.elapsedTime * 1.6 + (i * total) / n) % total + total) % total;
      let seg = 0;
      while (d > lengths[seg]) { d -= lengths[seg]; seg++; }
      const a = pts[seg], b = pts[seg + 1];
      g.position.lerpVectors(a, b, d / lengths[seg]);
      g.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    });
  });
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }}>
          <group position={[0, 0, 0.18]}>
            <mesh position={[0.32, 0.22, 0]} castShadow><boxGeometry args={[0.28, 0.32, 0.3]} /><meshPhysicalMaterial color={ev ? "#f4f6f4" : "#e2702f"} metalness={0.4} roughness={0.3} clearcoat={1} /></mesh>
            <mesh position={[-0.12, 0.25, 0]} castShadow><boxGeometry args={[0.62, 0.38, 0.32]} /><meshStandardMaterial color={ev ? "#e9efe9" : "#d8d4cc"} roughness={0.5} /></mesh>
            {ev && <mesh position={[-0.12, 0.25, 0.165]}><boxGeometry args={[0.6, 0.06, 0.005]} /><meshStandardMaterial color="#6FDC1E" emissive="#6FDC1E" emissiveIntensity={0.6} /></mesh>}
          </group>
        </group>
      ))}
    </group>
  );
}

/* ---------------- HUD: DOM overlay projected from 3D anchors ---------------- */
interface Anchor {
  key: string;
  pos: [number, number, number];
  kind: "bubble" | "tag" | "pop";
  label: string;
  color: string;
  onClick?: () => void;
}

type ElMap = React.MutableRefObject<Record<string, HTMLElement | null>>;

/** Moves overlay elements to the screen position of their 3D anchor every frame (no React re-render). */
function Projector({ anchors, els }: { anchors: Anchor[]; els: ElMap }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const a of anchors) {
      const el = els.current[a.key];
      if (!el) continue;
      v.set(a.pos[0], a.pos[1], a.pos[2]);
      const dist = camera.position.distanceTo(v);
      v.project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) { el.style.visibility = "hidden"; continue; }
      const x = ((v.x + 1) / 2) * size.width, y = ((1 - v.y) / 2) * size.height;
      const k = THREE.MathUtils.clamp(30 / dist, 0.45, 1.25);
      el.style.visibility = "visible";
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${k})`;
      el.style.zIndex = String(Math.round((1 - v.z) * 10000));
    }
  });
  return null;
}

function Overlay({ anchors, els }: { anchors: Anchor[]; els: ElMap }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {anchors.map((a) => (
        <div key={a.key} ref={(el) => { els.current[a.key] = el; }} className="absolute left-0 top-0" style={{ visibility: "hidden" }}>
          {a.kind === "bubble" && (
            <button
              onClick={(e) => { e.stopPropagation(); a.onClick?.(); }}
              className="pointer-events-auto animate-[float_2.4s_ease-in-out_infinite] whitespace-nowrap rounded-full bg-midnight/85 px-3 py-1.5 font-display text-lg text-white ring-[3px] transition hover:scale-110"
              style={{ boxShadow: `0 4px 0 rgba(0,0,0,0.5), 0 0 18px ${a.color}`, ["--tw-ring-color" as string]: a.color }}
            >
              {a.label}
            </button>
          )}
          {a.kind === "tag" && (
            <div className="whitespace-nowrap rounded-full px-2.5 py-0.5 font-display text-sm text-midnight" style={{ background: a.color, boxShadow: "0 3px 0 rgba(0,0,0,0.45)" }}>{a.label}</div>
          )}
          {a.kind === "pop" && <div className="animate-[floatUp_1.2s_ease-out_forwards] font-display text-4xl text-lime text-outline">{a.label}</div>}
        </div>
      ))}
    </div>
  );
}

function ScanBeam({ pos }: { pos: [number, number, number] }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!ring.current) return;
    ring.current.rotation.z = s.clock.elapsedTime * 2;
    const k = 1 + Math.sin(s.clock.elapsedTime * 4) * 0.15;
    ring.current.scale.set(k, k, 1);
  });
  return (
    <group position={pos}>
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[1.6, 1.9, 8, 32, 1, true]} />
        <meshBasicMaterial color="#2ED3E6" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={ring} position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.7, 1.95, 48, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color="#2ED3E6" transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

/* ---------------- camera ---------------- */
function CameraRig({ autoRotate, far, locked, island }: { autoRotate?: boolean; far?: boolean; locked?: boolean; island?: boolean }) {
  const ref = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  // pull back on tall/narrow screens so the whole island stays in frame
  const fit = island ? Math.max(1, Math.pow(1.3 / Math.max(0.3, size.width / Math.max(1, size.height)), 0.8)) : 1;
  useEffect(() => {
    if (locked && island) {
      camera.position.set(33, 25, 33);
      ref.current?.target.set(0, -4, 0);
    } else if (locked) {
      camera.position.set(34, 17, 34);
      ref.current?.target.set(0, 7.5, 0);
    } else if (island) {
      const d = (far ? 50 : 42) * fit;
      camera.position.set(d * 0.68, d * 0.55, d * 0.68);
      ref.current?.target.set(0, -1, 0);
    } else {
      const d = far ? 44 : 34;
      camera.position.set(d * 0.74, d * 0.36, d * 0.74);
      ref.current?.target.set(0, 1.5, 0);
    }
    ref.current?.update();
  }, [camera, far, locked, island, fit]);
  return (
    <OrbitControls
      ref={ref}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={12}
      maxDistance={island ? 95 : 80}
      minPolarAngle={0.25}
      maxPolarAngle={1.4}
      autoRotate={autoRotate}
      autoRotateSpeed={locked ? 0.35 : 0.5}
      enableZoom={!locked}
      enableRotate={!locked}
      enablePan={!locked}
      screenSpacePanning={false}
      onChange={() => {
        const c = ref.current;
        if (!c) return;
        const t = c.target;
        const clamped = new THREE.Vector3(THREE.MathUtils.clamp(t.x, -HALF, HALF), THREE.MathUtils.clamp(t.y, island ? -6 : 0, 8), THREE.MathUtils.clamp(t.z, -HALF, HALF));
        if (!clamped.equals(t)) {
          const delta = clamped.clone().sub(t);
          t.copy(clamped);
          c.object.position.add(delta);
        }
      }}
    />
  );
}

/* ---------------- main scene ---------------- */
function slotTop(v: CityVisual, id: CoreSlotId) {
  const t: Record<CoreSlotId, number> = {
    hq: 0.9 + Math.max(3, Math.min(14, v.hqFloors)) * 0.62 + 2.2, factory: 4.6, energy: 3.6, circular: 3.0, logistics: 2.6, bio: 2.4,
  };
  return t[id];
}

const branchLevel = (v: CityVisual, b: string) => (BRANCH_IDS[b] ?? []).filter((id) => v.status[id] === "active").length;

function Scene(p: Base3DProps & { tap: (slot: CoreSlotId) => void; anchors: Anchor[]; els: ElMap }) {
  const { v, tap } = p;
  const st = (id: string) => v.status[id] ?? "none";
  const level = (b: string) => (BRANCH_IDS[b] ?? []).filter((id) => v.status[id] === "active").length;
  const building = (b: string) => (BRANCH_IDS[b] ?? []).some((id) => v.status[id] === "building");
  const hedges = Math.round((v.esg / 100) * 4 * MAP_SIZE);
  const dirty = v.fossil || v.carbonScore < 45;

  const trees = useMemo(() => {
    const taken = new Set<string>();
    for (const { r } of allFootprints()) for (let x = r.x - 0; x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.d; y++) taken.add(`${x},${y}`);
    const r = rng(5);
    const count = Math.round(10 + (v.esg / 100) * 60);
    const out: { p: [number, number, number]; s: number; pine: boolean; seed: number }[] = [];
    for (let i = 0; out.length < count && i < 3000; i++) {
      const x = 1 + Math.floor(r() * (MAP_SIZE - 2)), y = 1 + Math.floor(r() * (MAP_SIZE - 2));
      if (taken.has(`${x},${y}`)) continue;
      taken.add(`${x},${y}`);
      out.push({ p: [x - HALF + 0.3 + r() * 0.4, 0, y - HALF + 0.3 + r() * 0.4], s: 0.7 + r() * 0.5, pine: r() < 0.3, seed: i });
    }
    return out;
  }, [v.esg]);

  const hover = (on: boolean) => (e: ThreeEvent<PointerEvent>) => {
    if (!p.onSelect && !p.onCollect) return;
    e.stopPropagation();
    document.body.style.cursor = on ? "pointer" : "";
  };

  const island = p.scenery !== "valley";
  return (
    <>
      {!island && <color attach="background" args={["#a9d4ef"]} />}
      {!island && <fog attach="fog" args={["#d4e6f1", 140, 760]} />}
      {!island && <Sky distance={4500} sunPosition={SUN} turbidity={4} rayleigh={1.1} mieCoefficient={0.004} mieDirectionalG={0.86} />}
      <hemisphereLight args={["#e4f2ff", island ? "#6b5a8a" : "#53703a", island ? 0.9 : 0.65]} />
      <directionalLight
        position={SUN} intensity={2.8} color="#fff2df" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-camera-near={1} shadow-camera-far={200}
      />
      {island && <directionalLight position={[35, -12, 45]} intensity={1.6} color="#ffd9b0" />}
      {island && <directionalLight position={[-40, -6, 10]} intensity={0.7} color="#9fd8ff" />}
      <Environment resolution={128} frames={1} background={false}>
        <Lightformer form="rect" intensity={2.5} color="#cfe9ff" position={[0, 8, -10]} scale={[30, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8fb37a" position={[0, -6, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="circle" intensity={6} color="#fff1d6" position={SUN} scale={6} />
        <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[-12, 4, 10]} scale={[10, 6, 1]} />
      </Environment>

      {island ? (
        <>
          <IslandUnderside />
          <IslandRim />
        </>
      ) : (
        <>
          <Terrain />
          <Mountains />
          <Lake />
          <Forest />
          <Clouds />
        </>
      )}
      <Plateau hedges={hedges} island={island} />
      <Roads />

      {trees.map((t, i) => <Tree key={i} p={t.p} s={t.s} kind={t.pine ? "pine" : "round"} seed={t.seed} />)}

      {/* core buildings */}
      {CORE_SLOTS.map((s) => {
        const pos = center(s);

        return (
          <group key={s.id} position={pos}>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[s.w - 0.05, s.d - 0.05]} />
              <meshStandardMaterial color="#cdc8bd" roughness={0.9} />
            </mesh>
            <group onClick={(e) => { e.stopPropagation(); tap(s.id); }} onPointerOver={hover(true)} onPointerOut={hover(false)}>
              {s.id === "hq" && <HQBuilding w={s.w} d={s.d} floors={v.hqFloors} roofGarden={v.roofGarden} />}
              {s.id === "factory" && <Factory w={s.w} d={s.d} lines={v.capacityLines} dirty={dirty} />}
              {s.id === "energy" && <PowerYard w={s.w} d={s.d} st={st} />}
              {s.id === "circular" && <LoopPlant w={s.w} d={s.d} level={level("circular")} />}
              {s.id === "logistics" && <FleetDepot w={s.w} d={s.d} ev={st("ev_fleet") === "active"} />}
              {s.id === "bio" && <BioLab w={s.w} d={s.d} level={level("bio")} />}
            </group>
            {building(s.id) && <group position={[-s.w / 2 + 0.3, 0, -s.d / 2 + 0.3]}><Crane h={5} /></group>}
            {p.scanning === s.id && <ScanBeam pos={[0, 0, 0]} />}
          </group>
        );
      })}

      {/* eco structures */}
      {STRUCTURES.map((def) => {
        const lv = p.structures?.[def.id] ?? 0;
        const pos = center(def.plot);
        return (
          <group key={def.id} position={pos}>
            <group onClick={(e) => { if (p.onPlot) { e.stopPropagation(); p.onPlot(def.id); } }} onPointerOver={p.onPlot ? hover(true) : undefined} onPointerOut={p.onPlot ? hover(false) : undefined}>
              {lv > 0 ? <StructureModel id={def.id} level={lv} w={def.plot.w} d={def.plot.d} /> : <EmptyPlot w={def.plot.w} d={def.plot.d} />}
            </group>
          </group>
        );
      })}

      <Trucks n={Math.max(1, Math.min(5, v.trucks))} ev={st("ev_fleet") === "active"} />
      <Car p={[-HALF + 4.5, 0.02, -HALF + 10]} color="#c43c3c" rot={Math.PI / 2} />

      <Projector anchors={p.anchors} els={p.els} />
      <CameraRig autoRotate={p.autoRotate || p.showcase} far={p.far} locked={p.showcase} island={island} />
    </>
  );
}

function buildAnchors(p: Base3DProps, pops: { id: number; slot: CoreSlotId; amount: number }[], tap: (s: CoreSlotId) => void): Anchor[] {
  const out: Anchor[] = [];
  const { v } = p;
  for (const s of CORE_SLOTS) {
    const [x, , z] = center(s);
    const top = slotTop(v, s.id);
    const lv = s.id === "hq" ? Math.max(1, Math.min(9, v.hqFloors - 2)) : s.id === "factory" ? 1 + v.capacityLines : branchLevel(v, s.id);
    const amt = Math.floor(p.uncollected?.[s.id] ?? 0);
    const mk = p.markers?.[s.id];
    if (mk) out.push({ key: `mk-${s.id}`, pos: [x, top, z], kind: "tag", label: mk.label, color: mk.color });
    else if (lv > 0 && p.labels !== false) out.push({ key: `lv-${s.id}`, pos: [x, top - 0.9, z], kind: "tag", label: `${s.label} · Lv ${lv}`, color: s.id === "hq" ? "#6FDC1E" : "#FBF8F1" });
    if (amt > 0 && p.onCollect) out.push({ key: `col-${s.id}`, pos: [x, top + 0.6, z], kind: "bubble", label: `🌿 ${amt}`, color: "#6FDC1E", onClick: () => tap(s.id) });
  }
  for (const def of STRUCTURES) {
    const lv = p.structures?.[def.id] ?? 0;
    const [x, , z] = center(def.plot);
    if (p.onPlot && lv === 0) out.push({ key: `pl-${def.id}`, pos: [x, 1.2, z], kind: "bubble", label: `${def.icon} ${p.plotCosts?.[def.id] ?? def.cost}🌿`, color: "#FFC233", onClick: () => p.onPlot!(def.id) });
    else if (p.onPlot && lv < MAX_STRUCTURE_LEVEL) out.push({ key: `up-${def.id}`, pos: [x, 2.4, z], kind: "bubble", label: `${def.icon} Lv ${lv} ⬆`, color: "#2ED3E6", onClick: () => p.onPlot!(def.id) });
    else if (lv > 0 && p.labels !== false) out.push({ key: `st-${def.id}`, pos: [x, 2.3, z], kind: "tag", label: `${def.icon} Lv ${lv}`, color: "#FBF8F1" });
  }
  for (const q of pops) {
    const s = CORE_SLOTS.find((c) => c.id === q.slot)!;
    const [x, , z] = center(s);
    out.push({ key: `pop-${q.id}`, pos: [x, slotTop(v, q.slot) + 1.5, z], kind: "pop", label: `+${q.amount}`, color: "#6FDC1E" });
  }
  return out;
}

export default function Base3D(props: Base3DProps) {
  const [pops, setPops] = useState<{ id: number; slot: CoreSlotId; amount: number }[]>([]);
  const els = useRef<Record<string, HTMLElement | null>>({});
  const tap = (slot: CoreSlotId) => {
    const amt = Math.floor(props.uncollected?.[slot] ?? 0);
    if (props.onCollect && amt > 0) {
      props.onCollect(slot);
      const id = Date.now();
      setPops((ps) => [...ps, { id, slot, amount: amt }]);
      setTimeout(() => setPops((ps) => ps.filter((q) => q.id !== id)), 1300);
      return;
    }
    props.onSelect?.(slot);
  };
  const anchors = props.showcase ? [] : buildAnchors(props, pops, tap);
  const island = props.scenery !== "valley";
  return (
    <div className={`relative isolate overflow-hidden ${props.showcase ? "" : "rounded-3xl ring-[3px] ring-midnight"} ${props.className ?? ""}`}>
      {!props.showcase && (
        <div className={`absolute inset-0 -z-10 ${island ? "island-sky" : "bg-gradient-to-b from-[#a9d4ef] via-[#cfe2ee] to-[#4f8a3a]"}`} />
      )}
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [25, 12, 25], fov: 42, near: 0.5, far: 1400 }}
        gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
        fallback={<div className="flex h-full items-center justify-center bg-ink p-6 text-center text-sm text-cream/70">Your browser can&apos;t show the 3D campus (WebGL is off).</div>}
        onPointerMissed={() => { document.body.style.cursor = ""; }}
      >
        <Scene {...props} tap={tap} anchors={anchors} els={els} />
      </Canvas>
      <Overlay anchors={anchors} els={els} />
    </div>
  );
}
