import { getClubById, type MatchPlayerState, type MatchState } from '@rei-do-leilao/shared';

function PlayerToken({
  player,
  primaryColor,
  ringColor,
}: {
  player: MatchPlayerState;
  primaryColor: string;
  ringColor: string;
}) {
  if (player.redCard) return null;
  const staminaColor =
    player.stamina > 65 ? '#22C55E' : player.stamina > 40 ? '#EAB308' : '#EF4444';

  return (
    <div
      style={{
        left: `${player.x}%`,
        top: `${player.y}%`,
        transition: 'left 420ms ease-out, top 420ms ease-out',
      }}
      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
    >
      <div className="relative">
        <div
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[10px] font-display font-black text-white shadow-md"
          style={{
            backgroundColor: primaryColor,
            border: `2.5px solid ${ringColor}`,
            textShadow: '0 1px 2px rgba(0,0,0,0.85)',
          }}
        >
          {player.player.shirtNumber}
        </div>
        {player.yellowCards > 0 && (
          <span className="absolute -top-1 -right-1 w-2.5 h-3.5 rounded-[2px] bg-yellow-400 border border-black/40" />
        )}
      </div>
      <div className="w-7 h-1 rounded-full bg-black/50 mt-0.5 overflow-hidden">
        <div style={{ width: `${player.stamina}%`, backgroundColor: staminaColor }} className="h-full" />
      </div>
      <span className="text-[9px] font-bold text-white bg-black/65 px-1 rounded max-w-[64px] truncate">
        {player.player.name.split(' ')[0]}
      </span>
    </div>
  );
}

export function LiveMatchPitch2D({ match }: { match: MatchState }) {
  const homeClub = getClubById(match.homeClubId);
  const awayClub = getClubById(match.awayClubId);
  const latestGoal = match.events[0]?.type === 'goal' ? match.events[0] : null;

  const homeActive = match.isKingsLeague
    ? [
        ...match.homePlayers.filter((p) => p.role === 'GOL'),
        ...match.homePlayers.filter((p) => p.role !== 'GOL').slice(0, match.activeOutfieldCount),
      ]
    : match.homePlayers;

  const awayActive = match.isKingsLeague
    ? [
        ...match.awayPlayers.filter((p) => p.role === 'GOL'),
        ...match.awayPlayers.filter((p) => p.role !== 'GOL').slice(0, match.activeOutfieldCount),
      ]
    : match.awayPlayers;

  return (
    <div className="relative w-full aspect-[16/9] rounded-2xl pitch-grass border-2 border-white/30 overflow-hidden shadow-xl">
      <svg viewBox="0 0 100 62" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
        <rect x="2" y="2" width="96" height="58" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
        <line x1="50" y1="2" x2="50" y2="60" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
        <circle cx="50" cy="31" r="9" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
        <rect x="2" y="15" width="13" height="32" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
        <rect x="85" y="15" width="13" height="32" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.55" />
      </svg>

      {/* Badges */}
      <div className="absolute top-2.5 left-2.5 flex items-center gap-2 z-20">
        {match.isKingsLeague && (
          <span className="px-2.5 py-1 rounded-full bg-black/70 text-[#F2C94C] text-[11px] font-extrabold">
            KINGS {match.activeOutfieldCount + 1}x{match.activeOutfieldCount + 1}
          </span>
        )}
        {match.doubleGoalsActive && (
          <span className="px-2.5 py-1 rounded-full bg-amber-500 text-black text-[11px] font-black animate-pulse">
            GOLS DOBRADOS 2x
          </span>
        )}
        {match.isPausedForSetPiece && (
          <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black animate-bounce">
            {match.isPausedForSetPiece}
          </span>
        )}
      </div>

      {/* Players */}
      {homeActive.map((p) => (
        <PlayerToken
          key={`h-${p.player.id}`}
          player={p}
          primaryColor={homeClub.primaryColor}
          ringColor="#EF4444"
        />
      ))}
      {awayActive.map((p) => (
        <PlayerToken
          key={`a-${p.player.id}`}
          player={p}
          primaryColor={awayClub.primaryColor}
          ringColor="#FACC15"
        />
      ))}

      {/* Soccer Ball */}
      <div
        style={{
          left: `${match.ballX}%`,
          top: `${match.ballY}%`,
          transition: 'left 350ms linear, top 350ms linear',
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-black shadow-[0_0_12px_rgba(255,255,255,0.9)] z-20"
      />

      {/* Goal Banner */}
      {latestGoal && (
        <div className="absolute inset-x-4 bottom-3 z-30 bg-[#0B3B2E]/95 border-2 border-[#F2C94C] text-white rounded-xl px-4 py-2.5 flex items-center justify-between shadow-2xl">
          <div>
            <div className="font-display font-black text-base text-[#F2C94C]">
              {latestGoal.title} · {latestGoal.minute}&apos;
            </div>
            <div className="text-xs opacity-90">{latestGoal.description}</div>
          </div>
          <span className="font-mono-num font-black text-xl text-[#F2C94C]">
            {match.homeScore} - {match.awayScore}
          </span>
        </div>
      )}
    </div>
  );
}
