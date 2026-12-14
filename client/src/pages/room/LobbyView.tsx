import { useState } from 'react';
import { Bot, CheckCircle2, Crown, Play, Trash2, UserPlus } from 'lucide-react';
import {
  BOT_PERSONALITIES,
  getClubsByMode,
  getFormationsForTeamSize,
  type BotPersonality,
  type RoomState,
} from '@rei-do-leilao/shared';
import { ClubCrest } from '../../components/brand/ClubCrest';
import { TacticalPitch } from '../../components/pitch/TacticalPitch';

export function LobbyView({
  room,
  myManagerId,
  onSelectClub,
  onToggleReady,
  onAddBot,
  onRemoveManager,
  onChangeFormation,
  onStartAuction,
}: {
  room: RoomState;
  myManagerId: string;
  onSelectClub: (clubId: string) => void;
  onToggleReady: () => void;
  onAddBot: (personality: BotPersonality) => void;
  onRemoveManager: (targetId: string) => void;
  onChangeFormation: (formationId: string) => void;
  onStartAuction: () => void;
}) {
  const me = room.managers.find((m) => m.id === myManagerId);
  const clubs = getClubsByMode(room.settings.mode);
  const formations = getFormationsForTeamSize(room.settings.teamSize);
  const [selectedBotPersonality, setSelectedBotPersonality] = useState<BotPersonality>('chemist');

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Escudos + Participantes */}
      <div className="lg:col-span-7 space-y-6">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-black">Seu escudo</h2>
              <p className="text-xs opacity-70">Escolha a camisa e o brasão da sua equipe</p>
            </div>
            {me && <ClubCrest clubId={me.clubId} size={42} />}
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
            {clubs.map((club) => {
              const active = me?.clubId === club.id;
              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => onSelectClub(club.id)}
                  className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition cursor-pointer ${
                    active
                      ? 'border-[#D4A017] bg-[#F2C94C]/20 ring-2 ring-[#D4A017]/50'
                      : 'border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <ClubCrest clubId={club.id} size={30} />
                  <span className="text-[10px] font-bold truncate w-full text-center">{club.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-black">
                Participantes ({room.managers.length}/{room.settings.maxManagers})
              </h2>
              <p className="text-xs opacity-70">
                Modo {room.settings.mode.toUpperCase()} · {room.settings.teamSize} titulares
                {room.settings.benchSize > 0 ? ` + ${room.settings.benchSize} reservas` : ''}
              </p>
            </div>

            {me?.isHost && room.managers.length < room.settings.maxManagers && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedBotPersonality}
                  onChange={(e) => setSelectedBotPersonality(e.target.value as BotPersonality)}
                  className="px-2.5 py-1.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                >
                  {BOT_PERSONALITIES.map((bp) => (
                    <option key={bp.id} value={bp.id} className="text-black">
                      Bot: {bp.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onAddBot(selectedBotPersonality)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] text-xs font-bold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  + Bot
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {room.managers.map((m) => {
              const bp = BOT_PERSONALITIES.find((b) => b.id === m.botPersonality);
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubCrest clubId={m.clubId} size={32} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-sm truncate">
                        <span>{m.name}</span>
                        {m.id === myManagerId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0B3B2E] text-[#F2C94C] font-extrabold">
                            VOCÊ
                          </span>
                        )}
                        {m.isHost && <Crown className="w-3.5 h-3.5 text-[#D4A017]" />}
                        {m.isBot && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold">
                            <Bot className="w-3 h-3" />
                            {bp?.shortTag || 'IA'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs opacity-65">
                        {m.isReady ? 'Pronto para o leilão' : 'Escolhendo escudo...'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {m.isReady && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    {me?.isHost && m.id !== me.id && (
                      <button
                        type="button"
                        onClick={() => onRemoveManager(m.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Remover da sala"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Formação inicial & Botões de início */}
      <div className="lg:col-span-5 space-y-6">
        {me && (
          <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-black">Formação inicial</h2>
              <select
                value={me.tactics.formationId}
                onChange={(e) => onChangeFormation(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
              >
                {formations.map((f) => (
                  <option key={f.id} value={f.id} className="text-black">
                    {f.name} {f.subtitle ? `· ${f.subtitle}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <TacticalPitch
              manager={me}
              teamSize={room.settings.teamSize}
              benchSize={room.settings.benchSize}
              compact
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={onToggleReady}
                className={`py-3 rounded-xl font-bold text-sm border transition cursor-pointer ${
                  me.isReady
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {me.isReady ? '✓ Estou pronto' : 'Estou pronto'}
              </button>

              {me.isHost && (
                <button
                  type="button"
                  disabled={room.managers.length < 2}
                  onClick={onStartAuction}
                  className="py-3 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Começar leilão
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
