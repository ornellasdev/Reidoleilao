import { getClubById, type Player } from '@rei-do-leilao/shared';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PlayerAvatar({
  player,
  size = 'md',
  isMystery = false,
  hideOvr = false,
  ovrBonus = 0,
}: {
  player: Player;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isMystery?: boolean;
  hideOvr?: boolean;
  ovrBonus?: number;
}) {
  const club = getClubById(player.clubId);
  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 text-[10px]'
      : size === 'sm'
      ? 'w-10 h-10 text-xs'
      : size === 'lg'
      ? 'w-20 h-20 text-xl'
      : 'w-12 h-12 text-sm';

  if (isMystery) {
    return (
      <div
        className={`${sizeClass} relative rounded-full flex items-center justify-center font-display font-black bg-gradient-to-br from-[#0B3B2E] to-[#1B6B50] text-[#F2C94C] border-2 border-[#F2C94C] shadow-md shrink-0`}
      >
        ?
      </div>
    );
  }

  const totalOvr = player.ovr + ovrBonus;
  const ringColor =
    totalOvr >= 90
      ? 'ring-[#F2C94C]'
      : totalOvr >= 85
      ? 'ring-emerald-400'
      : 'ring-white/80 dark:ring-white/30';

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeClass} rounded-full flex flex-col items-center justify-center font-display font-black ring-2 ${ringColor} shadow-md overflow-hidden`}
        style={{
          background: `linear-gradient(135deg, ${club.primaryColor} 55%, ${club.secondaryColor} 100%)`,
          color: '#FFFFFF',
          textShadow: '0 1px 3px rgba(0,0,0,0.8)',
        }}
      >
        <span>{getInitials(player.name)}</span>
      </div>
      {!hideOvr && size !== 'xs' && (
        <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-md bg-[#F2C94C] text-[#0B3B2E] font-mono-num font-extrabold text-[10px] border border-[#0B3B2E]/30 shadow">
          {totalOvr}
        </span>
      )}
    </div>
  );
}
