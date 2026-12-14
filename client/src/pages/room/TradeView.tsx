import { useState } from 'react';
import { ArrowLeftRight, Check, Clock, X } from 'lucide-react';
import type { RoomState } from '@rei-do-leilao/shared';
import { ClubCrest } from '../../components/brand/ClubCrest';
import { PlayerAvatar } from '../../components/brand/PlayerAvatar';

export function TradeView({
  room,
  myManagerId,
  onSendOffer,
  onRespondOffer,
  onReady,
}: {
  room: RoomState;
  myManagerId: string;
  onSendOffer: (
    toManagerId: string,
    offeredPlayerIds: string[],
    requestedPlayerIds: string[],
    cashFromSender: number
  ) => void;
  onRespondOffer: (offerId: string, accept: boolean) => void;
  onReady: () => void;
}) {
  const me = room.managers.find((m) => m.id === myManagerId);
  const others = room.managers.filter((m) => m.id !== myManagerId);
  const [targetId, setTargetId] = useState(others[0]?.id || '');
  const [mySelected, setMySelected] = useState<string[]>([]);
  const [theirSelected, setTheirSelected] = useState<string[]>([]);
  const [cash, setCash] = useState(0);

  const target = room.managers.find((m) => m.id === targetId);
  const trade = room.trade;
  const isReady = trade?.readyManagerIds.includes(myManagerId);

  const toggleId = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const submitOffer = () => {
    if (!target || mySelected.length === 0 || theirSelected.length === 0) return;
    onSendOffer(target.id, mySelected, theirSelected, cash);
    setMySelected([]);
    setTheirSelected([]);
    setCash(0);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10">
        <div>
          <h2 className="font-display text-2xl font-black flex items-center gap-2">
            <ArrowLeftRight className="w-6 h-6 text-[#D4A017]" />
            Janela de Trocas
          </h2>
          <p className="text-xs opacity-75">
            Negocie jogadores e dinheiro com outros técnicos ou bots antes do Mercado abrir.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-mono-num font-bold text-sm flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {trade?.secondsLeft ?? 0}s
          </div>
          <button
            type="button"
            onClick={onReady}
            disabled={isReady}
            className="px-4 py-2.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-sm cursor-pointer disabled:opacity-50"
          >
            {isReady ? '✓ Aguardando rivais' : 'Avançar para o Mercado →'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trade Builder */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-black text-base">Propor troca</h3>
            <select
              value={targetId}
              onChange={(e) => {
                setTargetId(e.target.value);
                setTheirSelected([]);
              }}
              className="px-3 py-1.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
            >
              {others.map((o) => (
                <option key={o.id} value={o.id} className="text-black">
                  {o.name} (R$ {o.budget})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-bold mb-2">Você envia ({me?.name})</div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {me?.squad.map((sp) => (
                  <button
                    key={sp.player.id}
                    type="button"
                    onClick={() => toggleId(mySelected, setMySelected, sp.player.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl border text-left text-xs cursor-pointer ${
                      mySelected.includes(sp.player.id)
                        ? 'border-[#D4A017] bg-[#F2C94C]/20'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-bold truncate">
                      <PlayerAvatar player={sp.player} size="xs" hideOvr={room.settings.hideOvr} />
                      {sp.player.name}
                    </span>
                    <span className="font-mono-num">{room.settings.hideOvr ? '?' : sp.player.ovr}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold mb-2">Você recebe ({target?.name})</div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {target?.squad.map((sp) => (
                  <button
                    key={sp.player.id}
                    type="button"
                    onClick={() => toggleId(theirSelected, setTheirSelected, sp.player.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl border text-left text-xs cursor-pointer ${
                      theirSelected.includes(sp.player.id)
                        ? 'border-emerald-500 bg-emerald-500/15'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-bold truncate">
                      <PlayerAvatar player={sp.player} size="xs" hideOvr={room.settings.hideOvr} />
                      {sp.player.name}
                    </span>
                    <span className="font-mono-num">{room.settings.hideOvr ? '?' : sp.player.ovr}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/10 dark:border-white/10">
            <label className="text-xs font-bold flex items-center gap-2">
              <span>Dinheiro na troca (R$):</span>
              <input
                type="number"
                min={-(target?.budget || 0)}
                max={me?.budget || 0}
                value={cash}
                onChange={(e) => setCash(Number(e.target.value))}
                className="w-24 px-2.5 py-1.5 rounded-lg border border-black/15 dark:border-white/15 bg-transparent font-mono-num"
              />
            </label>
            <button
              type="button"
              disabled={mySelected.length === 0 || theirSelected.length === 0}
              onClick={submitOffer}
              className="px-5 py-2.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-xs cursor-pointer disabled:opacity-40"
            >
              Enviar proposta
            </button>
          </div>
        </div>

        {/* Offers Feed */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-3">
          <h3 className="font-display font-black text-base">Propostas ({trade?.offers.length ?? 0})</h3>
          {trade?.offers.length === 0 && (
            <p className="text-xs opacity-60 py-6 text-center">Nenhuma proposta enviada ainda.</p>
          )}
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {trade?.offers.map((o) => {
              const needsMyReply =
                (o.status === 'pending' && o.toManagerId === myManagerId) ||
                (o.status === 'countered' && o.fromManagerId === myManagerId);
              return (
                <div
                  key={o.id}
                  className="p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      <ClubCrest clubId={room.managers.find((m) => m.id === o.fromManagerId)?.clubId || ''} size={18} />
                      {o.fromManagerName} → {o.toManagerName}
                    </span>
                    <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-black/10 dark:bg-white/10">
                      {o.status}
                    </span>
                  </div>
                  {o.cashFromSender !== 0 && (
                    <div className="font-mono-num font-bold">
                      Volta em dinheiro: R$ {o.cashFromSender}
                    </div>
                  )}
                  {o.message && <p className="opacity-75">{o.message}</p>}
                  {needsMyReply && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onRespondOffer(o.id, true)}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Aceitar
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondOffer(o.id, false)}
                        className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Recusar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
