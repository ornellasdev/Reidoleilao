import { useEffect, useState } from 'react';
import type { MatchState, PenaltyZone } from '@rei-do-leilao/shared';

const ZONES: Array<{ id: PenaltyZone; label: string }> = [
  { id: 'top_left', label: 'Sup. Esq' },
  { id: 'top_center', label: 'Sup. Meio' },
  { id: 'top_right', label: 'Sup. Dir' },
  { id: 'bot_left', label: 'Inf. Esq' },
  { id: 'bot_center', label: 'Inf. Meio' },
  { id: 'bot_right', label: 'Inf. Dir' },
];

export function PenaltyShootoutModal({
  match,
  myManagerId,
  onSubmitAction,
}: {
  match: MatchState;
  myManagerId: string;
  onSubmitAction: (role: 'shooter' | 'keeper', zone: PenaltyZone, timingScore?: number) => void;
}) {
  const pen = match.penalty;
  const [barPos, setBarPos] = useState(50);

  useEffect(() => {
    if (!pen?.active) return;
    let dir = 1;
    let pos = 10;
    const id = setInterval(() => {
      pos += dir * 6;
      if (pos >= 98) {
        pos = 98;
        dir = -1;
      } else if (pos <= 2) {
        pos = 2;
        dir = 1;
      }
      setBarPos(pos);
    }, 35);
    return () => clearInterval(id);
  }, [pen?.active, pen?.round, pen?.currentTurn]);

  if (!pen || !pen.active) return null;

  const shooterMgrId = pen.currentTurn === 'home' ? match.homeManagerId : match.awayManagerId;
  const keeperMgrId = pen.currentTurn === 'home' ? match.awayManagerId : match.homeManagerId;
  const isMyShot = myManagerId === shooterMgrId && !pen.shooterChoice;
  const isMySave = myManagerId === keeperMgrId && !pen.keeperChoice;

  // Timing score peaks at center (50)
  const computeTimingScore = () => Math.max(10, Math.round(100 - Math.abs(barPos - 50) * 1.9));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-[#0D1E19] text-[#F5F2EA] border-2 border-[#F2C94C] rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#F2C94C]">
              {pen.isKingsLeagueShootout ? 'Shootout Kings League' : 'Disputa de Pênaltis'}
            </span>
            <h2 className="font-display text-2xl font-black">
              {match.homeName} {pen.homeScore} x {pen.awayScore} {match.awayName}
            </h2>
          </div>
          <div className="w-12 h-12 rounded-full border-2 border-[#F2C94C] flex items-center justify-center font-mono-num font-black text-lg">
            {pen.secondsLeft}s
          </div>
        </div>

        {pen.lastOutcomeText && (
          <div className="p-2.5 rounded-xl bg-white/10 text-center font-bold text-sm text-[#F2C94C]">
            {pen.lastOutcomeText}
          </div>
        )}

        {/* Interactive Goal Frame */}
        <div className="relative p-4 rounded-2xl bg-gradient-to-b from-sky-950/60 to-emerald-950/80 border border-white/15">
          <div className="border-t-4 border-x-4 border-white rounded-t-xl p-3 grid grid-cols-3 gap-2.5 bg-black/25">
            {ZONES.map((z) => {
              const disabled = !isMyShot && !isMySave;
              return (
                <button
                  key={z.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (isMyShot) onSubmitAction('shooter', z.id, computeTimingScore());
                    else if (isMySave) onSubmitAction('keeper', z.id);
                  }}
                  className={`py-5 rounded-xl border text-xs font-bold transition ${
                    disabled
                      ? 'border-white/10 opacity-40 cursor-default'
                      : isMyShot
                      ? 'border-[#F2C94C]/60 bg-[#F2C94C]/15 hover:bg-[#F2C94C] hover:text-[#0B3B2E] cursor-pointer'
                      : 'border-emerald-400/60 bg-emerald-500/15 hover:bg-emerald-400 hover:text-black cursor-pointer'
                  }`}
                >
                  {z.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Precision Timing Bar for Shooter */}
        {isMyShot && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-[#F2C94C]">SUA COBRANÇA: Clique num canto quando a barra estiver no centro!</span>
              <span className="font-mono-num">{computeTimingScore()}%</span>
            </div>
            <div className="relative h-4 rounded-full bg-rose-900/70 overflow-hidden border border-white/20">
              <div className="absolute inset-y-0 left-[35%] right-[35%] bg-emerald-500/70" />
              <div className="absolute inset-y-0 left-[46%] right-[46%] bg-[#F2C94C]" />
              <div
                style={{ left: `${barPos}%` }}
                className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-white shadow"
              />
            </div>
          </div>
        )}

        {isMySave && (
          <p className="text-center text-sm font-extrabold text-emerald-400">
            SUA DEFESA: Escolha em qual canto seu goleiro vai pular!
          </p>
        )}

        {!isMyShot && !isMySave && (
          <p className="text-center text-xs opacity-75">Aguardando decisão do adversário...</p>
        )}

        {/* Kick history dots */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          {(['home', 'away'] as const).map((side) => {
            const sideKicks = pen.kicks.filter((k) => k.side === side);
            return (
              <div key={side} className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                <span className="font-bold truncate">{side === 'home' ? match.homeName : match.awayName}</span>
                <div className="flex gap-1">
                  {sideKicks.map((k, idx) => (
                    <span
                      key={idx}
                      className={`w-3 h-3 rounded-full ${k.scored ? 'bg-emerald-400' : 'bg-rose-500'}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
