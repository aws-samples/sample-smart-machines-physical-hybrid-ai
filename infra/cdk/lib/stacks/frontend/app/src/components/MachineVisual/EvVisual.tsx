interface EvVisualProps {
  enabledSubsystems: Set<string>;
  effectiveSubsystems: Set<string>;
}

const OFF = "var(--color-text-body-secondary, rgba(128,128,128,0.15))";
const BATTERY = "#2ea043";
const CHARGING = "#4ade80";
const THERMAL_C = "#36b3e0";
const MOTOR_C = "#ff9900";
const INVERTER_C = "#e07b00";
const BRAKE_C = "#ef4444";
const CHASSIS_C = "#a78bfa";
const TIRE_C = "#7bbcf0";

function c(on: boolean, color: string) {
  return on ? color : OFF;
}

function o(on: boolean, hi = 1, lo = 0.1) {
  return on ? hi : lo;
}

export default function EvVisual({ effectiveSubsystems: s }: EvVisualProps) {
  const battery = s.has("battery");
  const charging = s.has("charging");
  const thermal = s.has("thermal");
  const frontMotor = s.has("front-motor");
  const rlMotor = s.has("rear-motors");
  const rrMotor = s.has("rear-motors");
  const inverter = s.has("inverter");
  const brakes = s.has("brakes");
  const chassis = s.has("chassis");

  const fl = s.has("front-tires");
  const fr = s.has("front-tires");
  const rl = s.has("rear-tires");
  const rr = s.has("rear-tires");

  const anyMotor = frontMotor || rlMotor || rrMotor;
  const anyTire = fl || fr || rl || rr;
  const none =
    !battery &&
    !charging &&
    !thermal &&
    !anyMotor &&
    !inverter &&
    !brakes &&
    !chassis &&
    !anyTire;

  const frontTire = fl || fr;
  const rearTire = rl || rr;

  const N = "currentColor";

  // Model S-like proportions
  const fX = 122;
  const rX = 390;
  const wY = 162;
  const wR = 24;

  const batteryX = 160;
  const batteryY = 154;
  const batteryW = 194;
  const batteryH = 20;

  const frontMotorX = 145;
  const frontMotorY = 132;

  const rearDriveX = 360;
  const rearDriveY = 132;

  return (
    <svg
      viewBox="0 30 500 160"
      width="100%"
      height="165"
      style={{
        display: "block",
        color: "var(--color-text-body-secondary, #888)",
      }}
      aria-label="Tesla Model S systems visualization"
      role="img"
    >
      <defs>
        <clipPath id="ev-body-clip">
          <path
            d={`
              M 34 180
              C 38 179, 44 178, 52 178
              L 82 177
              C 88 131, 102 121, 120 121
              C 138 121, 152 131, 158 177
              L 354 177
              C 360 131, 374 121, 392 121
              C 410 121, 424 131, 430 177
              L 448 176

              C 456 146, 462 143, 464 139
              C 464 135, 461 132, 455 130
              C 445 127, 435 124, 427 120
              C 417 115, 407 107, 396 108
              C 381 93, 365 81, 344 72
              C 321 62, 294 58, 266 60
              C 239 62, 218 70, 201 84
              C 188 95, 177 105, 167 112
              C 160 107, 148 108, 128 108
              C 114 109, 100 111, 86 114
              C 68 118, 52 122, 42 126
              C 37 128, 35 130, 34 132
              Z
            `}
          />
        </clipPath>

        <linearGradient id="bodyShade" x1="0" y1="40" x2="0" y2="155">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="55%" stopColor="currentColor" stopOpacity="0.24" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.32" />
        </linearGradient>

        <linearGradient id="glassShade" x1="180" y1="58" x2="395" y2="120">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.15" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.05" />
        </linearGradient>

        <linearGradient id="batteryFill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={BATTERY} stopOpacity="0.18" />
          <stop offset="100%" stopColor={BATTERY} stopOpacity="0.28" />
        </linearGradient>
      </defs>

      {/* BODY */}
      <g clipPath="url(#ev-body-clip)">
        <path
          d={`
            M 34 180
            C 38 179, 44 178, 52 178
            L 82 177
            C 88 131, 102 121, 120 121
            C 138 121, 152 131, 158 177
            L 354 177
            C 360 131, 374 121, 392 121
            C 410 121, 424 131, 430 177
            L 448 176

            C 456 146, 462 143, 464 139
            C 464 135, 461 132, 455 130
            C 445 127, 435 124, 427 120
            C 417 115, 407 107, 396 108
            C 381 93, 365 81, 344 72
            C 321 62, 294 58, 266 60
            C 239 62, 218 70, 201 84
            C 188 95, 177 105, 167 112
            C 160 107, 148 108, 128 108
            C 114 109, 100 111, 86 114
            C 68 118, 52 122, 42 126
            C 37 128, 35 130, 34 132
            Z
          `}
          fill="url(#bodyShade)"
          stroke={N}
          strokeOpacity={0.42}
          strokeWidth="1"
        />

        {/* Shoulder line */}
        <path
          d={`
            M 82 129
            C 110 124, 141 119, 169 113
            C 182 110, 192 103, 201 94
            C 213 81, 227 71, 245 65
            C 270 58, 296 58, 321 64
            C 345 70, 366 82, 386 101
            C 399 113, 413 121, 430 127
          `}
          fill="none"
          stroke={N}
          strokeOpacity={0.16}
          strokeWidth="1"
        />

        {/* Glasshouse - simplified, lower, cleaner */}
        <path
          d={`
            M 200 73
            C 218 60, 241 53, 268 52
            C 297 51, 324 57, 347 69
            C 366 79, 382 92, 396 107
            L 381 109
            C 364 108, 345 106, 324 104
            C 299 101, 270 100, 238 101
            C 224 101, 212 101, 202 102
            Z
          `}
          fill="url(#glassShade)"
          stroke={N}
          strokeOpacity={0.12}
          strokeWidth="0.6"
        />

        {/* Windshield / A-pillar */}
        <path
          d={`
            M 199 74
            C 205 69, 212 64, 221 60
            L 228 101
            L 202 102
            Z
          `}
          fill={N}
          opacity={0.05}
        />

        {/* Rear glass */}
        <path
          d={`
            M 347 69
            C 366 79, 382 92, 396 107
            L 372 107
            C 363 106, 353 105, 342 104
            Z
          `}
          fill={N}
          opacity={0.05}
        />

        {/* Door cuts */}
        <line
          x1="247"
          y1="102"
          x2="247"
          y2="149"
          stroke={N}
          strokeOpacity={0.11}
          strokeWidth="0.7"
        />
        <line
          x1="318"
          y1="104"
          x2="318"
          y2="149"
          stroke={N}
          strokeOpacity={0.11}
          strokeWidth="0.7"
        />

        {/* Flush handles */}
        <line
          x1="222"
          y1="111"
          x2="236"
          y2="110"
          stroke={N}
          strokeOpacity={0.22}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line
          x1="293"
          y1="109"
          x2="307"
          y2="109"
          stroke={N}
          strokeOpacity={0.22}
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Lower sill */}
        <line
          x1="56"
          y1="153"
          x2="442"
          y2="153"
          stroke={N}
          strokeOpacity={0.1}
          strokeWidth="0.6"
        />

        {/* Front headlight */}
        <path
          d={`
            M 48 139
            C 59 135, 69 131, 80 126
          `}
          fill="none"
          stroke={N}
          strokeOpacity={0.48}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Rear taillight */}
        <path
          d={`
            M 452 139
            C 440 136, 426 132, 410 126
          `}
          fill="none"
          stroke={N}
          strokeOpacity={0.48}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* WHEEL ARCH LINES */}
      <path
        d={`
          M ${fX - 33} 149
          C ${fX - 29} 130, ${fX - 14} 119, ${fX} 119
          C ${fX + 14} 119, ${fX + 29} 130, ${fX + 33} 149
        `}
        fill="none"
        stroke={N}
        strokeOpacity={0.18}
        strokeWidth="0.9"
      />
      <path
        d={`
          M ${rX - 33} 149
          C ${rX - 29} 130, ${rX - 14} 119, ${rX} 119
          C ${rX + 14} 119, ${rX + 29} 130, ${rX + 33} 149
        `}
        fill="none"
        stroke={N}
        strokeOpacity={0.18}
        strokeWidth="0.9"
      />

      {/* BATTERY PACK */}
      <g opacity={o(battery)}>
        <rect
          x={batteryX}
          y={batteryY}
          width={batteryW}
          height={batteryH}
          rx="4"
          fill="url(#batteryFill)"
          stroke={c(battery, BATTERY)}
          strokeWidth="0.8"
        />
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x={batteryX + 8 + i * 23.2}
            y={batteryY + 4}
            width="16"
            height="8"
            rx="2"
            fill={c(battery, BATTERY)}
            opacity={0.32}
          />
        ))}
      </g>
      {battery && (
        <text
          x={batteryX + batteryW / 2}
          y="196"
          textAnchor="middle"
          fill={BATTERY}
          fontSize="8"
          fontWeight="bold"
        >
          BATTERY PACK
        </text>
      )}

      {/* CHARGING PORT - rear left-ish, where Tesla usually reads better visually */}
      <g opacity={o(charging)}>
        <rect
          x="418"
          y="123"
          width="10"
          height="8"
          rx="2"
          fill={c(charging, CHARGING)}
          opacity={0.34}
          stroke={c(charging, CHARGING)}
          strokeWidth="0.7"
        />
        <path
          d="M422 124 L424 128 L421 127 L423 131"
          fill="none"
          stroke={c(charging, CHARGING)}
          strokeWidth="1"
          opacity={0.85}
        />
      </g>
      {charging && (
        <text
          x="423"
          y="118"
          textAnchor="middle"
          fill={CHARGING}
          fontSize="6"
        >
          CHARGE
        </text>
      )}

      {/* THERMAL LOOP / HEAT PUMP AREA */}
      <g opacity={o(thermal)}>
        <rect
          x="178"
          y="131"
          width="28"
          height="12"
          rx="3"
          fill={c(thermal, THERMAL_C)}
          opacity={0.18}
          stroke={c(thermal, THERMAL_C)}
          strokeWidth="0.7"
        />
        <path
          d="M183 137 Q188 132 193 137 Q198 142 203 137"
          fill="none"
          stroke={c(thermal, THERMAL_C)}
          strokeWidth="1"
          opacity={0.65}
        />
      </g>
      {thermal && (
        <text
          x="192"
          y="127"
          textAnchor="middle"
          fill={THERMAL_C}
          fontSize="6"
        >
          THERMAL
        </text>
      )}

      {/* FRONT MOTOR */}
      <g opacity={o(frontMotor)}>
        <circle
          cx={frontMotorX}
          cy={frontMotorY}
          r="10"
          fill={c(frontMotor, MOTOR_C)}
          opacity={0.18}
          stroke={c(frontMotor, MOTOR_C)}
          strokeWidth="0.9"
        />
        <circle
          cx={frontMotorX}
          cy={frontMotorY}
          r="5"
          fill={c(frontMotor, MOTOR_C)}
          opacity={0.38}
        />
        <circle
          cx={frontMotorX}
          cy={frontMotorY}
          r="2"
          fill={c(frontMotor, MOTOR_C)}
          opacity={0.75}
        />
      </g>
      {frontMotor && (
        <text
          x={frontMotorX}
          y="117"
          textAnchor="middle"
          fill={MOTOR_C}
          fontSize="7"
          fontWeight="bold"
        >
          FRONT MOTOR
        </text>
      )}

      {/* REAR DRIVE UNIT - use two highlights if you want plaid-like semantics without ruining the side view */}
      <g opacity={o(rlMotor || rrMotor)}>
        <ellipse
          cx={rearDriveX}
          cy={rearDriveY}
          rx="18"
          ry="10"
          fill={c(rlMotor || rrMotor, MOTOR_C)}
          opacity={0.16}
          stroke={c(rlMotor || rrMotor, MOTOR_C)}
          strokeWidth="0.9"
        />
        {rlMotor && (
          <circle
            cx={rearDriveX - 7}
            cy={rearDriveY}
            r="5"
            fill={c(rlMotor, MOTOR_C)}
            opacity={0.42}
          />
        )}
        {rrMotor && (
          <circle
            cx={rearDriveX + 7}
            cy={rearDriveY}
            r="5"
            fill={c(rrMotor, MOTOR_C)}
            opacity={0.42}
          />
        )}
      </g>
      {rlMotor && !rrMotor && (
        <text
          x={rearDriveX}
          y="117"
          textAnchor="middle"
          fill={MOTOR_C}
          fontSize="6"
        >
          REAR MOTOR
        </text>
      )}
      {rrMotor && !rlMotor && (
        <text
          x={rearDriveX}
          y="117"
          textAnchor="middle"
          fill={MOTOR_C}
          fontSize="6"
        >
          REAR MOTOR
        </text>
      )}
      {rlMotor && rrMotor && (
        <text
          x={rearDriveX}
          y="117"
          textAnchor="middle"
          fill={MOTOR_C}
          fontSize="6"
          fontWeight="bold"
        >
          REAR DRIVE
        </text>
      )}

      {/* INVERTER */}
      <g opacity={o(inverter)}>
        <rect
          x="312"
          y="131"
          width="18"
          height="10"
          rx="2"
          fill={c(inverter, INVERTER_C)}
          opacity={0.28}
          stroke={c(inverter, INVERTER_C)}
          strokeWidth="0.7"
        />
        <path
          d="M316 134 L321 139 L326 134"
          fill="none"
          stroke={c(inverter, INVERTER_C)}
          strokeWidth="1"
          opacity={0.8}
        />
      </g>
      {inverter && (
        <text
          x="321"
          y="127"
          textAnchor="middle"
          fill={INVERTER_C}
          fontSize="6"
        >
          INVERTER
        </text>
      )}

      {/* CHASSIS — structural subframe below body */}
      <g opacity={o(chassis)}>
        {/* Main rail — runs full length between wheels */}
        <rect x={fX - 8} y={wY - 2} width={rX - fX + 16} height="4" rx="1.5"
          fill={c(chassis, CHASSIS_C)} opacity={0.25} stroke={c(chassis, CHASSIS_C)} strokeWidth="0.6" />
        {/* Front subframe */}
        <rect x={fX - 20} y={wY - 3} width="40" height="6" rx="2"
          fill={c(chassis, CHASSIS_C)} opacity={0.2} stroke={c(chassis, CHASSIS_C)} strokeWidth="0.5" />
        {/* Rear subframe */}
        <rect x={rX - 20} y={wY - 3} width="40" height="6" rx="2"
          fill={c(chassis, CHASSIS_C)} opacity={0.2} stroke={c(chassis, CHASSIS_C)} strokeWidth="0.5" />
        {/* Cross members */}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={fX + 30 + i * ((rX - fX - 60) / 4)} y={wY - 3} width="3" height="6" rx="0.5"
            fill={c(chassis, CHASSIS_C)} opacity={0.18} />
        ))}
      </g>
      {chassis && <text x="250" y={wY - wR - 6} textAnchor="middle" fill={CHASSIS_C} fontSize="7" fontWeight="bold">CHASSIS</text>}

      {/* FRONT WHEEL */}
      <g opacity={o(frontTire || brakes)}>
        <circle
          cx={fX}
          cy={wY}
          r={wR}
          fill="none"
          stroke={c(frontTire, TIRE_C)}
          strokeWidth="3.8"
          opacity={0.24}
        />
        <circle
          cx={fX}
          cy={wY}
          r={wR - 4}
          fill={c(frontTire, TIRE_C)}
          opacity={0.05}
        />
        <circle
          cx={fX}
          cy={wY}
          r={wR - 8}
          fill={c(frontTire, TIRE_C)}
          opacity={0.12}
        />
        <circle
          cx={fX}
          cy={wY}
          r="2.5"
          fill={c(frontTire, TIRE_C)}
          opacity={0.35}
        />

        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
          <line
            key={a}
            x1={fX + 4 * Math.cos((a * Math.PI) / 180)}
            y1={wY + 4 * Math.sin((a * Math.PI) / 180)}
            x2={fX + (wR - 5) * Math.cos((a * Math.PI) / 180)}
            y2={wY + (wR - 5) * Math.sin((a * Math.PI) / 180)}
            stroke={c(frontTire, TIRE_C)}
            strokeWidth="1"
            opacity={0.11}
          />
        ))}

        {brakes && (
          <rect
            x={fX - 9}
            y={wY - 8}
            width="9"
            height="16"
            rx="2"
            fill={BRAKE_C}
            opacity={0.6}
          />
        )}
      </g>

      {/* REAR WHEEL */}
      <g opacity={o(rearTire || brakes)}>
        <circle
          cx={rX}
          cy={wY}
          r={wR}
          fill="none"
          stroke={c(rearTire, TIRE_C)}
          strokeWidth="3.8"
          opacity={0.24}
        />
        <circle
          cx={rX}
          cy={wY}
          r={wR - 4}
          fill={c(rearTire, TIRE_C)}
          opacity={0.05}
        />
        <circle
          cx={rX}
          cy={wY}
          r={wR - 8}
          fill={c(rearTire, TIRE_C)}
          opacity={0.12}
        />
        <circle
          cx={rX}
          cy={wY}
          r="2.5"
          fill={c(rearTire, TIRE_C)}
          opacity={0.35}
        />

        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
          <line
            key={a}
            x1={rX + 4 * Math.cos((a * Math.PI) / 180)}
            y1={wY + 4 * Math.sin((a * Math.PI) / 180)}
            x2={rX + (wR - 5) * Math.cos((a * Math.PI) / 180)}
            y2={wY + (wR - 5) * Math.sin((a * Math.PI) / 180)}
            stroke={c(rearTire, TIRE_C)}
            strokeWidth="1"
            opacity={0.11}
          />
        ))}

        {brakes && (
          <rect
            x={rX - 9}
            y={wY - 8}
            width="9"
            height="16"
            rx="2"
            fill={BRAKE_C}
            opacity={0.6}
          />
        )}
      </g>

      {frontTire && (
        <text
          x={fX}
          y={wY + wR + 14}
          textAnchor="middle"
          fill={TIRE_C}
          fontSize="7"
        >
          FRONT
        </text>
      )}
      {brakes && (
        <>
          <text x={fX + wR} y={wY + 24} textAnchor="start" fill={BRAKE_C} fontSize="7" fontWeight="bold">BRAKES</text>
          <text x={rX + wR} y={wY + 24} textAnchor="start" fill={BRAKE_C} fontSize="7" fontWeight="bold">BRAKES</text>
        </>
      )}

      {rearTire && (
        <text
          x={rX}
          y={wY + wR + 14}
          textAnchor="middle"
          fill={TIRE_C}
          fontSize="7"
        >
          REAR
        </text>
      )}

      {/* EMPTY STATE */}
      {none && (
        <text
          x="250"
          y="112"
          textAnchor="middle"
          fill={N}
          opacity={0.6}
          fontSize="12"
        >
          Select sensors to preview
        </text>
      )}
    </svg>
  );
}