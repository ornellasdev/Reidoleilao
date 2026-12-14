export function RoyalBanknoteArt({ className = 'w-full max-w-[390px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 220"
      className={`${className} drop-shadow-[0_18px_28px_rgba(11,59,46,0.28)]`}
      fill="none"
      aria-label="Nota de R$ 100 do Rei do Leilão"
    >
      <g transform="rotate(-3 210 110)">
        <rect x="12" y="16" width="396" height="188" rx="18" fill="#0B3B2E" stroke="#FFF6D6" strokeWidth="3" />
        <rect x="22" y="26" width="376" height="168" rx="12" fill="url(#royalBillGrad)" stroke="#D4A017" strokeWidth="1.5" strokeDasharray="6 4" />
        <defs>
          <linearGradient id="royalBillGrad" x1="22" y1="26" x2="398" y2="194" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDF4C8" />
            <stop offset="50%" stopColor="#F4D35E" />
            <stop offset="100%" stopColor="#E6B325" />
          </linearGradient>
        </defs>
        {/* Hologram strip */}
        <rect x="36" y="28" width="18" height="164" fill="rgba(11,59,46,0.12)" />
        <path d="M36 55L54 70M36 95L54 110M36 135L54 150" stroke="#0B3B2E" strokeOpacity="0.25" strokeWidth="2" />

        {/* Corner 100s */}
        <text x="64" y="64" fill="#0B3B2E" fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="34">100</text>
        <text x="66" y="82" fill="#0B3B2E" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700" fontSize="11" letterSpacing="2">MOEDA REAL</text>
        <text x="318" y="176" fill="#0B3B2E" fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="30">100</text>

        {/* Bottom label */}
        <text x="64" y="174" fill="#0B3B2E" fontFamily="Archivo, sans-serif" fontWeight="800" fontSize="14" letterSpacing="1.5">
          REI DO LEILÃO · R$ 100
        </text>

        {/* Center medallion with Crown + Gavel + Pitch lines */}
        <circle cx="242" cy="108" r="64" fill="#0B3B2E" stroke="#FFF6D6" strokeWidth="3" />
        <circle cx="242" cy="108" r="54" fill="none" stroke="#F2C94C" strokeWidth="1.5" strokeDasharray="4 4" />
        {/* Crown */}
        <path
          d="M214 96L224 72L242 86L260 72L270 96H214Z"
          fill="#F2C94C"
          stroke="#FFF8DC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="224" cy="69" r="3.5" fill="#FFF8DC" />
        <circle cx="242" cy="83" r="3.5" fill="#FFF8DC" />
        <circle cx="260" cy="69" r="3.5" fill="#FFF8DC" />
        {/* Gavel */}
        <g transform="rotate(-24 242 124)">
          <rect x="224" y="110" width="34" height="14" rx="4" fill="#FFF8DC" stroke="#D4A017" strokeWidth="2" />
          <rect x="238" y="124" width="6" height="26" rx="3" fill="#D4A017" />
        </g>
        <rect x="218" y="146" width="48" height="6" rx="3" fill="#F2C94C" />

        {/* Top right crown watermark */}
        <text x="384" y="54" textAnchor="end" fill="#0B3B2E" fontFamily="Archivo, sans-serif" fontWeight="800" fontSize="11.5" opacity="0.8">
          BANCO DA COROA
        </text>
      </g>
    </svg>
  );
}
