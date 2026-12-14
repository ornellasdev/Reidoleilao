import { getClubById } from '@rei-do-leilao/shared';

export function ClubCrest({
  clubId,
  size = 32,
  className = '',
}: {
  clubId: string;
  size?: number;
  className?: string;
}) {
  const club = getClubById(clubId);
  const clipId = `crest-${club.id}-${size}-${Math.random().toString(36).slice(2, 6)}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label={club.name}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M20 2L36 7.5V20.5C36 30.8 28.5 38.5 20 42C11.5 38.5 4 30.8 4 20.5V7.5L20 2Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="40" height="44" fill={club.primaryColor} />
        {club.pattern === 'stripes' && (
          <>
            <rect x="8" y="0" width="6" height="44" fill={club.secondaryColor} />
            <rect x="20" y="0" width="6" height="44" fill={club.secondaryColor} />
            <rect x="32" y="0" width="6" height="44" fill={club.secondaryColor} />
          </>
        )}
        {club.pattern === 'hoops' && (
          <>
            <rect x="0" y="10" width="40" height="7" fill={club.secondaryColor} />
            <rect x="0" y="24" width="40" height="7" fill={club.secondaryColor} />
          </>
        )}
        {club.pattern === 'halves' && (
          <rect x="20" y="0" width="20" height="44" fill={club.secondaryColor} />
        )}
        {club.pattern === 'diagonal' && (
          <polygon points="-4,34 34,-4 44,6 6,44" fill={club.secondaryColor} />
        )}
        {club.pattern === 'flag' && (
          <>
            <rect x="0" y="14" width="40" height="14" fill={club.secondaryColor} />
            <rect x="0" y="28" width="40" height="16" fill={club.accentColor || club.primaryColor} />
          </>
        )}
        <rect x="4" y="14" width="32" height="14" rx="3" fill="rgba(11,59,46,0.78)" />
        <text
          x="20"
          y="24"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Archivo, sans-serif"
          fontWeight="800"
          fontSize="10.5"
        >
          {club.shortCode}
        </text>
      </g>
      <path
        d="M20 2L36 7.5V20.5C36 30.8 28.5 38.5 20 42C11.5 38.5 4 30.8 4 20.5V7.5L20 2Z"
        fill="none"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="2"
      />
    </svg>
  );
}
