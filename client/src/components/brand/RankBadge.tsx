import { RANKED_TIERS, type RankedTierId } from '@rei-do-leilao/shared';

export function RankBadge({
  tierId,
  size = 'md',
  showLabel = false,
}: {
  tierId: RankedTierId;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}) {
  const tier = RANKED_TIERS.find((t) => t.id === tierId) || RANKED_TIERS[0];
  const dims = size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';

  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 40 44" className={dims} fill="none" aria-label={tier.name}>
        <path
          d="M20 2L36 8V21C36 31 28.5 38.5 20 42C11.5 38.5 4 31 4 21V8L20 2Z"
          fill={tier.bgColor}
          stroke={tier.color}
          strokeWidth="2.8"
        />
        <path
          d="M12 24L15 15L20 19L25 15L28 24H12Z"
          fill={tier.color}
        />
        <circle cx="20" cy="29" r="3" fill={tier.color} />
      </svg>
      {showLabel && (
        <span className="font-bold text-sm" style={{ color: tier.color }}>
          {tier.name}
        </span>
      )}
    </span>
  );
}
