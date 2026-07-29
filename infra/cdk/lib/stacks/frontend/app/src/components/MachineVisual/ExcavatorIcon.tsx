export default function ExcavatorIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "inline-block", verticalAlign: "middle" }}>
      {/* Tracks */}
      <rect x="4" y="17" width="17" height="5" rx="2.5" fill="currentColor" opacity={0.3} />
      <circle cx="7" cy="19.5" r="1.5" fill="currentColor" opacity={0.5} />
      <circle cx="12.5" cy="19.5" r="1.5" fill="currentColor" opacity={0.5} />
      <circle cx="18" cy="19.5" r="1.5" fill="currentColor" opacity={0.5} />
      {/* Body + cab */}
      <rect x="10" y="10" width="11" height="7" rx="1.5" fill="currentColor" opacity={0.25} />
      <rect x="14" y="11" width="5" height="4" rx="1" fill="currentColor" opacity={0.15} />
      {/* Boom */}
      <line x1="12" y1="12" x2="5" y2="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity={0.5} />
      {/* Dipper */}
      <line x1="5" y1="5" x2="2" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity={0.4} />
      {/* Bucket */}
      <path d="M2 12 L1 14.5 L4.5 15 L5 13 Z" fill="currentColor" opacity={0.45} />
      {/* Cylinder */}
      <line x1="13" y1="14" x2="8" y2="7" stroke="currentColor" strokeWidth="1" opacity={0.35} />
    </svg>
  );
}
