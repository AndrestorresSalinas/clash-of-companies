"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { concreteTexture, rng, windowTextures, woodTexture } from "./textures";

type V3 = [number, number, number];

/* ---------- materials ---------- */
function Concrete({ color = "#d9d5cc", repeat = [1, 1] as [number, number] }) {
  const map = useMemo(() => concreteTexture(repeat), [repeat]);
  return <meshStandardMaterial map={map} color={color} roughness={0.85} metalness={0.05} />;
}
export const Glass = ({ tint = "#cfeaff", opacity = 0.35 }: { tint?: string; opacity?: number }) => (
  <meshPhysicalMaterial color={tint} metalness={0.1} roughness={0.04} transmission={0.85} thickness={0.4} transparent opacity={opacity} ior={1.45} envMapIntensity={1.4} />
);
const Metal = ({ color = "#aab3bb", rough = 0.35 }) => <meshStandardMaterial color={color} metalness={0.85} roughness={rough} envMapIntensity={1.2} />;
const Paint = ({ color, rough = 0.6 }: { color: string; rough?: number }) => <meshStandardMaterial color={color} roughness={rough} metalness={0.1} />;

function B({ p, s, children, r }: { p: V3; s: V3; children: React.ReactNode; r?: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      {children}
    </mesh>
  );
}
function Cyl({ p, r, h, children, seg = 24, rot }: { p: V3; r: number; h: number; children: React.ReactNode; seg?: number; rot?: V3 }) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, h, seg]} />
      {children}
    </mesh>
  );
}

/* ---------- shared props ---------- */
export function Tree({ p, s = 1, kind = "round", seed = 1 }: { p: V3; s?: number; kind?: "round" | "pine"; seed?: number }) {
  const r = rng(seed);
  const hue = ["#3f7f2d", "#4d8f34", "#2f6b2a", "#5a9a3a"][Math.floor(r() * 4)];
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 0.35, 0]} r={0.07} h={0.7} seg={8}><Paint color="#6b4a2b" rough={0.9} /></Cyl>
      {kind === "pine" ? (
        <mesh position={[0, 1.1, 0]} castShadow><coneGeometry args={[0.42, 1.4, 10]} /><Paint color="#2c5a2c" rough={0.9} /></mesh>
      ) : (
        <>
          <mesh position={[0, 1.0, 0]} castShadow><icosahedronGeometry args={[0.45, 1]} /><Paint color={hue} rough={0.95} /></mesh>
          <mesh position={[0.22, 0.85, 0.1]} castShadow><icosahedronGeometry args={[0.3, 1]} /><Paint color={hue} rough={0.95} /></mesh>
        </>
      )}
    </group>
  );
}

function Car({ p, color, rot = 0 }: { p: V3; color: string; rot?: number }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B p={[0, 0.12, 0]} s={[0.5, 0.14, 0.24]}><meshPhysicalMaterial color={color} metalness={0.6} roughness={0.25} clearcoat={1} /></B>
      <B p={[-0.03, 0.24, 0]} s={[0.28, 0.12, 0.22]}><meshStandardMaterial color="#1d2a36" metalness={0.5} roughness={0.1} /></B>
    </group>
  );
}

export function Smoke({ p, dirty }: { p: V3; dirty: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const n = 7;
  useFrame((_, dt) => {
    ref.current?.children.forEach((c, i) => {
      const m = c as THREE.Mesh;
      m.position.y += dt * 0.6;
      m.position.x += dt * 0.18;
      const t = m.position.y / 3;
      m.scale.setScalar(0.25 + t * 0.9);
      (m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, (dirty ? 0.55 : 0.28) * (1 - t));
      if (m.position.y > 3) { m.position.set(0, (i % 2) * 0.1, 0); }
    });
  });
  return (
    <group ref={ref} position={p}>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[i * 0.08, (i / n) * 3, 0]}>
          <sphereGeometry args={[0.5, 12, 10]} />
          <meshStandardMaterial color={dirty ? "#55585c" : "#f4f6f8"} transparent opacity={0.3} depthWrite={false} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function Crane({ h = 6 }: { h?: number }) {
  const jib = useRef<THREE.Group>(null);
  useFrame((s) => { if (jib.current) jib.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.25) * 1.2; });
  return (
    <group>
      <B p={[0, h / 2, 0]} s={[0.18, h, 0.18]}><Paint color="#f2b705" rough={0.5} /></B>
      <group ref={jib} position={[0, h, 0]}>
        <B p={[1.3, 0.1, 0]} s={[3.6, 0.14, 0.14]}><Paint color="#f2b705" rough={0.5} /></B>
        <B p={[-0.7, 0.05, 0]} s={[0.4, 0.3, 0.3]}><Concrete color="#888" /></B>
        <B p={[2.6, -0.8, 0]} s={[0.02, 1.6, 0.02]}><Metal color="#333" /></B>
        <B p={[2.6, -1.65, 0]} s={[0.3, 0.12, 0.3]}><Paint color="#e5532c" /></B>
      </group>
    </group>
  );
}

/* ---------- core buildings (local coords, centred on the slot) ---------- */
export function HQBuilding({ w, d, floors, roofGarden }: { w: number; d: number; floors: number; roofGarden: boolean }) {
  const fl = Math.max(3, Math.min(14, floors));
  const H = 0.9 + fl * 0.62;
  const tex = useMemo(() => windowTextures(fl), [fl]);
  const blink = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => { if (blink.current) blink.current.emissiveIntensity = Math.sin(s.clock.elapsedTime * 3) > 0.6 ? 4 : 0.2; });
  const tw = w - 1.3, td = d - 1.3;
  return (
    <group>
      <B p={[0, 0.35, 0]} s={[w - 0.3, 0.7, d - 0.3]}><Concrete /></B>
      <B p={[0, 0.36, d / 2 - 0.14]} s={[w * 0.5, 0.5, 0.04]}><Glass tint="#a9d6f5" opacity={0.6} /></B>
      <mesh position={[0, 0.7 + H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[tw, H, td]} />
        <meshPhysicalMaterial map={tex.map} emissiveMap={tex.emissive} emissive="#ffc27a" emissiveIntensity={0.5} metalness={0.55} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.6} />
      </mesh>
      {/* crown */}
      <B p={[0, 0.7 + H + 0.12, 0]} s={[tw + 0.1, 0.24, td + 0.1]}><Concrete color="#eceae4" /></B>
      {roofGarden ? (
        <group position={[0, 0.7 + H + 0.25, 0]}>
          <B p={[0, 0.03, 0]} s={[tw - 0.2, 0.06, td - 0.2]}><Paint color="#4f8f34" rough={1} /></B>
          {[[-0.5, -0.4], [0.5, 0.3], [0, 0.5], [-0.4, 0.4], [0.45, -0.45]].map(([x, z], i) => <Tree key={i} p={[x, 0.05, z]} s={0.5} seed={i + 3} />)}
        </group>
      ) : (
        <group position={[0, 0.7 + H + 0.24, 0]}>
          <B p={[-0.4, 0.2, 0]} s={[0.6, 0.4, 0.5]}><Metal color="#9aa1a8" /></B>
          <B p={[0.5, 0.15, 0.3]} s={[0.4, 0.3, 0.4]}><Metal color="#9aa1a8" /></B>
        </group>
      )}
      <B p={[tw / 2 - 0.2, 0.7 + H + 0.9, -td / 2 + 0.2]} s={[0.05, 1.4, 0.05]}><Metal color="#d0d4d8" /></B>
      <mesh position={[tw / 2 - 0.2, 0.7 + H + 1.62, -td / 2 + 0.2]}><sphereGeometry args={[0.06, 8, 8]} /><meshStandardMaterial ref={blink} color="#ff2a2a" emissive="#ff2a2a" /></mesh>
    </group>
  );
}

export function Factory({ w, d, lines, dirty }: { w: number; d: number; lines: number; dirty: boolean }) {
  const teeth = 4;
  return (
    <group>
      <B p={[0, 0.75, 0]} s={[w - 0.4, 1.5, d - 0.5]}><Concrete color="#c4c8cc" repeat={[2, 1]} /></B>
      {Array.from({ length: teeth }).map((_, i) => {
        const x = -((w - 0.4) / 2) + ((i + 0.5) * (w - 0.4)) / teeth;
        return (
          <group key={i} position={[x, 1.5, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, d - 0.5, 3]} />
              <Metal color="#8f98a1" rough={0.45} />
            </mesh>
          </group>
        );
      })}
      {/* loading doors */}
      {[-1, 0, 1].map((i) => <B key={i} p={[i * 1.0, 0.45, d / 2 - 0.24]} s={[0.6, 0.8, 0.03]}><Metal color="#5d666f" /></B>)}
      {Array.from({ length: Math.min(3, lines) }).map((_, i) => (
        <B key={i} p={[-w / 2 + 0.55 + i * 1.0, 0.45, -d / 2 + 0.05]} s={[0.8, 0.9, 0.5]}><Concrete color="#b8bcc0" /></B>
      ))}
      {[-0.9, 0.2].map((x, i) => (
        <group key={i} position={[x + w / 2 - 1.1, 0, -0.4]}>
          <Cyl p={[0, 1.9, 0]} r={0.18} h={3.8}><Concrete color={i ? "#d8d4cc" : "#c8c2b8"} /></Cyl>
          <Cyl p={[0, 3.7, 0]} r={0.2} h={0.25}><Paint color="#b8402c" /></Cyl>
          <Smoke p={[0, 3.9, 0]} dirty={dirty} />
        </group>
      ))}
    </group>
  );
}

function Turbine({ p }: { p: V3 }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (rotor.current) rotor.current.rotation.z += dt * 1.6; });
  return (
    <group position={p}>
      <mesh position={[0, 2.6, 0]} castShadow><cylinderGeometry args={[0.06, 0.12, 5.2, 12]} /><meshStandardMaterial color="#f3f5f7" roughness={0.35} /></mesh>
      <B p={[0, 5.25, 0.05]} s={[0.22, 0.2, 0.45]}><meshStandardMaterial color="#f3f5f7" roughness={0.35} /></B>
      <group ref={rotor} position={[0, 5.25, 0.3]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[0.1, 2.2, 0.03]} />
              <meshStandardMaterial color="#f8f9fa" roughness={0.3} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}><sphereGeometry args={[0.1, 10, 10]} /><meshStandardMaterial color="#e6e9ec" /></mesh>
      </group>
    </group>
  );
}

function SolarRow({ p, n, rot = 0 }: { p: V3; n: number; rot?: number }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[i * 0.62 - ((n - 1) * 0.62) / 2, 0.22, 0]} rotation={[-0.45, 0, 0]}>
          <B p={[0, 0, 0]} s={[0.58, 0.03, 0.42]}><meshPhysicalMaterial color="#1b2f5e" metalness={0.7} roughness={0.15} clearcoat={1} envMapIntensity={1.8} /></B>
        </group>
      ))}
    </group>
  );
}

export function PowerYard({ w, d, st }: { w: number; d: number; st: (id: string) => string }) {
  const solar = st("solar_panels") === "active", wind = st("wind_turbines") === "active", storage = st("energy_storage") === "active", grid = st("smart_grid") === "active";
  return (
    <group>
      <B p={[0, 0.02, 0]} s={[w - 0.2, 0.04, d - 0.2]}><Paint color="#a39d92" rough={1} /></B>
      {solar && [-0.9, 0, 0.9].map((z, i) => <SolarRow key={i} p={[-0.6, 0, z]} n={4} />)}
      {wind && <><Turbine p={[w / 2 - 0.5, 0, -d / 2 + 0.5]} /><Turbine p={[w / 2 - 0.5, 0, d / 2 - 0.6]} /></>}
      {storage && [0, 1, 2].map((i) => (
        <group key={i} position={[w / 2 - 1.4, 0.3, -0.7 + i * 0.55]}>
          <B p={[0, 0, 0]} s={[1.0, 0.55, 0.42]}><Paint color="#eef1f3" rough={0.4} /></B>
          <B p={[0, 0.12, 0.215]} s={[0.9, 0.06, 0.01]}><meshStandardMaterial color="#6FDC1E" emissive="#6FDC1E" emissiveIntensity={0.6} /></B>
        </group>
      ))}
      {grid && (
        <group position={[-w / 2 + 0.6, 0, d / 2 - 0.6]}>
          <B p={[0, 0.35, 0]} s={[0.7, 0.7, 0.6]}><Metal color="#7c858e" /></B>
          <B p={[0, 1.2, -0.6]} s={[0.08, 2.4, 0.08]}><Metal color="#9aa3ab" /></B>
          <B p={[0, 2.3, -0.6]} s={[0.9, 0.06, 0.06]}><Metal color="#9aa3ab" /></B>
        </group>
      )}
      {!solar && !wind && (
        <group position={[0.4, 0, 0]}>
          <B p={[0, 0.5, 0]} s={[1.6, 1.0, 1.1]}><Concrete color="#b4aea6" /></B>
          <Cyl p={[0.5, 1.4, 0]} r={0.12} h={0.9}><Metal color="#555" /></Cyl>
          <Smoke p={[0.5, 1.9, 0]} dirty />
        </group>
      )}
    </group>
  );
}

export function LoopPlant({ w, d, level }: { w: number; d: number; level: number }) {
  return (
    <group>
      <mesh position={[-0.3, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[1.0, 1.0, d - 0.5, 24, 1, false, 0, Math.PI]} />
        <Metal color="#b9c2c9" rough={0.5} />
      </mesh>
      {Array.from({ length: 1 + level }).map((_, i) => (
        <group key={i} position={[w / 2 - 0.5, 0, -d / 2 + 0.55 + i * 0.6]}>
          <Cyl p={[0, 0.9, 0]} r={0.26} h={1.8}><Metal color="#d7dde2" rough={0.3} /></Cyl>
          <mesh position={[0, 1.92, 0]} castShadow><coneGeometry args={[0.27, 0.25, 24]} /><Metal color="#c4ccd2" /></mesh>
        </group>
      ))}
      <B p={[0.4, 0.6, d / 2 - 0.4]} s={[1.6, 0.08, 0.25]} r={[0, 0, 0.5]}><Metal color="#4b5560" /></B>
      {Array.from({ length: 2 + level * 2 }).map((_, i) => (
        <B key={i} p={[-1.0 + (i % 4) * 0.35, 0.13, d / 2 - 0.25 - Math.floor(i / 4) * 0.35]} s={[0.3, 0.26, 0.3]}>
          <Paint color={["#2e7bc4", "#d6a63a", "#4a9b3c", "#b8b8b8"][i % 4]} rough={0.8} />
        </B>
      ))}
    </group>
  );
}

export function FleetDepot({ w, d, ev }: { w: number; d: number; ev: boolean }) {
  return (
    <group>
      <B p={[0, 0.8, -0.3]} s={[w - 0.4, 1.6, d - 1.2]}><Concrete color="#cfd3d6" repeat={[2, 1]} /></B>
      <B p={[0, 1.65, -0.3]} s={[w - 0.3, 0.1, d - 1.1]}><Metal color="#6e7781" /></B>
      {[-1.2, -0.4, 0.4, 1.2].map((x, i) => <B key={i} p={[x, 0.5, d / 2 - 0.9]} s={[0.55, 0.85, 0.03]}><Metal color="#3d454d" /></B>)}
      {ev && [-1.2, -0.4].map((x, i) => <B key={i} p={[x, 1.72, -0.3]} s={[0.7, 0.04, 1.2]} r={[-0.3, 0, 0]}><meshPhysicalMaterial color="#1b2f5e" metalness={0.7} roughness={0.15} clearcoat={1} /></B>)}
    </group>
  );
}

export function BioLab({ w, d, level }: { w: number; d: number; level: number }) {
  return (
    <group>
      <B p={[-w / 2 + 0.8, 0.6, 0]} s={[1.3, 1.2, d - 0.4]}><Paint color="#f2f3f0" rough={0.4} /></B>
      <B p={[-w / 2 + 1.46, 0.75, 0]} s={[0.02, 0.6, d - 0.6]}><Glass tint="#9fd9f5" opacity={0.7} /></B>
      <mesh position={[0.65, 0.02, 0]} castShadow>
        <sphereGeometry args={[0.85 + level * 0.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Glass tint="#dff6ff" opacity={0.3} />
      </mesh>
      {Array.from({ length: 5 + level * 2 }).map((_, i) => (
        <mesh key={i} position={[0.65 + Math.cos(i * 1.7) * 0.45, 0.2, Math.sin(i * 1.7) * 0.45]}>
          <icosahedronGeometry args={[0.15 + (i % 3) * 0.04, 1]} />
          <Paint color={["#3b8f3a", "#69b843", "#2f7a3a"][i % 3]} rough={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- eco structures ---------- */
export function StructureModel({ id, level, w, d }: { id: string; level: number; w: number; d: number }) {
  const wood = useMemo(() => woodTexture(), []);
  switch (id) {
    case "park":
      return (
        <group>
          <B p={[0, 0.02, 0]} s={[w - 0.2, 0.04, d - 0.2]}><Paint color="#6fb046" rough={1} /></B>
          <mesh position={[0.3, 0.05, 0.3]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.55, 32]} /><meshPhysicalMaterial color="#3a9fb5" roughness={0.05} metalness={0.2} clearcoat={1} /></mesh>
          {Array.from({ length: 2 + level * 2 }).map((_, i) => <Tree key={i} p={[-1.1 + (i % 3) * 1.0, 0, -1.0 + Math.floor(i / 3) * 1.6]} s={0.75 + (i % 2) * 0.2} seed={i + 20} />)}
          <B p={[-0.6, 0.12, 0.8]} s={[0.6, 0.06, 0.18]}><meshStandardMaterial map={wood} /></B>
          {level >= 3 && <Cyl p={[0.3, 0.2, 0.3]} r={0.08} h={0.4}><Paint color="#e9e4d8" /></Cyl>}
        </group>
      );
    case "rainwater":
      return (
        <group>
          {Array.from({ length: level + 1 }).map((_, i) => (
            <group key={i} position={[-0.45 + (i % 2) * 0.9, 0, -0.45 + Math.floor(i / 2) * 0.9]}>
              <Cyl p={[0, 0.5, 0]} r={0.36} h={1.0}><Paint color="#5e7f62" rough={0.5} /></Cyl>
              <Cyl p={[0, 1.02, 0]} r={0.37} h={0.05}><Metal color="#9aa3ab" /></Cyl>
            </group>
          ))}
        </group>
      );
    case "wetland":
      return (
        <group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w - 0.3, d - 0.3]} /><meshPhysicalMaterial color="#3d8e92" roughness={0.08} metalness={0.25} clearcoat={1} /></mesh>
          {Array.from({ length: 30 + level * 25 }).map((_, i) => {
            const r = rng(i + 5);
            return <Cyl key={i} p={[(r() - 0.5) * (w - 0.6), 0.25, (r() - 0.5) * (d - 0.6)]} r={0.015} h={0.5 + r() * 0.3} seg={4}><Paint color={r() < 0.5 ? "#7a9a3a" : "#a7a44a"} /></Cyl>;
          })}
          <B p={[0, 0.1, 0]} s={[w - 0.4, 0.05, 0.3]}><meshStandardMaterial map={wood} /></B>
        </group>
      );
    case "ev_hub":
      return (
        <group>
          <B p={[0, 0.02, 0]} s={[w - 0.2, 0.04, d - 0.2]}><Paint color="#6c7074" rough={0.9} /></B>
          <B p={[0, 1.0, 0]} s={[w - 0.4, 0.08, d - 0.6]}><Paint color="#f3f4f2" rough={0.4} /></B>
          <B p={[0, 1.05, d / 2 - 0.3]} s={[w - 0.4, 0.05, 0.02]}><meshStandardMaterial color="#6FDC1E" emissive="#6FDC1E" emissiveIntensity={0.8} /></B>
          {[-1, 1].map((x) => <B key={x} p={[x * (w / 2 - 0.4), 0.5, 0]} s={[0.08, 1.0, 0.08]}><Metal /></B>)}
          {Array.from({ length: level * 2 }).map((_, i) => (
            <group key={i}>
              <B p={[-1.0 + i * 0.55, 0.25, -0.5]} s={[0.12, 0.5, 0.1]}><Paint color="#eef1f3" /></B>
              <Car p={[-1.0 + i * 0.55, 0, 0.05]} color={["#f2f2f2", "#2f6db5", "#c43c3c", "#2a2d31", "#d8d1c2", "#3f8c5a"][i % 6]} rot={Math.PI / 2} />
            </group>
          ))}
        </group>
      );
    case "solar_canopy":
      return (
        <group>
          <B p={[0, 0.02, 0]} s={[w - 0.2, 0.04, d - 0.2]}><Paint color="#6c7074" rough={0.9} /></B>
          {Array.from({ length: level }).map((_, row) => (
            <group key={row} position={[-w / 2 + 0.8 + row * 1.25, 0, 0]}>
              {[-1, 1].map((z) => <B key={z} p={[0, 0.55, z * 0.5]} s={[0.06, 1.1, 0.06]}><Metal /></B>)}
              <B p={[0, 1.15, 0]} s={[1.1, 0.04, d - 0.4]} r={[0, 0, 0.25]}><meshPhysicalMaterial color="#1b2f5e" metalness={0.7} roughness={0.15} clearcoat={1} envMapIntensity={1.8} /></B>
              <Car p={[0, 0, -0.3]} color="#d8d1c2" rot={Math.PI / 2} />
              <Car p={[0, 0, 0.35]} color="#2f6db5" rot={Math.PI / 2} />
            </group>
          ))}
        </group>
      );
    case "compost":
      return (
        <group>
          <B p={[0, 0.02, 0]} s={[w - 0.2, 0.04, d - 0.2]}><Paint color="#7d6247" rough={1} /></B>
          {Array.from({ length: 1 + level }).map((_, i) => (
            <mesh key={i} position={[-w / 2 + 0.6 + i * 0.6, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, d - 0.6, 16, 1, false, 0, Math.PI]} />
              <Paint color="#4b3424" rough={1} />
            </mesh>
          ))}
          <B p={[w / 2 - 0.5, 0.4, 0]} s={[0.7, 0.8, 0.9]}><meshStandardMaterial map={wood} /></B>
        </group>
      );
    case "lean_lab":
      return (
        <group>
          <B p={[0, 0.45 + level * 0.25, 0]} s={[w - 0.3, 0.9 + level * 0.5, d - 0.4]}><Paint color="#f1f2ef" rough={0.35} /></B>
          <B p={[0, 0.6 + level * 0.25, d / 2 - 0.19]} s={[w - 0.5, 0.4 + level * 0.3, 0.02]}><Glass tint="#a5d8f2" opacity={0.75} /></B>
          <B p={[0.2, 1.0 + level * 0.5, 0]} s={[0.5, 0.2, 0.5]}><Metal /></B>
        </group>
      );
    case "vault":
      return (
        <group>
          <B p={[0, 0.4, 0]} s={[w - 0.4, 0.8, d - 0.4]}><Concrete color="#c9c5bc" /></B>
          <mesh position={[0, 0.8, 0]} castShadow><sphereGeometry args={[0.45 + level * 0.08, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#d9b44a" metalness={1} roughness={0.2} clearcoat={1} /></mesh>
          <B p={[0, 0.4, d / 2 - 0.19]} s={[0.5, 0.6, 0.02]}><Metal color="#5d666f" /></B>
        </group>
      );
    case "greenhouse":
      return (
        <group>
          <B p={[0, 0.5 + level * 0.3, 0]} s={[w - 0.3, 1.0 + level * 0.6, d - 0.3]}><Glass tint="#e8fbff" opacity={0.28} /></B>
          {Array.from({ length: 1 + level }).map((_, f) => (
            <group key={f} position={[0, 0.05 + f * 0.55, 0]}>
              <B p={[0, 0, 0]} s={[w - 0.5, 0.04, d - 0.5]}><Metal color="#c7ccd0" /></B>
              {[-0.4, 0, 0.4].map((z, i) => <B key={i} p={[0, 0.14, z]} s={[w - 0.7, 0.2, 0.18]}><Paint color={["#4fa63a", "#7bc04a", "#3a8a34"][i]} rough={1} /></B>)}
            </group>
          ))}
        </group>
      );
    case "visitor_centre":
      return (
        <group>
          <B p={[0, 0.5, -0.1]} s={[w - 0.5, 1.0, d - 0.6]}><meshStandardMaterial map={wood} roughness={0.7} /></B>
          <B p={[0, 0.5, d / 2 - 0.39]} s={[w - 0.7, 0.8, 0.02]}><Glass tint="#bfe6f7" opacity={0.7} /></B>
          <B p={[0, 1.06, 0.15]} s={[w - 0.1, 0.08, d - 0.1]}><Paint color="#3f4a3c" rough={0.8} /></B>
          {level >= 2 && <B p={[-0.4, 1.45, -0.2]} s={[w - 1.4, 0.7, d - 1.0]}><meshStandardMaterial map={wood} roughness={0.7} /></B>}
          {level >= 3 && <B p={[-0.4, 1.83, -0.2]} s={[w - 1.3, 0.06, d - 0.9]}><Paint color="#4f8f34" rough={1} /></B>}
        </group>
      );
    default:
      return null;
  }
}

/** Empty plot: graded dirt with survey stakes. */
export function EmptyPlot({ w, d }: { w: number; d: number }) {
  return (
    <group>
      <B p={[0, 0.015, 0]} s={[w - 0.2, 0.03, d - 0.2]}><Paint color="#8a6c4c" rough={1} /></B>
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => (
        <group key={i} position={[x * (w / 2 - 0.2), 0, z * (d / 2 - 0.2)]}>
          <B p={[0, 0.2, 0]} s={[0.04, 0.4, 0.04]}><meshStandardMaterial map={woodTexture()} /></B>
          <B p={[0, 0.36, 0]} s={[0.05, 0.06, 0.05]}><Paint color="#ff6a2a" /></B>
        </group>
      ))}
    </group>
  );
}

export { Car };
