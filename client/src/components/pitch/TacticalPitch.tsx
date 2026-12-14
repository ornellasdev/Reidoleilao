import {
  calculateChemistry,
  getFormationById,
  getPositionFitFactor,
  type ManagerState,
  type Player,
  type TeamSize,
} from '@rei-do-leilao/shared';
import { PlayerAvatar } from '../brand/PlayerAvatar';

export function TacticalPitch({
  manager,
  teamSize,
  benchSize,
  selectedPlayerId,
  onSelectPlayer,
  onClickSlot,
  placingPlayer,
  hideOvr = false,
  compact = false,
}: {
  manager: ManagerState;
  teamSize: TeamSize;
  benchSize: number;
  selectedPlayerId?: string | null;
  onSelectPlayer?: (playerId: string) => void;
  onClickSlot?: (slotIndex: number) => void;
  placingPlayer?: Player | null;
  hideOvr?: boolean;
  compact?: boolean;
}) {
  const formation = getFormationById(manager.tactics.formationId, teamSize);
  const chem = calculateChemistry(manager.squad, manager.tactics, teamSize, manager.moralBoost);

  const slotMap = new Map(formation.slots.map((s) => [s.index, s]));

  return (
    <div className="space-y-3">
      <div
        className={`relative w-full ${
          compact ? 'aspect-[16/10]' : 'aspect-[16/10] sm:aspect-[16/9]'
        } rounded-2xl pitch-grass border-2 border-white/30 shadow-inner overflow-hidden select-none`}
      >
        {/* Pitch markings */}
        <svg viewBox="0 0 100 62" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          <rect x="2" y="2" width="96" height="58" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" />
          <line x1="50" y1="2" x2="50" y2="60" stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" />
          <circle cx="50" cy="31" r="8" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" />
          <rect x="2" y="16" width="12" height="30" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" />
          <rect x="86" y="16" width="12" height="30" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" />
        </svg>

        {/* Chemistry Link Lines */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          {chem.links.map((link, i) => {
            const a = slotMap.get(link.slotA);
            const b = slotMap.get(link.slotB);
            if (!a || !b) return null;
            const stroke =
              link.type === 'strong'
                ? '#FDE047'
                : link.type === 'club'
                ? '#4ADE80'
                : '#38BDF8';
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={stroke}
                strokeWidth="1.2"
                strokeOpacity="0.85"
                strokeDasharray={link.type === 'nation' ? '2 1.5' : undefined}
              />
            );
          })}
        </svg>

        {/* Formation Slots */}
        {formation.slots.map((slot) => {
          const sp = manager.squad.find((s) => s.slotIndex === slot.index);
          const isSelected = sp && selectedPlayerId === sp.player.id;
          const isCompatiblePlacement =
            placingPlayer && !sp && getPositionFitFactor(placingPlayer, slot.role, slot.sector, teamSize) >= 0.9;
          const fitFactor = sp ? getPositionFitFactor(sp.player, slot.role, slot.sector, teamSize) : 1;

          return (
            <button
              key={slot.index}
              type="button"
              onClick={() => {
                if (onClickSlot && (placingPlayer || selectedPlayerId)) {
                  onClickSlot(slot.index);
                } else if (sp && onSelectPlayer) {
                  onSelectPlayer(sp.player.id);
                }
              }}
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer transition-transform ${
                isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
              }`}
            >
              {sp ? (
                <>
                  <div
                    className={`rounded-full p-0.5 ${
                      isSelected
                        ? 'ring-3 ring-[#F2C94C]'
                        : fitFactor < 1
                        ? 'ring-2 ring-amber-400'
                        : ''
                    }`}
                  >
                    <PlayerAvatar
                      player={sp.player}
                      size={compact ? 'xs' : teamSize === 11 ? 'xs' : 'sm'}
                      hideOvr={hideOvr}
                      ovrBonus={sp.ovrBonus}
                    />
                  </div>
                  <span className="mt-0.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold max-w-[76px] truncate shadow">
                    {sp.player.name}
                  </span>
                  {fitFactor < 1 && (
                    <span className="text-[9px] px-1 rounded bg-amber-500 text-black font-extrabold">
                      {Math.round(fitFactor * 100)}%
                    </span>
                  )}
                </>
              ) : (
                <div
                  className={`w-10 h-10 rounded-full border-2 border-dashed flex items-center justify-center text-[10px] font-extrabold transition ${
                    isCompatiblePlacement
                      ? 'border-[#F2C94C] bg-[#F2C94C]/35 text-white animate-pulse'
                      : 'border-white/50 bg-black/25 text-white/80'
                  }`}
                >
                  +{slot.label}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Bench Row */}
      {benchSize > 0 && (
        <div className="p-2.5 rounded-xl bg-black/4 dark:bg-white/5 border border-black/10 dark:border-white/10">
          <div className="text-[11px] font-extrabold uppercase tracking-wider opacity-65 mb-2">
            Banco de Reservas ({benchSize} vagas)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Array.from({ length: benchSize }).map((_, idx) => {
              const slotIdx = teamSize + idx;
              const sp = manager.squad.find((s) => s.slotIndex === slotIdx);
              const isSelected = sp && selectedPlayerId === sp.player.id;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  onClick={() => {
                    if (onClickSlot && (placingPlayer || selectedPlayerId)) {
                      onClickSlot(slotIdx);
                    } else if (sp && onSelectPlayer) {
                      onSelectPlayer(sp.player.id);
                    }
                  }}
                  className={`flex items-center gap-2 p-2 rounded-xl border text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-[#D4A017] bg-[#F2C94C]/20'
                      : 'border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10'
                  }`}
                >
                  {sp ? (
                    <>
                      <PlayerAvatar player={sp.player} size="xs" hideOvr={hideOvr} ovrBonus={sp.ovrBonus} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{sp.player.name}</div>
                        <div className="text-[10px] opacity-65">
                          {sp.player.primaryPos} · {hideOvr ? '?' : sp.player.ovr + sp.ovrBonus}
                        </div>
                      </div>
                    </>
                  ) : (
                    <span className="text-xs opacity-50 mx-auto py-1">Reserva {idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
