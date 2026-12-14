import React, { useEffect, useState } from 'react';
import {
  Bot,
  EyeOff,
  Gavel,
  HelpCircle,
  Info,
  Search,
  Sparkles,
  Zap,
  X,
} from 'lucide-react';
import {
  AUCTION_LOT_SECONDS,
  AUCTION_POWERS_INFO,
  BOT_PERSONALITIES,
  calculateChemistry,
  getFormationsForTeamSize,
  getMaxLegalBid,
  getTargetSquadSize,
  type AuctionPowerType,
  type Player,
  type RoomState,
} from '@rei-do-leilao/shared';
import { ClubCrest } from '../../components/brand/ClubCrest';
import { PlayerAvatar } from '../../components/brand/PlayerAvatar';
import { TacticalPitch } from '../../components/pitch/TacticalPitch';
import { soundEngine } from '../../audio/soundEngine';

export function AuctionView({
  room,
  myManagerId,
  onBid,
  onPass,
  onUsePower,
  onAssignSlot,
  onChangeFormation,
  onToggleHideBudget,
}: {
  room: RoomState;
  myManagerId: string;
  onBid: (amount: number) => void;
  onPass: () => void;
  onUsePower: (power: AuctionPowerType) => void;
  onAssignSlot: (playerId: string, slotIndex: number) => void;
  onChangeFormation: (formationId: string) => void;
  onToggleHideBudget: () => void;
}) {
  const [customBid, setCustomBid] = useState('');
  const [showFicha, setShowFicha] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const me = room.managers.find((m) => m.id === myManagerId);
  const lot = room.auction?.lot;
  const targetSize = getTargetSquadSize(room.settings.teamSize, room.settings.benchSize);
  const formations = getFormationsForTeamSize(room.settings.teamSize);

  const maxLegal = me ? getMaxLegalBid(me.budget, me.squad.length, targetSize) : 0;
  const minRequired = lot ? (lot.highestBidderId ? lot.currentBid + 1 : 1) : 1;
  const isMyLead = lot?.highestBidderId === myManagerId;
  const hasPassed = lot?.passedManagerIds.includes(myManagerId) ?? false;
  const isSquadFull = (me?.squad.length ?? 0) >= targetSize;

  const placingPlayerId = me?.unassignedPlayerIds[0];
  const placingPlayer: Player | null =
    me?.squad.find((s) => s.player.id === placingPlayerId)?.player || null;

  const isRevealedToMe =
    !lot?.isMystery ||
    lot.revealed ||
    (me ? me.scoutedLotIndices.includes(lot.index) : false);

  useEffect(() => {
    if (!lot) return;
    if (lot.secondsLeft <= 3 && lot.secondsLeft > 0) {
      soundEngine.tickUrgent();
    }
  }, [lot?.secondsLeft]);

  const triggerBid = (amount: number) => {
    setErrorMsg('');
    if (amount > maxLegal) {
      setErrorMsg(`Reserva mínima: você pode ir até R$ ${maxLegal}.`);
      return;
    }
    if (amount < minRequired) {
      setErrorMsg(`Lance mínimo é R$ ${minRequired}.`);
      return;
    }
    soundEngine.bid();
    onBid(amount);
  };

  // Keyboard shortcuts (1: +1, 2: +5, 3: +10, T: Tudo, P: Passar) — never when typing in inputs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!lot || isMyLead || hasPassed || isSquadFull) return;

      const base = lot.highestBidderId ? lot.currentBid : 0;
      if (e.key === '1') triggerBid(Math.min(maxLegal, Math.max(1, base + 1)));
      else if (e.key === '2') triggerBid(Math.min(maxLegal, base + 5));
      else if (e.key === '3') triggerBid(Math.min(maxLegal, base + 10));
      else if (e.key.toLowerCase() === 't') triggerBid(maxLegal);
      else if (e.key.toLowerCase() === 'p') onPass();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lot, isMyLead, hasPassed, isSquadFull, maxLegal]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customBid);
    if (!Number.isInteger(val)) return;
    triggerBid(val);
    setCustomBid('');
  };

  const myChem = me
    ? calculateChemistry(me.squad, me.tactics, room.settings.teamSize, me.moralBoost)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: My Squad & Pitch */}
      <div className="lg:col-span-4 space-y-4">
        {me && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ClubCrest clubId={me.clubId} size={32} />
                <div>
                  <div className="font-display font-black text-sm">{me.name}</div>
                  <div className="text-xs opacity-70">
                    {me.squad.length}/{targetSize} vagas · Química {myChem?.score ?? 0}%
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-num font-black text-xl text-emerald-700 dark:text-[#F2C94C]">
                  R$ {me.budget}
                </div>
                <div className="text-[10px] opacity-65">Máx. lance: R$ {maxLegal}</div>
              </div>
            </div>

            {placingPlayer && (
              <div className="p-2.5 rounded-xl bg-[#F2C94C]/25 border border-[#D4A017] text-xs font-bold">
                Clique em uma vaga no campo para posicionar{' '}
                <span className="underline">{placingPlayer.name}</span>!
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <select
                value={me.tactics.formationId}
                onChange={(e) => onChangeFormation(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 bg-transparent font-bold"
              >
                {formations.map((f) => (
                  <option key={f.id} value={f.id} className="text-black">
                    {f.name}
                  </option>
                ))}
              </select>

              {room.settings.allowHideBudget && (
                <button
                  type="button"
                  onClick={onToggleHideBudget}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  {me.hideBudget ? 'Caixa oculto' : 'Esconder R$'}
                </button>
              )}

              <span className="font-mono-num font-extrabold">
                {room.settings.hideOvr ? 'OVR ?' : `${myChem?.effectiveTeamOvr ?? 0} NOTA`}
              </span>
            </div>

            <TacticalPitch
              manager={me}
              teamSize={room.settings.teamSize}
              benchSize={room.settings.benchSize}
              placingPlayer={placingPlayer}
              onClickSlot={(slotIdx) => {
                if (placingPlayer) onAssignSlot(placingPlayer.id, slotIdx);
              }}
              hideOvr={room.settings.hideOvr}
              compact
            />
          </div>
        )}
      </div>

      {/* Center: Active Lot & Bidding */}
      <div className="lg:col-span-5 space-y-4">
        {lot && (
          <div className="p-5 rounded-3xl bg-white dark:bg-[#0F211C] border-2 border-[#0B3B2E]/15 dark:border-[#F2C94C]/30 shadow-xl space-y-4">
            {/* Top lot header & Countdown */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider opacity-65">
                  Jogador {lot.index + 1} de {lot.totalLots}
                </span>
                {lot.isMystery && (
                  <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-600/20 text-purple-700 dark:text-purple-300 text-[11px] font-extrabold">
                    <HelpCircle className="w-3 h-3" />
                    LOTE MISTERIOSO
                  </span>
                )}
              </div>

              <div
                className={`w-14 h-14 rounded-full border-4 flex flex-col items-center justify-center font-mono-num transition ${
                  lot.secondsLeft <= 3
                    ? 'border-rose-500 text-rose-600 dark:text-rose-400 scale-105 animate-pulse'
                    : 'border-[#0B3B2E] dark:border-[#F2C94C]'
                }`}
              >
                <span className="text-xl font-black leading-none">{lot.secondsLeft}</span>
                <span className="text-[9px] uppercase font-bold">seg</span>
              </div>
            </div>

            <div className="text-xs font-bold text-center opacity-75">
              {lot.secondsLeft <= 2
                ? 'Dou-lhe três… vai bater o martelo!'
                : lot.secondsLeft <= 5
                ? 'Dou-lhe duas… alguém cobre?'
                : lot.highestBidderId
                ? 'Dou-lhe uma… disputa aberta!'
                : 'Aberto para lances a partir de R$ 1'}
            </div>

            {/* Player Spotlight Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FAF8F3] to-[#F2C94C]/20 dark:from-[#132922] dark:to-[#1B3A30] border border-[#D4A017]/30 flex items-center gap-4">
              <PlayerAvatar
                player={lot.player}
                size="lg"
                isMystery={!isRevealedToMe}
                hideOvr={room.settings.hideOvr}
              />

              <div className="flex-1 min-w-0">
                {isRevealedToMe ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-black truncate">{lot.player.name}</h3>
                      <button
                        type="button"
                        onClick={() => setShowFicha(true)}
                        className="p-1.5 rounded-lg bg-black/8 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                        title="Ficha do jogador"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs font-semibold opacity-80">
                      {lot.player.roleLabel} · {lot.player.clubName}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#0B3B2E] text-[#F2C94C] text-[10px] font-extrabold">
                        {lot.player.primaryPos}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-black/8 dark:bg-white/10 text-[10px] font-bold">
                        {lot.player.nationality}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-black/8 dark:bg-white/10 text-[10px] font-bold">
                        {lot.player.heightCm} cm
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="font-display text-xl font-black text-purple-700 dark:text-purple-300">
                      Craque Oculto
                    </h3>
                    {lot.clues && (
                      <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                        <span className="px-2 py-1 rounded-lg bg-black/8 dark:bg-white/10 font-bold">
                          Setor: {lot.clues.sector}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-black/8 dark:bg-white/10 font-bold">
                          OVR: {lot.clues.ovrRange}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-black/8 dark:bg-white/10 font-bold">
                          País: {lot.clues.nationality}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-black/8 dark:bg-white/10 font-bold">
                          {lot.clues.topAttribute}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Current Bid Box */}
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                isMyLead
                  ? 'bg-emerald-500/15 border-emerald-500'
                  : 'bg-black/4 dark:bg-white/5 border-black/10 dark:border-white/10'
              }`}
            >
              <div>
                <div className="text-[11px] font-bold uppercase opacity-70">
                  {lot.highestBidderId
                    ? isMyLead
                      ? 'O maior lance é seu!'
                      : `${lot.highestBidderName} lidera`
                    : 'Lance inicial'}
                </div>
                <div className="font-mono-num text-2xl font-black">
                  R$ {lot.highestBidderId ? lot.currentBid : 1}
                </div>
              </div>
              {lot.gavelRushBy && (
                <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  MARTELADA!
                </span>
              )}
            </div>

            {/* Bid Controls */}
            {!isSquadFull ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { label: '+1', keyHint: '1', val: Math.max(1, (lot.highestBidderId ? lot.currentBid : 0) + 1) },
                    { label: '+5', keyHint: '2', val: (lot.highestBidderId ? lot.currentBid : 0) + 5 },
                    { label: '+10', keyHint: '3', val: (lot.highestBidderId ? lot.currentBid : 0) + 10 },
                    { label: 'Tudo', keyHint: 'T', val: maxLegal },
                  ].map((btn) => {
                    const disabled = isMyLead || hasPassed || btn.val > maxLegal || btn.val < minRequired;
                    return (
                      <button
                        key={btn.label}
                        type="button"
                        disabled={disabled}
                        onClick={() => triggerBid(btn.val)}
                        className="py-2.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-sm hover:opacity-90 disabled:opacity-35 cursor-pointer flex flex-col items-center"
                      >
                        <span>{btn.label}</span>
                        <span className="text-[9px] opacity-70">[{btn.keyHint}]</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={isMyLead || hasPassed}
                    onClick={onPass}
                    className="py-2.5 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 font-extrabold text-sm hover:bg-rose-500/10 disabled:opacity-35 cursor-pointer flex flex-col items-center"
                  >
                    <span>Passar</span>
                    <span className="text-[9px] opacity-70">[P]</span>
                  </button>
                </div>

                <form onSubmit={handleCustomSubmit} className="flex gap-2">
                  <input
                    type="number"
                    min={minRequired}
                    max={maxLegal}
                    value={customBid}
                    onChange={(e) => setCustomBid(e.target.value)}
                    placeholder={`Outro valor (R$ ${minRequired}–${maxLegal})`}
                    disabled={isMyLead || hasPassed}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm font-mono-num"
                  />
                  <button
                    type="submit"
                    disabled={isMyLead || hasPassed}
                    className="px-4 py-2 rounded-xl bg-[#D4A017] text-[#0B3B2E] font-extrabold text-sm cursor-pointer disabled:opacity-40"
                  >
                    Dar lance
                  </button>
                </form>

                {errorMsg && <p className="text-xs font-bold text-rose-600">{errorMsg}</p>}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold text-center">
                Elenco completo ({targetSize}/{targetSize})! Aguardando os demais técnicos.
              </div>
            )}

            {/* Auction Powers */}
            {room.settings.enableAuctionPowers && me && (
              <div className="pt-2 border-t border-black/10 dark:border-white/10">
                <div className="text-[11px] font-extrabold uppercase opacity-65 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
                  Poderes de Mesa
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'scout', icon: Search, label: 'Olheiro' },
                      { id: 'gavel_rush', icon: Gavel, label: 'Martelada' },
                      { id: 'smoke_bluff', icon: Zap, label: 'Fumaça' },
                    ] as const
                  ).map((pw) => {
                    const count = me.powers[pw.id];
                    const Icon = pw.icon;
                    return (
                      <button
                        key={pw.id}
                        type="button"
                        disabled={count <= 0}
                        onClick={() => {
                          soundEngine.power();
                          onUsePower(pw.id);
                        }}
                        title={AUCTION_POWERS_INFO[pw.id].description}
                        className="p-2 rounded-xl border border-[#D4A017]/35 bg-[#F2C94C]/12 hover:bg-[#F2C94C]/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-35"
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{pw.label}</span>
                        <span className="font-mono-num text-[10px] px-1 rounded bg-black/10 dark:bg-white/15">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent bid feed */}
            {lot.bids.length > 0 && (
              <div className="space-y-1 max-h-24 overflow-y-auto text-xs pt-1">
                {lot.bids.slice(0, 4).map((b) => (
                  <div key={b.id} className="flex justify-between opacity-80">
                    <span>{b.managerName}</span>
                    <span className="font-mono-num font-bold">R$ {b.amount}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Opponent Strips */}
      <div className="lg:col-span-3 space-y-3">
        <div className="text-xs font-extrabold uppercase tracking-wider opacity-65">
          Mesa de Técnicos ({room.managers.length})
        </div>
        {room.managers
          .filter((m) => m.id !== myManagerId)
          .map((m) => {
            const bp = BOT_PERSONALITIES.find((b) => b.id === m.botPersonality);
            const isLeading = lot?.highestBidderId === m.id && !(lot.smokeBluffActive && lot.smokeBluffBy === m.id);
            const passed = lot?.passedManagerIds.includes(m.id);
            return (
              <div
                key={m.id}
                className={`p-3 rounded-2xl border transition ${
                  isLeading
                    ? 'border-[#D4A017] bg-[#F2C94C]/18'
                    : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#0F211C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ClubCrest clubId={m.clubId} size={28} />
                    <div className="min-w-0">
                      <div className="font-bold text-xs truncate flex items-center gap-1">
                        <span>{m.name}</span>
                        {m.isBot && <Bot className="w-3 h-3 text-sky-500 shrink-0" />}
                      </div>
                      <div className="text-[10px] opacity-65">
                        {m.squad.length}/{targetSize} vagas {bp ? `· ${bp.shortTag}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num font-extrabold text-xs">
                    {m.hideBudget ? 'R$ ••' : `R$ ${m.budget}`}
                  </span>
                </div>
                {isLeading && (
                  <div className="mt-1.5 text-[11px] font-extrabold text-[#0B3B2E] dark:text-[#F2C94C]">
                    Lidera com R$ {lot?.currentBid}
                  </div>
                )}
                {passed && !isLeading && (
                  <div className="mt-1.5 text-[10px] opacity-55">Passou neste lote</div>
                )}
              </div>
            );
          })}
      </div>

      {/* Ficha do Jogador Modal */}
      {showFicha && lot && isRevealedToMe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0F211C] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-black/10 dark:border-white/15">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-black">Ficha do Jogador</h3>
              <button onClick={() => setShowFicha(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <PlayerAvatar player={lot.player} size="md" hideOvr={room.settings.hideOvr} />
              <div>
                <div className="font-bold">{lot.player.name}</div>
                <div className="text-xs opacity-70">
                  {lot.player.clubName} · {lot.player.nationality} · {lot.player.heightCm} cm
                </div>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              {(
                [
                  ['Ritmo', lot.player.attributes.ritmo],
                  ['Finalização', lot.player.attributes.finalizacao],
                  ['Passe', lot.player.attributes.passe],
                  ['Drible', lot.player.attributes.drible],
                  ['Defesa', lot.player.attributes.defesa],
                  ['Físico', lot.player.attributes.fisico],
                ] as const
              ).map(([label, val]) => (
                <div key={label}>
                  <div className="flex justify-between font-bold mb-0.5">
                    <span>{label}</span>
                    <span className="font-mono-num">{room.settings.hideOvr ? '?' : val}</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${room.settings.hideOvr ? 50 : val}%` }}
                      className="h-full bg-[#0B3B2E] dark:bg-[#F2C94C]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
