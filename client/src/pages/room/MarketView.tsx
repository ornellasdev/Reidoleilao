import { useEffect, useState } from 'react';
import { Clock, ShoppingBag } from 'lucide-react';
import type { RoomState } from '@rei-do-leilao/shared';
import { PlayerAvatar } from '../../components/brand/PlayerAvatar';
import { soundEngine } from '../../audio/soundEngine';

export function MarketView({
  room,
  myManagerId,
  onBidMarket,
  onPassMarket,
}: {
  room: RoomState;
  myManagerId: string;
  onBidMarket: (lotSlotIndex: number, amount: number, dropPlayerId: string) => void;
  onPassMarket: (lotSlotIndex: number) => void;
}) {
  const me = room.managers.find((m) => m.id === myManagerId);
  const market = room.market;
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [dropByLot, setDropByLot] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!me || !market) return;
    setDropByLot((prev) => {
      const next = { ...prev };
      for (const lot of market.lots) {
        if (!next[lot.slotIndex] || !me.squad.some((s) => s.player.id === next[lot.slotIndex])) {
          const sameSector = me.squad.find((s) => s.player.sector === lot.player.sector);
          next[lot.slotIndex] = sameSector?.player.id || me.squad[0]?.player.id || '';
        }
      }
      return next;
    });
  }, [market?.round, me?.squad.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!market) return;
      if (e.key === 'ArrowLeft') setFocusedIdx((i) => Math.max(0, i - 1));
      else if (e.key === 'ArrowRight') setFocusedIdx((i) => Math.min(market.lots.length - 1, i + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [market?.lots.length]);

  if (!market) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#D4A017]" />
            <h2 className="font-display text-2xl font-black">
              {market.isMidTournament ? 'Mercado de Meio de Torneio' : 'Mercado (Multileilão)'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F2C94C]/25 text-xs font-extrabold">
              Rodada {market.round} de {market.totalRounds}
            </span>
          </div>
          <p className="text-xs opacity-75 mt-1">
            3 atletas em leilão simultâneo! Escolha quem sai do seu time caso vença a disputa.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase opacity-65">Seu saldo</div>
            <div className="font-mono-num font-black text-xl text-emerald-700 dark:text-[#F2C94C]">
              R$ {me?.budget ?? 0}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-mono-num font-black text-base flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {market.secondsLeft}s
          </div>
        </div>
      </div>

      {/* 3 Simultaneous Lot Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {market.lots.map((lot, idx) => {
          const isMyLead = lot.highestBidderId === myManagerId;
          const passed = lot.passedManagerIds.includes(myManagerId);
          const minBid = lot.highestBidderId ? lot.currentBid + 1 : 1;
          const dropId = dropByLot[lot.slotIndex] || '';

          return (
            <div
              key={`${market.round}-${lot.slotIndex}`}
              onClick={() => setFocusedIdx(idx)}
              className={`relative p-5 rounded-3xl bg-white dark:bg-[#0F211C] border-2 transition space-y-4 ${
                focusedIdx === idx
                  ? 'border-dashed border-[#D4A017] shadow-lg'
                  : 'border-black/10 dark:border-white/10'
              }`}
            >
              {lot.status === 'sold' && (
                <div className="absolute top-4 right-4 px-3 py-1 rounded-lg border-2 border-emerald-600 text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 font-display font-black text-xs animate-stamp">
                  VENDIDO R$ {lot.currentBid}
                </div>
              )}
              {lot.status === 'unsold' && (
                <div className="absolute top-4 right-4 px-3 py-1 rounded-lg border-2 border-rose-600 text-rose-600 bg-rose-500/15 font-display font-black text-xs animate-stamp">
                  NINGUÉM QUIS
                </div>
              )}

              <div className="flex items-center gap-3">
                <PlayerAvatar player={lot.player} size="md" hideOvr={room.settings.hideOvr} />
                <div className="min-w-0">
                  <div className="font-display font-black text-lg truncate">{lot.player.name}</div>
                  <div className="text-xs opacity-70 truncate">
                    {lot.player.primaryPos} · {lot.player.clubName} · {lot.player.nationality}
                  </div>
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between ${
                  isMyLead
                    ? 'bg-emerald-500/15 border-emerald-500'
                    : 'bg-black/4 dark:bg-white/5 border-black/10 dark:border-white/10'
                }`}
              >
                <span className="text-xs font-bold">
                  {lot.highestBidderId
                    ? isMyLead
                      ? 'Seu lance lidera'
                      : `${lot.highestBidderName}`
                    : 'Lance inicial'}
                </span>
                <span className="font-mono-num font-black text-lg">
                  R$ {lot.highestBidderId ? lot.currentBid : 1}
                </span>
              </div>

              {me && lot.status === 'active' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold opacity-70 mb-1">
                      Sai do seu time se vencer:
                    </label>
                    <select
                      value={dropId}
                      onChange={(e) =>
                        setDropByLot((prev) => ({ ...prev, [lot.slotIndex]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                    >
                      {me.squad.map((s) => (
                        <option key={s.player.id} value={s.player.id} className="text-black">
                          {s.player.name} ({s.player.primaryPos} · OVR {room.settings.hideOvr ? '?' : s.player.ovr})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 3, 5].map((inc) => {
                      const val = (lot.highestBidderId ? lot.currentBid : 0) + inc;
                      const disabled = isMyLead || passed || val > me.budget || !dropId;
                      return (
                        <button
                          key={inc}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            soundEngine.bid();
                            onBidMarket(lot.slotIndex, val, dropId);
                          }}
                          className="py-2 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-xs disabled:opacity-35 cursor-pointer"
                        >
                          +{inc}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={isMyLead || passed}
                      onClick={() => onPassMarket(lot.slotIndex)}
                      className="py-2 rounded-xl border border-rose-500/40 text-rose-600 font-bold text-xs disabled:opacity-35 cursor-pointer"
                    >
                      Passar
                    </button>
                  </div>
                  <div className="text-[10px] opacity-60 text-center">
                    Mínimo: R$ {minBid} · Use ← → para alternar foco
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Movimentações */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10">
        <h3 className="font-display font-black text-base mb-3">Movimentações do Mercado</h3>
        {market.movements.length === 0 ? (
          <p className="text-xs opacity-60">Nenhuma contratação concluída ainda.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {market.movements.map((mov) => (
              <div key={mov.id} className="flex items-center justify-between p-2.5 rounded-xl bg-black/4 dark:bg-white/5">
                <span>
                  <strong>{mov.managerName}</strong> contratou <strong>{mov.acquiredPlayer.name}</strong> e dispensou{' '}
                  <span className="opacity-75">{mov.droppedPlayer.name}</span>
                </span>
                <span className="font-mono-num font-bold text-emerald-700 dark:text-[#F2C94C]">
                  R$ {mov.price}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
