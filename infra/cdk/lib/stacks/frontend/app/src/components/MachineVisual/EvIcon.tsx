interface EvIconProps {
  size?: number;
}

export default function EvIcon({ size = 24 }: EvIconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "inline-block", verticalAlign: "middle" }}>
      {/* Body */}
      <path d="M2 15 Q2 13 4 12.5 L7 11 Q9 8 12 7 Q15 8 17 11 L20 12.5 Q22 13 22 15 L22 16 Q22 17 21 17 L3 17 Q2 17 2 16 Z"
        fill="currentColor" opacity={0.35} />
      {/* Roof */}
      <path d="M8.5 10 Q10 6.5 12 6 Q14 6.5 15.5 10 Z"
        fill="currentColor" opacity={0.2} />
      {/* Wheels */}
      <circle cx="7" cy="17" r="2.2" fill="currentColor" opacity={0.5} />
      <circle cx="17" cy="17" r="2.2" fill="currentColor" opacity={0.5} />
      <circle cx="7" cy="17" r="0.8" fill="currentColor" opacity={0.8} />
      <circle cx="17" cy="17" r="0.8" fill="currentColor" opacity={0.8} />
      {/* Lightning bolt */}
      <path d="M12.5 3 L11 5.5 L12.5 5.5 L10.5 8 L13.5 5 L12 5 L13.5 3 Z" fill="#2ea043" opacity={0.9} />
    </svg>
  );
}
