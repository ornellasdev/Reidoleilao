export function CrownGavelLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#0B3B2E" stroke="#F2C94C" strokeWidth="2.5" />
      {/* Crown */}
      <path
        d="M16 26L21 15L32 22L43 15L48 26H16Z"
        fill="#F2C94C"
        stroke="#FFF8DC"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="21" cy="14" r="2" fill="#FDE047" />
      <circle cx="32" cy="19" r="2.2" fill="#FDE047" />
      <circle cx="43" cy="14" r="2" fill="#FDE047" />
      {/* Gavel */}
      <g transform="rotate(-28 34 40)">
        <rect x="22" y="31" width="20" height="9" rx="3" fill="#FFF8DC" stroke="#D4A017" strokeWidth="1.8" />
        <rect x="30" y="40" width="4" height="16" rx="2" fill="#D4A017" />
      </g>
      {/* Sound block */}
      <rect x="20" y="49" width="24" height="4.5" rx="2.25" fill="#F2C94C" />
    </svg>
  );
}
