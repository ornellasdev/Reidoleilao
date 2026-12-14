import { useEffect, useState } from 'react';
import { Award, Crown, RotateCcw, Share2, Sparkles, Trophy } from 'lucide-react';
import {
  calculateChemistry,
  GAME_MODES,
  getTournamentTopScorers,
  type RoomState,
} from '@rei-do-leilao/shared';
import { ClubCrest } from '../../components/brand/ClubCrest';
import { RoyalBanknoteArt } from '../../components/brand/RoyalBanknoteArt';
import { soundEngine } from '../../audio/soundEngine';

export function ResultsView({
  room,
  myManagerId,
  onPlayAgain,
}: {
  room: RoomState;
  myManagerId: string;
  onPlayAgain: () => void;
}) {
  const [showOverlay, setShowOverlay] = useState(true);
  const [scorerTab, setScorerTab] = useState<'goals' | 'assists'>('goals');
  const [copiedShare, setCopiedShare] = useState(false);

  const me = room.managers.find((m) => m.id === myManagerId);
  const tournament = room.tournament;
  const champion = room.managers.find((m) => m.id === tournament?.championManagerId) || room.managers[0];

  useEffect(() => {
    soundEngine.champion();
  }, []);

  const topScorers = tournament ? getTournamentTopScorers(tournament) : { byGoals: [], byAssists: [] };
  const modeName = GAME_MODES.find((g) => g.id === room.settings.mode)?.name || room.settings.mode;
  const activeScorerList = (
    scorerTab === 'goals'
      ? topScorers.byGoals.filter((r) => r.goals > 0)
      : topScorers.byAssists.filter((r) => r.assists > 0)
  ).slice(0, 8);

  const handleShare = () => {
    const text = `🏆 ${champion.name} foi o grande campeão no Rei do Leilão (${room.settings.mode.toUpperCase()})!`;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Fullscreen Champion Celebration Overlay */}
      {showOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061812]/95 text-[#F5F2EA] overflow-hidden p-4">
          {/* Falling Royal Banknotes */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{
                  left: `${(i * 8.5) % 95}%`,
                  animationDuration: `${4.5 + (i % 4)}s`,
                  animationDelay: `${(i % 5) * 0.4}s`,
                }}
                className="absolute -top-24 w-24 opacity-70 animate-fall-bill"
              >
                <RoyalBanknoteArt className="w-24" />
              </div>
            ))}
          </div>

          <div className="relative z-10 text-center max-w-lg w-full space-y-5 p-8 rounded-3xl bg-[#0D271F]/90 border-2 border-[#F2C94C] shadow-2xl">
            <div className="mx-auto w-24 h-24 rounded-full bg-[#F2C94C]/20 border-2 border-[#F2C94C] flex items-center justify-center relative">
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#F2C94C]/50 animate-sunburst" />
              <Trophy className="w-12 h-12 text-[#F2C94C]" />
            </div>

            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#F2C94C]">
                TEMOS UM CAMPEÃO
              </div>
              <div className="flex items-center justify-center gap-3 pt-1">
                <ClubCrest clubId={champion.clubId} size={48} />
                <h1 className="font-display text-4xl font-black">{champion.name}</h1>
              </div>
            </div>

            <p className="text-sm opacity-80">
              Levantou a taça no modo <strong>{modeName}</strong> e conquistou a coroa da mesa!
            </p>

            <button
              type="button"
              onClick={() => setShowOverlay(false)}
              className="w-full py-3.5 rounded-2xl bg-[#F2C94C] text-[#0B3B2E] font-display font-black text-base hover:brightness-105 cursor-pointer"
            >
              Ver resultados completos →
            </button>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="p-6 rounded-3xl royal-waves-bg text-[#0B3B2E] dark:text-[#F5F2EA] border border-[#D4A017]/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0B3B2E] text-[#F2C94C] flex items-center justify-center shadow-lg">
            <Crown className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest opacity-80">Campeão do Torneio</div>
            <h1 className="font-display text-3xl font-black flex items-center gap-2">
              <ClubCrest clubId={champion.clubId} size={32} />
              {champion.name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowOverlay(true)}
            className="px-4 py-2.5 rounded-xl bg-white/80 dark:bg-black/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Comemorar de novo
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="px-4 py-2.5 rounded-xl bg-white/80 dark:bg-black/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-4 h-4" /> {copiedShare ? 'Copiado!' : 'Compartilhar'}
          </button>
          {me?.isHost && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-5 py-2.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Jogar de novo
            </button>
          )}
        </div>
      </div>

      {/* Auction Awards */}
      {room.awards && room.awards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {room.awards.map((aw) => (
            <div
              key={aw.title}
              className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-[#D4A017]/30 flex items-start gap-3"
            >
              <Award className="w-6 h-6 text-[#D4A017] shrink-0" />
              <div>
                <div className="text-xs font-extrabold uppercase text-[#D4A017]">{aw.title}</div>
                <div className="font-display font-black text-base">
                  {aw.managerName} {aw.playerName ? `· ${aw.playerName}` : ''}
                </div>
                <div className="text-xs opacity-75">{aw.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Scorers / Assists */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-black text-lg">Artilharia do Campeonato</h3>
            <div className="flex gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-bold">
              <button
                type="button"
                onClick={() => setScorerTab('goals')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  scorerTab === 'goals' ? 'bg-white dark:bg-[#0B3B2E]' : 'opacity-65'
                }`}
              >
                Gols
              </button>
              <button
                type="button"
                onClick={() => setScorerTab('assists')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  scorerTab === 'assists' ? 'bg-white dark:bg-[#0B3B2E]' : 'opacity-65'
                }`}
              >
                Assistências
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {activeScorerList.length === 0 ? (
              <p className="text-xs opacity-60 py-4 text-center">Nenhum registro nesta categoria.</p>
            ) : (
              activeScorerList.map((row, idx) => (
                <div
                  key={row.playerId}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-black/4 dark:bg-white/5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num font-bold opacity-50 w-4">{idx + 1}.</span>
                    <ClubCrest clubId={row.clubId} size={22} />
                    <div>
                      <div className="font-bold">{row.playerName}</div>
                      <div className="opacity-65">{row.managerName}</div>
                    </div>
                  </div>
                  <span className="font-mono-num font-black text-sm">
                    {scorerTab === 'goals'
                      ? `${row.goals} ${row.goals === 1 ? 'gol' : 'gols'}`
                      : `${row.assists} ast`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Final Squads */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-4">
          <h3 className="font-display font-black text-lg">Elencos Finais</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {room.managers.map((m) => {
              const chem = calculateChemistry(m.squad, m.tactics, room.settings.teamSize, m.moralBoost);
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <ClubCrest clubId={m.clubId} size={24} />
                      <span>{m.name}</span>
                    </div>
                    <span className="font-mono-num text-xs font-black px-2 py-0.5 rounded bg-[#F2C94C]/30">
                      OVR {chem.effectiveTeamOvr}
                    </span>
                  </div>
                  <div className="text-[11px] opacity-70">
                    Química {chem.score}% · Caixa final R$ {m.budget}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {m.squad.map((sp) => (
                      <span
                        key={sp.player.id}
                        className="px-2 py-0.5 rounded-md bg-black/6 dark:bg-white/10 text-[10px] font-bold"
                      >
                        {sp.player.name} ({sp.player.ovr + sp.ovrBonus})
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
