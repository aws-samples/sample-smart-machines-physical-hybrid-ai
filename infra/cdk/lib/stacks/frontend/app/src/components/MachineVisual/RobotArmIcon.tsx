interface RobotArmIconProps {
  size?: number;
}

export default function RobotArmIcon({ size = 24 }: RobotArmIconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "inline-block", verticalAlign: "middle" }}>
      {/* Base */}
      <rect x="8" y="18" width="8" height="3" rx="1" fill="currentColor" opacity={0.4} />
      {/* Lower arm */}
      <rect x="11" y="10" width="2.5" height="9" rx="1" fill="currentColor" opacity={0.3} transform="rotate(-15 12 18)" />
      {/* Upper arm */}
      <rect x="10" y="4" width="2.5" height="8" rx="1" fill="currentColor" opacity={0.25} transform="rotate(20 12 10)" />
      {/* Joints */}
      <circle cx="12" cy="18" r="2" fill="currentColor" opacity={0.5} />
      <circle cx="11" cy="11" r="1.8" fill="currentColor" opacity={0.45} />
      <circle cx="13.5" cy="5" r="1.5" fill="currentColor" opacity={0.4} />
      {/* Gripper */}
      <path d="M14 3 L16 1.5 M14 3 L16 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity={0.5} />
    </svg>
  );
}
