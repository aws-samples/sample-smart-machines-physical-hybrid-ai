interface TruckVisualProps {
  enabledSubsystems: Set<string>;
  effectiveSubsystems: Set<string>;
}

const OFF = "var(--color-text-body-secondary, rgba(128,128,128,0.15))";
const ENGINE = "#ff9900";
const TRANSMISSION = "#b07ce8";
const BRAKES = "#d13212";
const TIRE_FL = "#2ea043";
const TIRE_FR = "#5ec46a";
const TIRE_RL = "#1a7f32";
const TIRE_RR = "#3db854";
const CARGO = "#539fe5";
const FUEL = "#d4a017";

function c(on: boolean, color: string) { return on ? color : OFF; }
function o(on: boolean, hi = 1, lo = 0.12) { return on ? hi : lo; }

export default function TruckVisual({ effectiveSubsystems: s }: TruckVisualProps) {
  const engine = s.has("engine");
  const transmission = s.has("transmission");
  const brakes = s.has("brakes");
  const fl = s.has("fl-tire");
  const fr = s.has("fr-tire");
  const rl = s.has("rl-tire");
  const rr = s.has("rr-tire");
  const anyTire = fl || fr || rl || rr || s.has("tires");
  const cargo = s.has("cargo");
  const fuel = s.has("fuel");
  const none = !engine && !transmission && !brakes && !anyTire && !cargo && !fuel;

  const N = "currentColor";

  return (
    <svg viewBox="0 0 460 220" width="100%" height="175" style={{ display: "block", color: "var(--color-text-body-secondary, #888)" }}>

      {/* ── CAB ──────────────────────────────────────── */}
      <g>
        {/* Cab body */}
        <rect x="30" y="68" width="95" height="72" rx="5" fill={N} opacity={0.3} stroke={N} strokeOpacity={0.6} strokeWidth="1.5" />
        {/* Windshield */}
        <path d="M38 75 L55 60 L100 60 L115 75 Z" fill={N} opacity={0.15} stroke={N} strokeOpacity={0.5} strokeWidth="1" />
        {/* Side window */}
        <rect x="40" y="78" width="38" height="28" rx="3" fill={N} opacity={0.12} stroke={N} strokeOpacity={0.4} strokeWidth="1" />
        {/* Door */}
        <rect x="82" y="78" width="35" height="52" rx="2" fill={N} opacity={0.08} stroke={N} strokeOpacity={0.35} strokeWidth="1" />
        {/* Door handle */}
        <rect x="90" y="100" width="10" height="3" rx="1" fill={N} opacity={0.4} />
        {/* Mirror */}
        <rect x="22" y="80" width="8" height="16" rx="2" fill={N} opacity={0.35} />
        {/* Headlight */}
        <rect x="30" y="125" width="10" height="8" rx="2" fill={N} opacity={0.25} />
      </g>

      {/* ── HOOD / ENGINE BAY ────────────────────────── */}
      <g opacity={o(engine)}>
        {/* Hood */}
        <rect x="30" y="55" width="95" height="14" rx="3" fill={c(engine, ENGINE)} opacity={0.2} stroke={c(engine, ENGINE)} strokeWidth="1" />
        {/* Engine block under hood */}
        <rect x="45" y="100" width="30" height="22" rx="3" fill={c(engine, ENGINE)} opacity={0.3} />
        <rect x="50" y="104" width="12" height="10" rx="2" fill={c(engine, ENGINE)} opacity={0.5} />
        <rect x="50" y="116" width="12" height="4" rx="1" fill={c(engine, ENGINE)} opacity={0.35} />
        {/* Exhaust pipe */}
        <rect x="120" y="42" width="5" height="28" rx="2" fill={c(engine, ENGINE)} opacity={0.4} />
        <ellipse cx="122" cy="40" rx="4" ry="3" fill={c(engine, ENGINE)} opacity={0.15} />
      </g>
      {engine && <text x="72" y="48" textAnchor="middle" fill={ENGINE} fontSize="9" fontWeight="bold">ENGINE</text>}

      {/* ── CHASSIS FRAME RAILS ──────────────────────── */}
      <rect x="30" y="142" width="400" height="8" rx="2" fill={N} opacity={0.2} />
      <rect x="30" y="152" width="400" height="4" rx="1" fill={N} opacity={0.15} />

      {/* ── DUMP BED (cargo) ──────────────────────────── */}
      <g opacity={o(cargo)}>
        {/* Bed floor */}
        <rect x="135" y="138" width="280" height="8" rx="2" fill={c(cargo, CARGO)} opacity={0.3} />
        {/* Bed sides */}
        <polygon points="135,60 135,138 140,138 140,65" fill={c(cargo, CARGO)} opacity={0.25} stroke={c(cargo, CARGO)} strokeWidth="1.5" />
        <polygon points="415,65 415,138 410,138 410,70" fill={c(cargo, CARGO)} opacity={0.25} stroke={c(cargo, CARGO)} strokeWidth="1.5" />
        {/* Bed back wall */}
        <rect x="408" y="62" width="8" height="78" rx="2" fill={c(cargo, CARGO)} opacity={0.3} stroke={c(cargo, CARGO)} strokeWidth="1" />
        {/* Bed top rail */}
        <line x1="135" y1="60" x2="416" y2="62" stroke={c(cargo, CARGO)} strokeWidth="2" opacity={0.5} />
        {/* Cross ribs */}
        <line x1="200" y1="65" x2="200" y2="138" stroke={c(cargo, CARGO)} strokeWidth="1" opacity={0.2} />
        <line x1="275" y1="63" x2="275" y2="138" stroke={c(cargo, CARGO)} strokeWidth="1" opacity={0.2} />
        <line x1="350" y1="64" x2="350" y2="138" stroke={c(cargo, CARGO)} strokeWidth="1" opacity={0.2} />
        {/* Hinge at back */}
        <circle cx="412" cy="138" r="4" fill={c(cargo, CARGO)} opacity={0.5} />
        {/* Hydraulic lift cylinder */}
        <line x1="160" y1="145" x2="190" y2="90" stroke={c(cargo, CARGO)} strokeWidth="3" opacity={0.35} />
        <circle cx="160" cy="145" r="3" fill={c(cargo, CARGO)} opacity={0.5} />
      </g>
      {cargo && <text x="275" y="52" textAnchor="middle" fill={CARGO} fontSize="10" fontWeight="bold">DUMP BED</text>}

      {/* ── FUEL TANK (side-mounted) ─────────────────── */}
      <g opacity={o(fuel)}>
        <rect x="160" y="145" width="75" height="25" rx="6" fill={c(fuel, FUEL)} opacity={0.3} stroke={c(fuel, FUEL)} strokeWidth="1.5" />
        {/* Fuel cap */}
        <circle cx="220" cy="151" r="4" fill={c(fuel, FUEL)} opacity={0.5} />
        {/* Fuel gauge */}
        <circle cx="195" cy="160" r="6" fill="none" stroke={c(fuel, FUEL)} strokeWidth="1.5" opacity={0.5} />
        <line x1="195" y1="160" x2="199" y2="156" stroke={c(fuel, FUEL)} strokeWidth="1.5" opacity={0.7} />
      </g>
      {fuel && <text x="197" y="180" textAnchor="middle" fill={FUEL} fontSize="8">FUEL</text>}

      {/* ── TRANSMISSION ─────────────────────────────── */}
      <g opacity={o(transmission)}>
        <rect x="100" y="148" width="30" height="16" rx="3" fill={c(transmission, TRANSMISSION)} opacity={0.3} />
        {/* Gears */}
        <circle cx="110" cy="156" r="5" fill="none" stroke={c(transmission, TRANSMISSION)} strokeWidth="1.5" opacity={0.6} />
        <circle cx="122" cy="156" r="4" fill="none" stroke={c(transmission, TRANSMISSION)} strokeWidth="1.5" opacity={0.5} />
        {/* Drive shaft */}
        <line x1="130" y1="156" x2="280" y2="156" stroke={c(transmission, TRANSMISSION)} strokeWidth="2" opacity={0.3} strokeDasharray="4 3" />
      </g>
      {transmission && <text x="115" y="175" textAnchor="middle" fill={TRANSMISSION} fontSize="7">TRANS</text>}

      {/* ── FRONT LEFT TIRE ──────────────────────────── */}
      <g opacity={o(fl || anyTire)}>
        <circle cx="65" cy="190" r="22" fill={c(fl || anyTire, TIRE_FL)} opacity={0.12} stroke={c(fl || anyTire, TIRE_FL)} strokeWidth="5" />
        <circle cx="65" cy="190" r="13" fill={c(fl || anyTire, TIRE_FL)} opacity={0.08} stroke={c(fl || anyTire, TIRE_FL)} strokeWidth="1" />
        <circle cx="65" cy="190" r="5" fill={c(fl || anyTire, TIRE_FL)} opacity={0.4} />
      </g>
      {fl && <text x="65" y="220" textAnchor="middle" fill={TIRE_FL} fontSize="7">FL</text>}

      {/* ── FRONT RIGHT TIRE ─────────────────────────── */}
      <g opacity={o(fr || anyTire)}>
        <circle cx="125" cy="190" r="22" fill={c(fr || anyTire, TIRE_FR)} opacity={0.12} stroke={c(fr || anyTire, TIRE_FR)} strokeWidth="5" />
        <circle cx="125" cy="190" r="13" fill={c(fr || anyTire, TIRE_FR)} opacity={0.08} stroke={c(fr || anyTire, TIRE_FR)} strokeWidth="1" />
        <circle cx="125" cy="190" r="5" fill={c(fr || anyTire, TIRE_FR)} opacity={0.4} />
      </g>
      {fr && <text x="125" y="220" textAnchor="middle" fill={TIRE_FR} fontSize="7">FR</text>}

      {/* ── REAR LEFT TIRES (dual — inner + outer) ────── */}
      <g opacity={o(rl || anyTire)}>
        <circle cx="290" cy="190" r="22" fill={c(rl || anyTire, TIRE_RL)} opacity={0.12} stroke={c(rl || anyTire, TIRE_RL)} strokeWidth="5" />
        <circle cx="290" cy="190" r="13" fill={c(rl || anyTire, TIRE_RL)} opacity={0.08} stroke={c(rl || anyTire, TIRE_RL)} strokeWidth="1" />
        <circle cx="290" cy="190" r="5" fill={c(rl || anyTire, TIRE_RL)} opacity={0.4} />
        <circle cx="330" cy="190" r="22" fill={c(rl || anyTire, TIRE_RL)} opacity={0.12} stroke={c(rl || anyTire, TIRE_RL)} strokeWidth="5" />
        <circle cx="330" cy="190" r="13" fill={c(rl || anyTire, TIRE_RL)} opacity={0.08} stroke={c(rl || anyTire, TIRE_RL)} strokeWidth="1" />
        <circle cx="330" cy="190" r="5" fill={c(rl || anyTire, TIRE_RL)} opacity={0.4} />
      </g>
      {rl && <text x="310" y="220" textAnchor="middle" fill={TIRE_RL} fontSize="7">RL (dual)</text>}

      {/* ── REAR RIGHT TIRES (dual — inner + outer) ───── */}
      <g opacity={o(rr || anyTire)}>
        <circle cx="370" cy="190" r="22" fill={c(rr || anyTire, TIRE_RR)} opacity={0.12} stroke={c(rr || anyTire, TIRE_RR)} strokeWidth="5" />
        <circle cx="370" cy="190" r="13" fill={c(rr || anyTire, TIRE_RR)} opacity={0.08} stroke={c(rr || anyTire, TIRE_RR)} strokeWidth="1" />
        <circle cx="370" cy="190" r="5" fill={c(rr || anyTire, TIRE_RR)} opacity={0.4} />
        <circle cx="410" cy="190" r="22" fill={c(rr || anyTire, TIRE_RR)} opacity={0.12} stroke={c(rr || anyTire, TIRE_RR)} strokeWidth="5" />
        <circle cx="410" cy="190" r="13" fill={c(rr || anyTire, TIRE_RR)} opacity={0.08} stroke={c(rr || anyTire, TIRE_RR)} strokeWidth="1" />
        <circle cx="410" cy="190" r="5" fill={c(rr || anyTire, TIRE_RR)} opacity={0.4} />
      </g>
      {rr && <text x="390" y="220" textAnchor="middle" fill={TIRE_RR} fontSize="7">RR (dual)</text>}


      {/* ── BRAKES (discs visible inside wheels) ──────── */}
      <g opacity={o(brakes)}>
        <circle cx="65" cy="190" r="10" fill="none" stroke={c(brakes, BRAKES)} strokeWidth="3" opacity={0.6} strokeDasharray="4 3" />
        <circle cx="125" cy="190" r="10" fill="none" stroke={c(brakes, BRAKES)} strokeWidth="3" opacity={0.6} strokeDasharray="4 3" />
        <circle cx="290" cy="190" r="10" fill="none" stroke={c(brakes, BRAKES)} strokeWidth="3" opacity={0.6} strokeDasharray="4 3" />
        <circle cx="330" cy="190" r="10" fill="none" stroke={c(brakes, BRAKES)} strokeWidth="3" opacity={0.6} strokeDasharray="4 3" />
        <circle cx="370" cy="190" r="10" fill="none" stroke={c(brakes, BRAKES)} strokeWidth="3" opacity={0.6} strokeDasharray="4 3" />
        <circle cx="410" cy="190" r="10" fill="none" stroke={c(brakes, BRAKES)} strokeWidth="3" opacity={0.6} strokeDasharray="4 3" />
      </g>
      {brakes && <text x="350" y="175" textAnchor="middle" fill={BRAKES} fontSize="8">BRAKES</text>}

      {/* ── AXLES ────────────────────────────────────── */}
      {anyTire && (
        <g>
          <line x1="65" y1="165" x2="125" y2="165" stroke={N} strokeWidth="3" opacity={0.3} />
          <line x1="65" y1="165" x2="65" y2="175" stroke={N} strokeWidth="2" opacity={0.3} />
          <line x1="125" y1="165" x2="125" y2="175" stroke={N} strokeWidth="2" opacity={0.3} />
          <line x1="290" y1="160" x2="410" y2="160" stroke={N} strokeWidth="4" opacity={0.25} />
          <line x1="310" y1="160" x2="310" y2="172" stroke={N} strokeWidth="3" opacity={0.3} />
          <line x1="390" y1="160" x2="390" y2="172" stroke={N} strokeWidth="3" opacity={0.3} />
        </g>
      )}

      {/* ── Empty state ─────────────────────────────── */}
      {none && <text x="230" y="130" textAnchor="middle" fill={N} opacity={0.6} fontSize="12">Select sensors to preview</text>}
    </svg>
  );
}
