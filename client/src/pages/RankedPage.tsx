import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, History, Swords, Trophy } from 'lucide-react';
import {
  getTierForMmr,
  RANKED_TIERS,
  type MatchHistoryRecord,
  type RankedProfile,
} from '@rei-do-leilao/shared';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { getStoredToken } from '../services/api';
import { Header } from '../components/layout/Header';
import { RankBadge } from '../components/brand/RankBadge';
import { ClubCrest } from '../components/brand/ClubCrest';

export function RankedPage() {
  const { user, socket, setShowAuthModal, setActiveSession } = useApp();
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState<RankedProfile[]>([]);
  const [history, setHistory] = useState<MatchHistoryRecord[]>([]);
  const [queueType, setQueueType] = useState<'md1_1v1' | 'copa_4'>('md1_1v1');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    api.leaderboard().then((res) => setLeaderboard(res.leaderboard)).catch(() => {});
    if (user) {
      api.history().then((res) => setHistory(res.history)).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    const onMatched = (payload: { code: string; managerId: string }) => {
      setSearching(false);
      setActiveSession({ code: payload.code, managerId: payload.managerId });
      navigate(`/sala/${payload.code}`);
    };
    socket.on('ranked:matched', onMatched);
    return () => {
      socket.off('ranked:matched', onMatched);
    };
  }, [socket]);

  const startQueue = (instantBotFallback: boolean) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!socket) return;
    setSearching(true);
    socket.emit(
      'ranked:queue',
      {
        token: getStoredToken(),
        name: user.username,
        type: queueType,
        instantBotFallback,
      },
      (res: { matchedRoomCode?: string; managerId?: string; queued?: boolean }) => {
        if (res?.matchedRoomCode && res.managerId) {
          setSearching(false);
          setActiveSession({ code: res.matchedRoomCode, managerId: res.managerId });
          navigate(`/sala/${res.matchedRoomCode}`);
        }
      }
    );
  };

  const cancelQueue = () => {
    setSearching(false);
    socket?.emit('ranked:leave');
  };

  const userTier = user ? getTierForMmr(user.ranked.mmr) : RANKED_TIERS[0];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8">
        {/* Top Profile & Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl font-black">Liga Ranqueada</h1>
              {user && <RankBadge tierId={user.ranked.tier} size="lg" />}
            </div>

            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <ClubCrest clubId={user.clubId} size={40} />
                  <div>
                    <div className="font-display font-black text-lg">{user.username}</div>
                    <div className="text-xs font-bold" style={{ color: userTier.color }}>
                      {userTier.name} · {user.ranked.mmr} MMR
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-black/4 dark:bg-white/5">
                    <div className="font-mono-num font-black text-base">{user.ranked.titles}</div>
                    <div className="opacity-65">Títulos</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/4 dark:bg-white/5">
                    <div className="font-mono-num font-black text-base">{user.ranked.wins}</div>
                    <div className="opacity-65">Vitórias</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/4 dark:bg-white/5">
                    <div className="font-mono-num font-black text-base">{user.ranked.matchesPlayed}</div>
                    <div className="opacity-65">Torneios</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#F2C94C]/18 border border-[#D4A017]/30 space-y-2">
                <p className="text-xs font-bold">
                  Entre ou crie uma conta grátis para acumular MMR, títulos e aparecer no ranking global.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#0B3B2E] text-[#F2C94C] text-xs font-extrabold cursor-pointer"
                >
                  Entrar / Criar Conta
                </button>
              </div>
            )}

            <div className="pt-2 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQueueType('md1_1v1')}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    queueType === 'md1_1v1'
                      ? 'border-[#D4A017] bg-[#F2C94C]/20'
                      : 'border-black/10 dark:border-white/10'
                  }`}
                >
                  <div className="font-bold text-xs">Duelo 1x1</div>
                  <div className="text-[10px] opacity-65">Leilão rápido e final direta</div>
                </button>
                <button
                  type="button"
                  onClick={() => setQueueType('copa_4')}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    queueType === 'copa_4'
                      ? 'border-[#D4A017] bg-[#F2C94C]/20'
                      : 'border-black/10 dark:border-white/10'
                  }`}
                >
                  <div className="font-bold text-xs">Copa 4 Técnicos</div>
                  <div className="text-[10px] opacity-65">Semifinais + Grande Final</div>
                </button>
              </div>

              {!searching ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startQueue(false)}
                    className="py-3 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Swords className="w-4 h-4" /> Buscar adversário online
                  </button>
                  <button
                    type="button"
                    onClick={() => startQueue(true)}
                    className="py-3 rounded-xl border border-[#0B3B2E]/25 dark:border-white/25 font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-black/5 cursor-pointer"
                  >
                    <Bot className="w-4 h-4" /> Jogar vs Bot Ranqueado
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={cancelQueue}
                  className="w-full py-3 rounded-xl bg-rose-600 text-white font-extrabold text-xs cursor-pointer"
                >
                  Procurando adversário... (Clique para cancelar)
                </button>
              )}
            </div>
          </div>

          {/* 7 Patentes */}
          <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-black">As 7 Patentes da Coroa</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {RANKED_TIERS.map((tier) => (
                <div
                  key={tier.id}
                  className={`p-3 rounded-2xl border text-center space-y-1.5 ${
                    user?.ranked.tier === tier.id
                      ? 'border-[#D4A017] bg-[#F2C94C]/18'
                      : 'border-black/10 dark:border-white/10'
                  }`}
                >
                  <div className="flex justify-center">
                    <RankBadge tierId={tier.id} size="md" />
                  </div>
                  <div className="font-display font-black text-xs" style={{ color: tier.color }}>
                    {tier.name}
                  </div>
                  <div className="font-mono-num text-[10px] opacity-65">{tier.minMmr}+ MMR</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Leaderboard + Personal Match History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-3">
            <h2 className="font-display text-xl font-black flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#D4A017]" />
              Ranking Global
            </h2>
            {leaderboard.length === 0 ? (
              <p className="text-xs opacity-65 py-6 text-center">
                Nenhum técnico ranqueado ainda. Seja o primeiro a entrar na tabela!
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {leaderboard.map((row, idx) => (
                  <div
                    key={row.userId}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-black/4 dark:bg-white/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num font-black w-5 opacity-60">#{idx + 1}</span>
                      <RankBadge tierId={row.tier} size="sm" />
                      <ClubCrest clubId={row.clubId} size={22} />
                      <span className="font-bold">{row.username}</span>
                    </div>
                    <div className="flex items-center gap-4 font-mono-num">
                      <span className="opacity-70">{row.titles} taças</span>
                      <span className="font-black text-[#0B3B2E] dark:text-[#F2C94C]">{row.mmr} MMR</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-3">
            <h2 className="font-display text-xl font-black flex items-center gap-2">
              <History className="w-5 h-5 text-[#D4A017]" />
              Seu Histórico Recente
            </h2>
            {history.length === 0 ? (
              <p className="text-xs opacity-65 py-6 text-center">
                Complete um torneio logado para registrar suas campanhas aqui.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-black/4 dark:bg-white/5"
                  >
                    <div>
                      <div className="font-bold">
                        {h.placement}º lugar · {h.mode.toUpperCase()}
                      </div>
                      <div className="opacity-65">
                        Campeão: {h.championName} · OVR {h.teamOvr}
                      </div>
                    </div>
                    {h.isRanked && (
                      <span
                        className={`font-mono-num font-black ${
                          h.mmrDelta >= 0 ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {h.mmrDelta >= 0 ? `+${h.mmrDelta}` : h.mmrDelta} MMR
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
