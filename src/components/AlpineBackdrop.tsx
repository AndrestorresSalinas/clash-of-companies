/**
 * Layered alpine landscape: sky, snow-capped peaks, a turquoise glacial lagoon and pine foothills.
 * "day" is used behind the company base; "dusk" (neon-arena night) sits behind the whole app.
 */
const RIDGE_FAR = "M0 520 L90 430 L150 470 L240 330 L300 390 L380 250 L450 340 L520 300 L600 180 L680 300 L740 260 L820 360 L900 220 L980 330 L1060 270 L1140 150 L1220 290 L1300 240 L1380 340 L1460 260 L1540 380 L1600 330 L1600 900 L0 900 Z";
const RIDGE_MID = "M0 600 L120 500 L200 560 L300 420 L380 500 L470 380 L560 520 L650 460 L760 560 L860 470 L950 540 L1040 400 L1130 500 L1220 440 L1320 560 L1420 470 L1520 540 L1600 500 L1600 900 L0 900 Z";
const SNOW_FAR = "M0 0 H1600 V300 L1540 330 L1480 290 L1420 320 L1360 280 L1300 300 L1240 260 L1180 240 L1120 200 L1060 300 L1000 280 L940 270 L880 290 L820 280 L760 300 L700 260 L640 250 L600 220 L560 280 L500 330 L440 320 L400 300 L340 340 L280 370 L240 360 L180 420 L0 420 Z";
const SNOW_MID = "M0 0 H1600 V520 L1500 500 L1440 510 L1400 490 L1340 520 L1240 470 L1180 470 L1100 460 L1060 440 L1000 450 L960 500 L880 500 L820 520 L700 490 L640 480 L580 470 L520 430 L470 420 L420 450 L340 460 L300 450 L240 480 L140 520 L0 540 Z";
const HILLS = "M0 720 C160 660 300 700 420 680 C560 650 640 720 800 700 C960 680 1060 640 1200 670 C1340 700 1460 660 1600 690 L1600 900 L0 900 Z";

const BEAMS: [string, number, number][] = [["#B06BFF", 240, -14], ["#2ED3E6", 600, 6], ["#6FDC1E", 960, -6], ["#FF7A2F", 1300, 12]];

const PAL = {
  day: { sky: ["#3FA9F5", "#9FDCFF", "#E6F7FF"], far: "#7C93BF", farShade: "#647AA8", mid: "#4F6489", midShade: "#3E5173", snow: "#FFFFFF", lagoon: ["#5BE7F2", "#13B5C9"], hills: "#3E8E3A", hills2: "#2F7A2E", pine: "#1F5C2A" },
  dusk: { sky: ["#090F24", "#22194F", "#5B2C83"], far: "#2A3466", farShade: "#222a57", mid: "#18224A", midShade: "#121a3b", snow: "#C9D6FF", lagoon: ["#2ED3E6", "#0E6E86"], hills: "#0E2433", hills2: "#0A1B27", pine: "#071520" },
} as const;

export default function AlpineBackdrop({ variant = "day", className = "" }: { variant?: "day" | "dusk"; className?: string }) {
  const p = PAL[variant];
  const id = (s: string) => `${variant}-${s}`;
  const dusk = variant === "dusk";
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <filter id={id("rough")} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="4" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={id("rock")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.09" numOctaves="5" seed="8" />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 0.95" />
        </filter>
        <filter id={id("mist")} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
        <filter id={id("grain")}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.06 0" />
        </filter>
        <linearGradient id={id("farShadeG")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={dusk ? 0.08 : 0.28} />
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={dusk ? 0.45 : 0.3} />
        </linearGradient>
        <linearGradient id={id("depth")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={dusk ? 0.55 : 0.35} />
        </linearGradient>
        <clipPath id={id("ridgeFar")}><path d={RIDGE_FAR} /></clipPath>
        <clipPath id={id("ridgeMid")}><path d={RIDGE_MID} /></clipPath>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset="0.6" stopColor={p.sky[1]} />
          <stop offset="1" stopColor={p.sky[2]} />
        </linearGradient>
        <radialGradient id={id("lagoon")} cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor={p.lagoon[0]} />
          <stop offset="1" stopColor={p.lagoon[1]} />
        </radialGradient>
        {BEAMS.map(([c], i) => (
          <linearGradient key={i} id={id(`beam${i}`)} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={c} stopOpacity="0.9" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </linearGradient>
        ))}
        <clipPath id={id("snowFar")}><path d={SNOW_FAR} /></clipPath>
        <clipPath id={id("snowMid")}><path d={SNOW_MID} /></clipPath>
      </defs>

      <rect width="1600" height="900" fill={`url(#${id("sky")})`} />

      {dusk ? (
        <g>
          {Array.from({ length: 60 }).map((_, i) => (
            <circle key={i} cx={(i * 263) % 1600} cy={(i * 97) % 330} r={i % 7 === 0 ? 2 : 1.1} fill="#fff" opacity={0.25 + ((i * 13) % 10) / 20} className={i % 5 === 0 ? "twinkle" : undefined} style={{ animationDelay: `${i % 4}s` }} />
          ))}
          {/* neon arena beams */}
          {BEAMS.map(([c, x, r], i) => (
            <g key={i}>
              <rect x={x} y="-100" width="80" height="920" fill={`url(#${id(`beam${i}`)})`} transform={`rotate(${r} ${x + 40} 820)`} opacity="0.35">
                <animate attributeName="opacity" values="0.15;0.4;0.15" dur={`${5 + i}s`} repeatCount="indefinite" />
              </rect>
              <ellipse cx={x + 40} cy="820" rx="190" ry="60" fill={c} opacity="0.2" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <circle cx="1310" cy="140" r="70" fill="#FFF6C9" opacity="0.9" />
          <circle cx="1310" cy="140" r="120" fill="#FFF6C9" opacity="0.25" />
          {[[220, 120, 1], [560, 80, 0.8], [980, 150, 1.2]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity="0.95" className="float-slow">
              <ellipse cx="0" cy="0" rx="70" ry="22" fill="#fff" />
              <ellipse cx="-30" cy="-14" rx="36" ry="22" fill="#fff" />
              <ellipse cx="22" cy="-18" rx="42" ry="26" fill="#fff" />
            </g>
          ))}
        </g>
      )}

      {/* far ridge: rough edges, snow, sun/shadow shading and rock texture */}
      <g filter={`url(#${id("rough")})`}>
        <path d={RIDGE_FAR} fill={p.far} />
        <path d={RIDGE_FAR} fill={p.farShade} transform="translate(26 0)" opacity="0.55" style={{ mixBlendMode: "multiply" }} clipPath={`url(#${id("snowFar")})`} />
        <path d={RIDGE_FAR} fill={p.snow} clipPath={`url(#${id("snowFar")})`} opacity={dusk ? 0.55 : 0.97} />
        <g clipPath={`url(#${id("ridgeFar")})`}>
          <rect width="1600" height="900" filter={`url(#${id("rock")})`} opacity={dusk ? 0.35 : 0.22} style={{ mixBlendMode: "multiply" }} />
          <rect width="1600" height="900" fill={`url(#${id("farShadeG")})`} />
        </g>
      </g>
      <ellipse cx="800" cy="470" rx="900" ry="60" fill={dusk ? "#6d5aa8" : "#ffffff"} opacity={dusk ? 0.22 : 0.55} filter={`url(#${id("mist")})`} />
      {/* mid ridge */}
      <g filter={`url(#${id("rough")})`}>
        <path d={RIDGE_MID} fill={p.mid} />
        <path d={RIDGE_MID} fill={p.snow} clipPath={`url(#${id("snowMid")})`} opacity={dusk ? 0.45 : 0.92} />
        <path d={RIDGE_MID} fill={p.midShade} transform="translate(34 0)" opacity="0.5" />
        <g clipPath={`url(#${id("ridgeMid")})`}>
          <rect width="1600" height="900" filter={`url(#${id("rock")})`} opacity={dusk ? 0.4 : 0.25} style={{ mixBlendMode: "multiply" }} />
          <rect width="1600" height="900" fill={`url(#${id("depth")})`} />
        </g>
      </g>
      <ellipse cx="800" cy="610" rx="950" ry="50" fill={dusk ? "#3d3f7a" : "#ffffff"} opacity={dusk ? 0.3 : 0.45} filter={`url(#${id("mist")})`} />

      {/* glacial lagoon */}
      <ellipse cx="800" cy="700" rx="360" ry="46" fill={`url(#${id("lagoon")})`} opacity={dusk ? 0.85 : 1} />
      <ellipse cx="760" cy="690" rx="200" ry="10" fill="#fff" opacity={dusk ? 0.15 : 0.35} />

      {/* foothills + pines */}
      <path d={HILLS} fill={p.hills} />
      <path d={HILLS} fill={p.hills2} transform="translate(0 60)" />
      {Array.from({ length: 34 }).map((_, i) => {
        const x = (i * 149) % 1600, y = 730 + ((i * 37) % 120), s = 0.7 + ((i * 7) % 6) / 10;
        return <path key={i} d="M0 0 L-14 0 L-3 -16 L-10 -16 L0 -34 L10 -16 L3 -16 L14 0 Z" fill={p.pine} transform={`translate(${x} ${y}) scale(${s})`} />;
      })}
      <rect width="1600" height="900" filter={`url(#${id("grain")})`} style={{ mixBlendMode: "overlay" }} />
    </svg>
  );
}
