"use client";

import { motion } from "framer-motion";
import { useState, type ReactNode } from "react";

/** Visual inputs for the city — derived from game state, or demo values on the landing page. */
export interface CityVisual {
  hqFloors: number; // 3..12
  esg: number; // 0..100
  fossil: boolean; // fossil energy contract
  carbonScore: number; // 0..100 (smog when low)
  status: Record<string, "active" | "building" | "none">;
  capacityLines: number; // 0..5 extra production lines
  trucks: number; // 1..5
  roofGarden: boolean;
  name?: string;
}

export type CityZone = "hq" | "factory" | "energy" | "circular" | "logistics" | "bio" | "people";

const st = (v: CityVisual, id: string) => v.status[id] ?? "none";

function Crane({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-4" y="-90" width="8" height="90" fill="#FF8A2F" stroke="#0E1A2B" strokeWidth="2" />
      <motion.g animate={{ rotate: [0, 8, 0, -6, 0] }} transition={{ repeat: Infinity, duration: 6 }} style={{ originX: "0px", originY: "-90px" }}>
        <rect x="-20" y="-96" width="90" height="7" fill="#FF8A2F" stroke="#0E1A2B" strokeWidth="2" />
        <line x1="55" y1="-89" x2="55" y2="-50" stroke="#0E1A2B" strokeWidth="2" />
        <rect x="47" y="-50" width="16" height="12" fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="2" />
      </motion.g>
      <g transform="translate(-30 -30)">
        <rect width="64" height="20" rx="4" fill="#0E1A2B" />
        <text x="32" y="14" textAnchor="middle" fontSize="10" fill="#6FDC1E" fontFamily="var(--nf-display)">{label}</text>
      </g>
    </g>
  );
}

function Tree({ x, y, s = 1, hue = "#6FDC1E" }: { x: number; y: number; s?: number; hue?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="sway" style={{ animationDelay: `${(x % 7) * 0.3}s` }}>
      <rect x="-3" y="-14" width="6" height="16" fill="#5b3a1e" />
      <ellipse cx="0" cy="-26" rx="15" ry="19" fill={hue} stroke="#0E1A2B" strokeWidth="2.5" />
      <ellipse cx="-4" cy="-30" rx="5" ry="7" fill="#FBF8F1" opacity="0.25" />
    </g>
  );
}

function Turbine({ x, y, h = 150 }: { x: number; y: number; h?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M-4 0 L-2 ${-h} L2 ${-h} L4 0 Z`} fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="2" />
      <g transform={`translate(0 ${-h})`}>
        <g className="blades">
          {[0, 120, 240].map((a) => (
            <path key={a} d="M0 0 C 6 -20, 5 -45, 0 -58 C -3 -40, -4 -20, 0 0" fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="2" transform={`rotate(${a})`} />
          ))}
        </g>
        <circle r="6" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2" />
      </g>
    </g>
  );
}

function Hotspot({ zone, label, onSelect, children, hover, setHover }: { zone: CityZone; label: string; onSelect?: (z: CityZone) => void; children: ReactNode; hover: string | null; setHover: (s: string | null) => void }) {
  const interactive = !!onSelect;
  return (
    <g
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? label : undefined}
      onClick={() => onSelect?.(zone)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect?.(zone)}
      onMouseEnter={() => setHover(label)}
      onMouseLeave={() => setHover(null)}
      style={{ cursor: interactive ? "pointer" : "default", outline: "none" }}
      className="transition-[filter] duration-200"
      filter={hover === label && interactive ? "url(#glow)" : undefined}
    >
      {children}
    </g>
  );
}

export default function City({ v, onSelect, className = "" }: { v: CityVisual; onSelect?: (z: CityZone) => void; className?: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const smog = Math.max(0, Math.min(0.55, (55 - v.carbonScore) / 70));
  const trees = Math.round(4 + (v.esg / 100) * 18);
  const treeSpots = [40, 290, 470, 690, 730, 965, 1150, 1180, 130, 255, 505, 660, 1060, 870, 345, 590, 1010, 1110, 75, 420, 760, 1135];
  const floors = Math.max(3, Math.min(12, v.hqFloors));
  const hqTop = 430 - floors * 26;
  const hs = { hover, setHover, onSelect };
  const smokeColor = v.fossil ? "#4a4a4a" : "#FBF8F1";
  const factoryDirty = v.fossil || v.carbonScore < 45;
  const ev = st(v, "ev_fleet") === "active";

  return (
    <div className={`relative w-full overflow-hidden rounded-3xl border-[3px] border-midnight ${className}`}>
      <svg viewBox="0 0 1200 560" className="block h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${v.name ?? "Company"} city`}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0E1A2B" />
            <stop offset="0.45" stopColor="#3b1f5c" />
            <stop offset="0.8" stopColor="#FF8A2F" />
            <stop offset="1" stopColor="#FBF8F1" />
          </linearGradient>
          <radialGradient id="sunG">
            <stop offset="0" stopColor="#FBF8F1" />
            <stop offset="1" stopColor="#6FDC1E" />
          </radialGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#6FDC1E" floodOpacity="0.9" />
          </filter>
          <pattern id="panel" width="14" height="10" patternUnits="userSpaceOnUse">
            <rect width="14" height="10" fill="#1f3f8a" />
            <path d="M0 0H14M0 5H14M7 0V10" stroke="#2ED3E6" strokeWidth="1" />
          </pattern>
        </defs>

        {/* SKY + PSYCHEDELIC SUN */}
        <rect width="1200" height="560" fill="url(#sky)" />
        {Array.from({ length: 24 }).map((_, i) => (
          <circle key={i} cx={(i * 137) % 1200} cy={(i * 53) % 160 + 10} r={i % 3 === 0 ? 2 : 1.2} fill="#FBF8F1" className="twinkle" style={{ animationDelay: `${i * 0.2}s` }} />
        ))}
        <g transform="translate(600 330)">
          <g className="animate-spin-slow" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            {Array.from({ length: 18 }).map((_, i) => (
              <path key={i} d="M0 0 L-24 -420 L24 -420 Z" fill={i % 2 ? "#B06BFF" : "#FF8A2F"} opacity="0.22" transform={`rotate(${i * 20})`} />
            ))}
          </g>
          {[190, 160, 130, 100].map((r, i) => (
            <circle key={r} r={r} fill={["#B06BFF", "#FF8A2F", "#2ED3E6", "url(#sunG)"][i]} stroke="#0E1A2B" strokeWidth="3" />
          ))}
        </g>

        {/* HILLS (retro poster bands) */}
        <path d="M0 330 C 150 270 260 300 380 280 S 620 240 760 290 S 1050 250 1200 300 V560 H0Z" fill="#B06BFF" stroke="#0E1A2B" strokeWidth="3" />
        <path d="M0 360 C 120 320 260 350 420 320 S 700 300 860 335 S 1080 310 1200 340 V560 H0Z" fill="#1E5B3F" stroke="#0E1A2B" strokeWidth="3" />
        <path d="M0 382 C 200 360 400 380 600 368 S 1000 360 1200 376 V560 H0Z" fill="#1d5a3c" stroke="#0E1A2B" strokeWidth="3" />

        {/* WIND TURBINES on the hills */}
        <Hotspot zone="energy" label="Wind farm" {...hs}>
          {st(v, "wind_turbines") === "active" && (
            <g>
              <Turbine x={330} y={300} h={130} />
              <Turbine x={400} y={315} h={110} />
              <Turbine x={1080} y={300} h={140} />
            </g>
          )}
          {st(v, "wind_turbines") === "building" && <Crane x={360} y={330} label="WIND" />}
        </Hotspot>

        {/* SMOG */}
        <rect width="1200" height="430" fill="#6b5a3a" opacity={smog} style={{ mixBlendMode: "multiply" }} />

        {/* GROUND + ROAD */}
        <rect y="430" width="1200" height="130" fill="#1E5B3F" />
        <path d="M0 430 H1200" stroke="#0E1A2B" strokeWidth="3" />
        <rect y="492" width="1200" height="44" fill="#0E1A2B" />
        <path d="M0 514 H1200" stroke="#FBF8F1" strokeWidth="3" strokeDasharray="26 22" opacity="0.7" />
        {st(v, "smart_grid") === "active" && (
          <g>
            <path d="M40 300 Q 300 360 560 300 T 1160 300" stroke="#6FDC1E" strokeWidth="2" fill="none" strokeDasharray="6 10">
              <animate attributeName="stroke-dashoffset" from="0" to="-64" dur="1.2s" repeatCount="indefinite" />
            </path>
          </g>
        )}

        {/* SOLAR FIELD */}
        <Hotspot zone="energy" label="Solar field" {...hs}>
          {st(v, "solar_panels") === "active" ? (
            <g>
              {[0, 1, 2].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <g key={`${r}${c}`} transform={`translate(${40 + c * 52 + r * 10} ${448 + r * 14})`}>
                    <path d="M0 0 L44 0 L36 -18 L-8 -18 Z" fill="url(#panel)" stroke="#0E1A2B" strokeWidth="2" />
                  </g>
                )),
              )}
            </g>
          ) : st(v, "solar_panels") === "building" ? (
            <Crane x={120} y={470} label="SOLAR" />
          ) : (
            <g opacity="0.5">
              <rect x="40" y="440" width="190" height="40" rx="6" fill="none" stroke="#FBF8F1" strokeDasharray="6 6" />
              <text x="135" y="465" textAnchor="middle" fontSize="11" fill="#FBF8F1">EMPTY LOT</text>
            </g>
          )}
          {st(v, "energy_storage") === "active" && (
            <g transform="translate(245 400)">
              {[0, 1].map((i) => (
                <g key={i} transform={`translate(${i * 26} 0)`}>
                  <rect width="22" height="34" rx="4" fill="#2ED3E6" stroke="#0E1A2B" strokeWidth="2.5" />
                  <path d="M12 6 6 18h5l-2 10 7-13h-5z" fill="#0E1A2B" />
                </g>
              ))}
            </g>
          )}
          {st(v, "energy_storage") === "building" && <Crane x={260} y={430} label="BATTERY" />}
        </Hotspot>

        {/* WAREHOUSE / LOGISTICS */}
        <Hotspot zone="logistics" label="Logistics hub" {...hs}>
          <g transform="translate(300 360)">
            <path d="M0 70 V20 L60 0 L120 20 V70 Z" fill="#2ED3E6" stroke="#0E1A2B" strokeWidth="3" />
            <rect x="20" y="36" width="34" height="34" fill="#0E1A2B" />
            <rect x="66" y="36" width="34" height="34" fill="#0E1A2B" />
            {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="20" y={36 + i * 7} width="34" height="2" fill="#2a3a46" />)}
            <text x="60" y="28" textAnchor="middle" fontSize="11" fill="#0E1A2B" fontFamily="var(--nf-display)">{ev ? "EV HUB" : "DEPOT"}</text>
            {st(v, "reusable_packaging") === "active" && (
              <g transform="translate(128 46)">
                {[0, 1, 2].map((i) => <rect key={i} x={(i % 2) * 14} y={-i * 10} width="13" height="10" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="1.5" />)}
              </g>
            )}
            {st(v, "route_optimisation") === "active" && <circle cx="112" cy="8" r="6" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2" className="twinkle" />}
          </g>
          {(st(v, "ev_fleet") === "building" || st(v, "low_carbon_distribution") === "building") && <Crane x={460} y={430} label="FLEET" />}
        </Hotspot>

        {/* HQ TOWER */}
        <Hotspot zone="hq" label="Headquarters" {...hs}>
          <g>
            <rect x="520" y={hqTop} width="130" height={430 - hqTop} fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="3" />
            <rect x="520" y={hqTop} width="130" height="16" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="3" />
            {Array.from({ length: floors }).map((_, f) =>
              [0, 1, 2, 3].map((w) => (
                <rect key={`${f}-${w}`} x={532 + w * 28} y={hqTop + 24 + f * 26} width="18" height="14" rx="2"
                  fill={(f * 4 + w) % 5 === 0 ? "#B06BFF" : "#FF8A2F"} stroke="#0E1A2B" strokeWidth="1.5" className={(f + w) % 4 === 0 ? "twinkle" : undefined} />
              )),
            )}
            <rect x="571" y={hqTop - 40} width="4" height="40" fill="#0E1A2B" />
            <circle cx="573" cy={hqTop - 44} r="6" fill="#FF8A2F" className="twinkle" />
            {v.roofGarden && (
              <g>
                {[530, 556, 600, 630].map((x) => <Tree key={x} x={x} y={hqTop + 2} s={0.6} />)}
              </g>
            )}
            <rect x="565" y="398" width="40" height="32" fill="#0E1A2B" />
            <g transform={`translate(585 ${hqTop - 74})`}>
              <rect x="-70" y="-14" width="140" height="24" rx="12" fill="#0E1A2B" stroke="#6FDC1E" strokeWidth="2" />
              <text textAnchor="middle" y="3" fontSize="11" fill="#6FDC1E" fontFamily="var(--nf-display)">{(v.name ?? "HQ").slice(0, 16).toUpperCase()}</text>
            </g>
          </g>
        </Hotspot>

        {/* BIO-INNOVATION LAB (greenhouse dome) */}
        <Hotspot zone="bio" label="Bio-innovation lab" {...hs}>
          {st(v, "sustainable_design") === "active" ? (
            <g transform="translate(700 430)">
              <path d="M0 0 A 45 45 0 0 1 90 0 Z" fill="#2ED3E6" fillOpacity="0.55" stroke="#0E1A2B" strokeWidth="3" />
              <path d="M45 0 V-45 M15 0 Q 30 -40 45 -45 M75 0 Q 60 -40 45 -45" stroke="#0E1A2B" strokeWidth="2" fill="none" />
              <Tree x={30} y={0} s={0.5} hue="#B06BFF" />
              <Tree x={62} y={0} s={0.45} />
              {st(v, "green_manufacturing") === "active" && <text x="45" y="-52" textAnchor="middle" fontSize="18">🧬</text>}
            </g>
          ) : st(v, "sustainable_design") === "building" ? (
            <Crane x={740} y={430} label="BIO LAB" />
          ) : null}
          {(st(v, "biodegradable_materials") === "building" || st(v, "alternative_materials") === "building" || st(v, "green_manufacturing") === "building") && <Crane x={720} y={430} label="R&D" />}
        </Hotspot>

        {/* FACTORY */}
        <Hotspot zone="factory" label="Factory" {...hs}>
          <g transform="translate(810 340)">
            {[0, 1].map((i) => (
              <rect key={i} x={20 + i * 50} y={-50} width="18" height="70" fill={factoryDirty ? "#7a3b2e" : "#FBF8F1"} stroke="#0E1A2B" strokeWidth="3" />
            ))}
            {[0, 1].map((i) =>
              [0, 1, 2].map((p) => (
                <circle key={`${i}${p}`} cx={29 + i * 50} cy={-58} r={10} fill={smokeColor} opacity={factoryDirty ? 0.8 : 0.35} className="smoke" style={{ animationDelay: `${p * 1.05 + i * 0.4}s` }} />
              )),
            )}
            <path d="M0 90 V30 L30 10 V30 L60 10 V30 L90 10 V30 L120 10 V30 L150 10 V90 Z" fill={factoryDirty ? "#FF8A2F" : "#6FDC1E"} stroke="#0E1A2B" strokeWidth="3" />
            {[0, 1, 2, 3].map((i) => <rect key={i} x={14 + i * 34} y={48} width="20" height="16" fill="#0E1A2B" />)}
            {Array.from({ length: v.capacityLines }).map((_, i) => (
              <g key={i} transform={`translate(${150 + i * 0} ${0})`}>
                <rect x={0} y={90 - 22 - i * 22} width="36" height="20" fill="#B06BFF" stroke="#0E1A2B" strokeWidth="2.5" />
              </g>
            ))}
          </g>
        </Hotspot>

        {/* RECYCLING CENTER */}
        <Hotspot zone="circular" label="Recycling centre" {...hs}>
          {st(v, "recycling_infra") === "active" ? (
            <g transform="translate(1010 370)">
              <rect width="110" height="60" rx="8" fill="#2ED3E6" stroke="#0E1A2B" strokeWidth="3" />
              <g transform="translate(55 30)" className="animate-spin-slow" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                <text textAnchor="middle" dominantBaseline="central" fontSize="34" fill="#0E1A2B">♻</text>
              </g>
              {st(v, "material_recovery") === "active" && <rect x="-30" y="40" width="30" height="8" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2" />}
              {st(v, "waste_reduction") === "active" && <circle cx="100" cy="-8" r="8" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2" />}
            </g>
          ) : st(v, "recycling_infra") === "building" ? (
            <Crane x={1060} y={430} label="RECYCLE" />
          ) : (
            <g transform="translate(1010 395)" opacity="0.8">
              <rect width="70" height="35" fill="#5b4a3a" stroke="#0E1A2B" strokeWidth="3" />
              <text x="35" y="22" textAnchor="middle" fontSize="10" fill="#FBF8F1">LANDFILL</text>
            </g>
          )}
          {(st(v, "material_recovery") === "building" || st(v, "waste_reduction") === "building" || st(v, "reusable_packaging") === "building") && <Crane x={990} y={430} label="LOOP" />}
        </Hotspot>

        {/* TREES / GREEN SPACE */}
        <Hotspot zone="people" label="Green spaces" {...hs}>
          {treeSpots.slice(0, trees).map((x, i) => (
            <Tree key={i} x={x} y={i % 2 ? 448 : 440} s={0.7 + (i % 3) * 0.15} hue={i % 4 === 0 ? "#2ED3E6" : i % 5 === 0 ? "#B06BFF" : "#6FDC1E"} />
          ))}
        </Hotspot>

        {/* TRUCKS */}
        {Array.from({ length: v.trucks }).map((_, i) => (
          <g key={i} className={i % 2 ? "drive-rev" : "drive"} style={{ animationDelay: `${-i * 4.3}s` }}>
            <g transform={`translate(0 ${i % 2 ? 498 : 512})`}>
              <rect width="50" height="20" rx="3" fill={ev ? "#2ED3E6" : "#FF8A2F"} stroke="#0E1A2B" strokeWidth="2" />
              <rect x="50" y="6" width="16" height="14" rx="3" fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="2" />
              <circle cx="12" cy="22" r="5" fill="#0E1A2B" />
              <circle cx="54" cy="22" r="5" fill="#0E1A2B" />
              {ev ? <path d="M24 4 18 12h5l-2 6 7-9h-5z" fill="#0E1A2B" /> : <circle cx="-6" cy="14" r="5" fill="#4a4a4a" opacity="0.6" />}
            </g>
          </g>
        ))}
      </svg>
      {hover && onSelect && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-lg border-2 border-midnight bg-lime px-3 py-1 font-display text-xs uppercase text-midnight shadow-retro">
          {hover} → open
        </div>
      )}
    </div>
  );
}

export const DEMO_CITY: CityVisual = {
  hqFloors: 9, esg: 85, fossil: false, carbonScore: 80, capacityLines: 2, trucks: 4, roofGarden: true, name: "Clash of Companies",
  status: {
    solar_panels: "active", wind_turbines: "active", smart_grid: "active", energy_storage: "active", recycling_infra: "active", material_recovery: "active",
    reusable_packaging: "active", ev_fleet: "active", route_optimisation: "active", sustainable_design: "active", green_manufacturing: "building",
  },
};
