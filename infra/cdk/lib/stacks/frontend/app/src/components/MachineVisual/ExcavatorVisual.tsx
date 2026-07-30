interface ExcavatorVisualProps {
  enabledSubsystems: Set<string>;
  effectiveSubsystems: Set<string>;
  colorOverrides?: Record<string, string>;
}

const OFF = "var(--color-text-body-secondary, rgba(128,128,128,0.15))";
const ENGINE = "#ff9900";
const OIL = "#e07b00";
const COOLANT = "#36b3e0";
const FUEL = "#d4a017";
const HYDRAULIC = "#539fe5";
const PUMP = "#3d7cc9";
const FLUID = "#7bbcf0";
const LEFT_TRACK = "#2ea043";
const RIGHT_TRACK = "#5ec46a";

function c(on: boolean, color: string) { return on ? color : OFF; }
function o(on: boolean, hi = 1, lo = 0.12) { return on ? hi : lo; }

export default function ExcavatorVisual({ effectiveSubsystems: s, colorOverrides: co }: ExcavatorVisualProps) {
  const engine = s.has("engine");
  const oil = s.has("engine-oil");
  const coolant = s.has("coolant");
  const fuel = s.has("fuel");
  const hydraulic = s.has("hydraulic");
  const pump = s.has("hydraulic-pump");
  const fluid = s.has("hydraulic-fluid");
  const left = s.has("left-track");
  const right = s.has("right-track");
  const anyTrack = left || right || s.has("tracks");
  const none = !engine && !oil && !coolant && !fuel && !hydraulic && !pump && !fluid && !anyTrack;

  // Use color overrides if provided (for health-based coloring)
  const eC = co?.engine || ENGINE;
  const oC = co?.oil || OIL;
  const cC = co?.coolant || COOLANT;
  const fC = co?.fuel || FUEL;
  const hC = co?.hydraulic || HYDRAULIC;
  const pC = co?.pump || PUMP;
  const flC = co?.fluid || FLUID;
  const ltC = co?.leftTrack || LEFT_TRACK;
  const rtC = co?.rightTrack || RIGHT_TRACK;

  // Neutral color that works in both light and dark mode
  const N = "currentColor";

  return (
    <svg viewBox="0 0 440 240" width="100%" height="180" style={{ display: "block", color: "var(--color-text-body-secondary, #888)" }}>

      {/* ── LEFT TRACK ──────────────────────────────── */}
      <g opacity={o(left)}>
        <path d="M60 195 Q60 175 80 175 L170 175 Q190 175 190 195 L190 210 Q190 225 170 225 L80 225 Q60 225 60 210 Z"
          fill={c(left, ltC)} opacity={0.2} stroke={c(left, ltC)} strokeWidth="1.5" />
        <circle cx="82" cy="200" r="12" fill={c(left, ltC)} opacity={0.4} />
        <circle cx="125" cy="205" r="9" fill={c(left, ltC)} opacity={0.3} />
        <circle cx="168" cy="200" r="12" fill={c(left, ltC)} opacity={0.4} />
        {/* Drive sprocket */}
        <circle cx="82" cy="200" r="6" fill={c(left, ltC)} opacity={0.6} />
        <circle cx="168" cy="200" r="6" fill={c(left, ltC)} opacity={0.6} />
      </g>
      {left && <text x="125" y="240" textAnchor="middle" fill={ltC} fontSize="9">LEFT TRACK</text>}

      {/* ── RIGHT TRACK ─────────────────────────────── */}
      <g opacity={o(right)}>
        <path d="M200 195 Q200 175 220 175 L310 175 Q330 175 330 195 L330 210 Q330 225 310 225 L220 225 Q200 225 200 210 Z"
          fill={c(right, rtC)} opacity={0.2} stroke={c(right, rtC)} strokeWidth="1.5" />
        <circle cx="222" cy="200" r="12" fill={c(right, rtC)} opacity={0.4} />
        <circle cx="265" cy="205" r="9" fill={c(right, rtC)} opacity={0.3} />
        <circle cx="308" cy="200" r="12" fill={c(right, rtC)} opacity={0.4} />
        <circle cx="222" cy="200" r="6" fill={c(right, rtC)} opacity={0.6} />
        <circle cx="308" cy="200" r="6" fill={c(right, rtC)} opacity={0.6} />
      </g>
      {right && <text x="265" y="240" textAnchor="middle" fill={rtC} fontSize="9">RIGHT TRACK</text>}

      {/* Track frame connector */}
      {anyTrack && <rect x="185" y="185" width="20" height="20" rx="3" fill={N} opacity={0.35} />}

      {/* ── MAIN BODY (upper structure) ──────────────── */}
      {/* Turntable base */}
      <ellipse cx="195" cy="172" rx="85" ry="8" fill={N} opacity={0.25} stroke={N} strokeOpacity={0.6} strokeWidth="1" />

      {/* Cab */}
      <rect x="210" y="105" width="70" height="65" rx="6" fill={N} opacity={0.3} stroke={N} strokeOpacity={0.6} strokeWidth="1" />
      {/* Cab window */}
      <rect x="220" y="112" width="40" height="30" rx="3" fill={N} opacity={0.15} stroke={N} strokeOpacity={0.5} strokeWidth="1" />
      {/* Cab roof */}
      <rect x="208" y="100" width="74" height="8" rx="3" fill={N} opacity={0.4} />

      {/* Counterweight */}
      <path d="M280 110 L340 120 L340 168 L280 170 Z" fill={N} opacity={0.25} stroke={N} strokeOpacity={0.6} strokeWidth="1" />

      {/* ── ENGINE COMPARTMENT ──────────────────────── */}
      <g opacity={o(engine)}>
        <rect x="290" y="125" width="42" height="38" rx="4" fill={c(engine, eC)} opacity={0.2} />
        {/* Engine block */}
        <rect x="296" y="132" width="18" height="14" rx="2" fill={c(engine, eC)} opacity={0.5} />
        <rect x="296" y="148" width="18" height="8" rx="2" fill={c(engine, eC)} opacity={0.35} />
        {/* Exhaust stack */}
        <rect x="318" y="100" width="6" height="30" rx="2" fill={c(engine, eC)} opacity={0.4} />
        <ellipse cx="321" cy="97" rx="5" ry="4" fill={c(engine, eC)} opacity={0.15} />
      </g>
      {engine && <text x="311" y="120" textAnchor="middle" fill={eC} fontSize="9" fontWeight="bold">ENGINE</text>}

      {/* ── ENGINE OIL ──────────────────────────────── */}
      <g opacity={o(oil)}>
        <rect x="335" y="130" width="18" height="18" rx="3" fill={c(oil, oC)} opacity={0.3} />
        <path d="M344 133 L347 140 A3.5 3.5 0 0 1 341 140 Z" fill={c(oil, oC)} opacity={0.7} />
      </g>
      {oil && <text x="344" y="155" textAnchor="middle" fill={oC} fontSize="7">OIL</text>}

      {/* ── COOLANT ─────────────────────────────────── */}
      <g opacity={o(coolant)}>
        <rect x="335" y="150" width="18" height="16" rx="3" fill={c(coolant, cC)} opacity={0.25} />
        <path d="M338 156 Q342 153 346 156 Q350 159 354 156" fill="none" stroke={c(coolant, cC)} strokeWidth="1.5" opacity={0.7} />
        <path d="M338 160 Q342 157 346 160 Q350 163 354 160" fill="none" stroke={c(coolant, cC)} strokeWidth="1.5" opacity={0.5} />
      </g>
      {coolant && <text x="344" y="173" textAnchor="middle" fill={cC} fontSize="7">COOLANT</text>}

      {/* ── FUEL ────────────────────────────────────── */}
      <g opacity={o(fuel)}>
        <rect x="290" y="165" width="20" height="14" rx="3" fill={c(fuel, fC)} opacity={0.25} />
        <circle cx="300" cy="171" r="5" fill="none" stroke={c(fuel, fC)} strokeWidth="1.5" opacity={0.6} />
        <line x1="300" y1="171" x2="303" y2="168" stroke={c(fuel, fC)} strokeWidth="1.5" opacity={0.8} />
      </g>
      {fuel && <text x="300" y="185" textAnchor="middle" fill={fC} fontSize="7">FUEL</text>}

      {/* ── HYDRAULIC BOOM (main arm) ───────────────── */}
      <g opacity={o(hydraulic)}>
        {/* Boom - thick main arm from cab pivot to elbow */}
        <polygon points="195,120 195,130 80,65 80,55" fill={c(hydraulic, hC)} opacity={0.35} />
        <line x1="195" y1="125" x2="80" y2="60" stroke={c(hydraulic, hC)} strokeWidth="2" opacity={0.6} />

        {/* Dipper arm (stick) - from elbow down to bucket */}
        <polygon points="80,55 80,65 30,130 25,125" fill={c(hydraulic, hC)} opacity={0.3} />
        <line x1="80" y1="60" x2="28" y2="128" stroke={c(hydraulic, hC)} strokeWidth="1.5" opacity={0.5} />

        {/* Bucket */}
        <path d="M25 125 L10 145 L15 155 L45 155 L40 140 L30 130 Z" fill={c(hydraulic, hC)} opacity={0.35} stroke={c(hydraulic, hC)} strokeWidth="1.5" />
        {/* Bucket teeth */}
        <line x1="15" y1="155" x2="13" y2="162" stroke={c(hydraulic, hC)} strokeWidth="2" opacity={0.5} />
        <line x1="25" y1="155" x2="23" y2="162" stroke={c(hydraulic, hC)} strokeWidth="2" opacity={0.5} />
        <line x1="35" y1="155" x2="33" y2="162" stroke={c(hydraulic, hC)} strokeWidth="2" opacity={0.5} />

        {/* Pivot joints */}
        <circle cx="195" cy="125" r="5" fill={c(hydraulic, hC)} opacity={0.7} />
        <circle cx="80" cy="60" r="4" fill={c(hydraulic, hC)} opacity={0.7} />
        <circle cx="28" cy="128" r="3" fill={c(hydraulic, hC)} opacity={0.7} />
      </g>
      {hydraulic && <text x="130" y="40" textAnchor="middle" fill={hC} fontSize="10" fontWeight="bold">HYDRAULIC</text>}

      {/* ── HYDRAULIC PUMP (boom cylinder) ──────────── */}
      <g opacity={o(pump)}>
        {/* Boom cylinder - large, visible */}
        <line x1="200" y1="135" x2="120" y2="75" stroke={c(pump, pC)} strokeWidth="5" strokeLinecap="round" />
        {/* Cylinder body */}
        <rect x="145" y="92" width="30" height="8" rx="3" fill={c(pump, pC)} opacity={0.5}
          transform="rotate(-30 160 96)" />
        {/* Piston rod */}
        <line x1="120" y1="75" x2="140" y2="85" stroke={c(pump, pC)} strokeWidth="3" opacity={0.7} />
        {/* Mount points */}
        <circle cx="200" cy="135" r="4" fill={c(pump, pC)} opacity={0.6} />
        <circle cx="120" cy="75" r="4" fill={c(pump, pC)} opacity={0.6} />
      </g>
      {pump && <text x="170" y="72" textAnchor="middle" fill={pC} fontSize="8" fontWeight="bold">PUMP</text>}

      {/* ── HYDRAULIC FLUID (stick cylinder + reservoir) */}
      <g opacity={o(fluid)}>
        {/* Stick cylinder */}
        <line x1="85" y1="70" x2="45" y2="110" stroke={c(fluid, flC)} strokeWidth="4" strokeLinecap="round" />
        <circle cx="85" cy="70" r="3" fill={c(fluid, flC)} opacity={0.6} />
        <circle cx="45" cy="110" r="3" fill={c(fluid, flC)} opacity={0.6} />
        {/* Hydraulic fluid reservoir on body */}
        <rect x="270" y="145" width="16" height="20" rx="3" fill={c(fluid, flC)} opacity={0.3} />
        <rect x="272" y="155" width="12" height="8" rx="1" fill={c(fluid, flC)} opacity={0.5} />
      </g>
      {fluid && <text x="60" y="100" textAnchor="middle" fill={flC} fontSize="8">FLUID</text>}

      {/* ── Empty state ─────────────────────────────── */}
      {none && <text x="195" y="140" textAnchor="middle" fill={N} opacity={0.6} fontSize="12">Select sensors to preview</text>}
    </svg>
  );
}
