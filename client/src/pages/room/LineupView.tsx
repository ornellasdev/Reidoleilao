import { useState } from 'react';
import { Clock, Dumbbell, Flame, Shield, Sparkles, Swords } from 'lucide-react';
import {
  calculateChemistry,
  getFormationsForTeamSize,
  PLAY_STYLES,
  POSTURES,
  TRAINING_CATALOG,
  type PlayStyle,
  type Posture,
  type RoomState,
  type Tactics,
  type TrainingType,
} from '@rei-do-leilao/shared';
import { TacticalPitch } from '../../components/pitch/TacticalPitch';

export function LineupView({
  room,
  myManagerId,
  onUpdateTactics,
  onSwapSlot,
  onApplyTraining,
  onReady,
}: {
  room: RoomState;
  myManagerId: string;
  onUpdateTactics: (tactics: Partial<Tactics>) => void;
  onSwapSlot: (playerIdA: string, slotB: number) => void;
  onApplyTraining: (type: TrainingType, targetPlayerId?: string) => void;
  onReady: () => void;
}) {
  const me = room.managers.find((m) => m.id === myManagerId);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [trainPlayerId, setTrainPlayerId] = useState<string>(() => me?.squad[0]?.player.id || '');

  if (!me) return null;

  const formations = getFormationsForTeamSize(room.settings.teamSize);
  const chem = calculateChemistry(me.squad, me.tactics, room.settings.teamSize, me.moralBoost);
  const isReady = room.lineup?.readyManagerIds.includes(myManagerId);

  const handleClickSlot = (slotIdx: number) => {
    if (!selectedPlayerId) return;
    onSwapSlot(selectedPlayerId, slotIdx);
    setSelectedPlayerId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Pitch + Chemistry */}
      <div className="lg:col-span-7 space-y-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-black">Escale seus {room.settings.teamSize}.</h2>
              <p className="text-xs opacity-70">
                Clique em dois atletas (campo ou banco) para trocar posições. Conecte clubes e países para ganhar química!
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-mono-num font-black text-sm flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {room.lineup?.secondsLeft ?? 0}s
            </div>
          </div>

          <TacticalPitch
            manager={me}
            teamSize={room.settings.teamSize}
            benchSize={room.settings.benchSize}
            selectedPlayerId={selectedPlayerId}
            onSelectPlayer={(pid) =>
              setSelectedPlayerId((prev) => (prev === pid ? null : pid))
            }
            onClickSlot={handleClickSlot}
            hideOvr={room.settings.hideOvr}
          />

          {/* Chemistry & Effective OVR Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-black/4 dark:bg-white/5">
              <div className="text-[10px] font-bold uppercase opacity-65">Química</div>
              <div className="font-display text-lg font-black text-emerald-700 dark:text-emerald-400">
                {chem.score}% · {chem.tierLabel}
              </div>
              <div className="text-[10px] opacity-65">+{chem.ovrBonus} OVR bônus</div>
            </div>
            <div className="p-3 rounded-xl bg-black/4 dark:bg-white/5">
              <div className="text-[10px] font-bold uppercase opacity-65">Encaixe Tático</div>
              <div className="font-display text-lg font-black">{chem.tacticalFit}/99</div>
              <div className="text-[10px] opacity-65">Aderência ao estilo</div>
            </div>
            <div className="p-3 rounded-xl bg-black/4 dark:bg-white/5">
              <div className="text-[10px] font-bold uppercase opacity-65">Elos no Campo</div>
              <div className="font-display text-lg font-black">{chem.links.length}</div>
              <div className="text-[10px] opacity-65">Clube (verde) / País (azul)</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F2C94C]/25 border border-[#D4A017]/30">
              <div className="text-[10px] font-bold uppercase opacity-75">Força Efetiva</div>
              <div className="font-mono-num text-xl font-black">
                {room.settings.hideOvr ? '?' : chem.effectiveTeamOvr}
              </div>
              <div className="text-[10px] opacity-75">Base: {room.settings.hideOvr ? '?' : chem.baseTeamOvr}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Tactics + Centro de Treinamento */}
      <div className="lg:col-span-5 space-y-5">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-4">
          <h3 className="font-display text-lg font-black">Prancheta Tática</h3>

          <div>
            <label className="block text-xs font-bold mb-1">Formação</label>
            <div className="grid grid-cols-3 gap-2">
              {formations.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUpdateTactics({ formationId: f.id })}
                  className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    me.tactics.formationId === f.id
                      ? 'border-[#D4A017] bg-[#F2C94C]/20'
                      : 'border-black/10 dark:border-white/10'
                  }`}
                >
                  <div>{f.name}</div>
                  <div className="text-[10px] opacity-60 truncate">{f.subtitle}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Estilo de jogo</label>
            <select
              value={me.tactics.playStyle}
              onChange={(e) => onUpdateTactics({ playStyle: e.target.value as PlayStyle })}
              className="w-full px-3 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
            >
              {PLAY_STYLES.map((st) => (
                <option key={st.id} value={st.id} className="text-black">
                  {st.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] opacity-70 mt-1">
              {PLAY_STYLES.find((s) => s.id === me.tactics.playStyle)?.description}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Postura</label>
            <div className="grid grid-cols-2 gap-2">
              {POSTURES.map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onUpdateTactics({ posture: pos.id as Posture })}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    me.tactics.posture === pos.id
                      ? 'border-[#D4A017] bg-[#F2C94C]/20'
                      : 'border-black/10 dark:border-white/10'
                  }`}
                >
                  <div className="text-xs font-extrabold">{pos.name}</div>
                  <div className="text-[10px] opacity-65 line-clamp-2">{pos.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Centro de Treinamento (Economia Evoluída) */}
        {room.settings.enableEconomyUpgrades && (
          <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-[#D4A017]/35 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-black flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-[#D4A017]" />
                Centro de Treinamento
              </h3>
              <span className="font-mono-num font-black text-sm px-2.5 py-1 rounded-lg bg-[#F2C94C]/25">
                Caixa: R$ {me.budget}
              </span>
            </div>
            <p className="text-xs opacity-70">
              Sobrou dinheiro do leilão? Invista em evolução permanente, preparo físico ou moral antes da bola rolar!
            </p>

            {/* Treino Focado */}
            <div className="p-3 rounded-xl bg-black/4 dark:bg-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
                  {TRAINING_CATALOG.treino_focado.name} (R$ {TRAINING_CATALOG.treino_focado.cost})
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {TRAINING_CATALOG.treino_focado.shortEffect}
                </span>
              </div>
              <div className="flex gap-2">
                <select
                  value={trainPlayerId}
                  onChange={(e) => setTrainPlayerId(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                >
                  {me.squad.map((s) => (
                    <option key={s.player.id} value={s.player.id} className="text-black">
                      {s.player.name} (+{s.ovrBonus}/4)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={me.budget < TRAINING_CATALOG.treino_focado.cost}
                  onClick={() => onApplyTraining('treino_focado', trainPlayerId)}
                  className="px-3 py-1.5 rounded-lg bg-[#0B3B2E] text-[#F2C94C] text-xs font-bold cursor-pointer disabled:opacity-35"
                >
                  Treinar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={me.staminaUpgrade || me.budget < TRAINING_CATALOG.preparo_fisico.cost}
                onClick={() => onApplyTraining('preparo_fisico')}
                className="p-3 rounded-xl border border-black/10 dark:border-white/10 text-left hover:bg-black/5 disabled:opacity-40 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <Shield className="w-4 h-4 text-emerald-500" />
                  <span className="font-mono-num">R$ {TRAINING_CATALOG.preparo_fisico.cost}</span>
                </div>
                <div className="text-xs font-extrabold mt-1">Preparo Físico</div>
                <div className="text-[10px] opacity-65">
                  {me.staminaUpgrade ? '✓ Aplicado' : TRAINING_CATALOG.preparo_fisico.shortEffect}
                </div>
              </button>

              <button
                type="button"
                disabled={me.moralBoost >= 2 || me.budget < TRAINING_CATALOG.bicho_moral.cost}
                onClick={() => onApplyTraining('bicho_moral')}
                className="p-3 rounded-xl border border-black/10 dark:border-white/10 text-left hover:bg-black/5 disabled:opacity-40 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span className="font-mono-num">R$ {TRAINING_CATALOG.bicho_moral.cost}</span>
                </div>
                <div className="text-xs font-extrabold mt-1">Bicho / Moral ({me.moralBoost}/2)</div>
                <div className="text-[10px] opacity-65">{TRAINING_CATALOG.bicho_moral.shortEffect}</div>
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onReady}
          disabled={isReady}
          className="w-full py-3.5 rounded-2xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-display font-black text-base flex items-center justify-center gap-2 shadow-lg hover:opacity-95 cursor-pointer disabled:opacity-50"
        >
          <Swords className="w-5 h-5" />
          {isReady ? '✓ Pronto! Aguardando adversários...' : 'Pronto para o campeonato!'}
        </button>
      </div>
    </div>
  );
}
