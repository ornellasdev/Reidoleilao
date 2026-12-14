import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Crown, Sparkles } from 'lucide-react';
import {
  BOT_PERSONALITIES,
  DEFAULT_ROOM_SETTINGS,
  GAME_MODES,
  getFormationsForTeamSize,
  type BotPersonality,
  type FormatType,
  type GameMode,
  type RoomSettings,
  type TeamSize,
} from '@rei-do-leilao/shared';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Header } from '../components/layout/Header';

export function CreateRoomPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, guestName, setGuestName, setActiveSession } = useApp();

  const initialMode = (params.get('mode') as GameMode) || 'brasileirao';
  const [coachName, setCoachName] = useState(user?.username || guestName || 'Olheiro');
  const [settings, setSettings] = useState<RoomSettings>(() => {
    const mode = GAME_MODES.some((g) => g.id === initialMode) ? initialMode : 'brasileirao';
    const teamSize: TeamSize = mode === 'kings_league' ? 7 : 5;
    return {
      ...DEFAULT_ROOM_SETTINGS,
      mode,
      teamSize,
      isPublic: params.get('public') === '1',
      startingFormationId: getFormationsForTeamSize(teamSize)[0].id,
    };
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const modeInfo = GAME_MODES.find((g) => g.id === settings.mode)!;
  const formations = useMemo(() => getFormationsForTeamSize(settings.teamSize), [settings.teamSize]);

  const setPreset = (preset: 'completo' | 'classico') => {
    if (preset === 'classico') {
      setSettings((s) => ({
        ...s,
        preset: 'classico',
        benchSize: 0,
        enableMysteryLots: false,
        enableAuctionPowers: false,
        enableTrades: false,
        enableMidTournamentMarket: false,
        enableEconomyUpgrades: false,
      }));
    } else {
      setSettings((s) => ({
        ...s,
        preset: 'completo',
        benchSize: 2,
        enableMysteryLots: true,
        enableAuctionPowers: true,
        enableTrades: true,
        enableMidTournamentMarket: true,
        enableEconomyUpgrades: true,
      }));
    }
  };

  const handleModeChange = (mode: GameMode) => {
    const info = GAME_MODES.find((g) => g.id === mode)!;
    const teamSize = info.allowedTeamSizes.includes(settings.teamSize)
      ? settings.teamSize
      : info.defaultTeamSize;
    setSettings((s) => ({
      ...s,
      mode,
      teamSize,
      startingFormationId: getFormationsForTeamSize(teamSize)[0].id,
    }));
  };

  const handleTeamSizeChange = (teamSize: TeamSize) => {
    setSettings((s) => ({
      ...s,
      teamSize,
      startingFormationId: getFormationsForTeamSize(teamSize)[0].id,
    }));
  };

  const estimatedLots = Math.max(
    settings.maxManagers * (settings.teamSize + settings.benchSize) + 2,
    settings.maxManagers * settings.poolPerManager
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!user) setGuestName(coachName);
      const res = await api.createRoom({
        hostName: coachName,
        hostClubId: user?.clubId,
        settings,
      });
      setActiveSession({ code: res.code, managerId: res.managerId });
      navigate(`/sala/${res.code}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-black">Configurar Sala de Leilão</h1>
          <p className="text-sm opacity-75">
            Personalize regras, tamanho do elenco, bots com personalidades e melhorias de gameplay.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {/* Preset & Coach Name */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Seu nome de técnico</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={coachName}
                    onChange={(e) => setCoachName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Experiência de jogo</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPreset('completo')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1 ${
                        settings.preset === 'completo'
                          ? 'border-[#D4A017] bg-[#F2C94C]/25'
                          : 'border-black/15 dark:border-white/15'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Rei Completo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreset('classico')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold cursor-pointer ${
                        settings.preset === 'classico'
                          ? 'border-[#D4A017] bg-[#F2C94C]/25'
                          : 'border-black/15 dark:border-white/15'
                      }`}
                    >
                      Clássico 100
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Championship & Format */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-4">
              <h2 className="font-display font-black text-lg">Campeonato & Formato</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {GAME_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeChange(m.id)}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      settings.mode === m.id
                        ? 'border-[#D4A017] bg-[#F2C94C]/20'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <div className="font-bold text-xs">{m.name}</div>
                    <div className="text-[10px] opacity-65">{m.badge}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold mb-1">Titulares</label>
                  <div className="flex gap-2">
                    {modeInfo.allowedTeamSizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleTeamSizeChange(sz)}
                        className={`flex-1 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          settings.teamSize === sz
                            ? 'border-[#D4A017] bg-[#F2C94C]/25'
                            : 'border-black/15 dark:border-white/15'
                        }`}
                      >
                        {sz} em campo
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Formato</label>
                  <select
                    value={settings.format}
                    onChange={(e) => setSettings((s) => ({ ...s, format: e.target.value as FormatType }))}
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                  >
                    <option value="mata_mata" className="text-black">Mata-mata</option>
                    <option value="pontos_corridos" className="text-black">Pontos corridos</option>
                    <option value="grupos_mata_mata" className="text-black">Grupos + Mata-mata</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Pênaltis</label>
                  <div className="flex gap-2">
                    {([3, 5] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, penaltiesCount: p }))}
                        className={`flex-1 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          settings.penaltiesCount === p
                            ? 'border-[#D4A017] bg-[#F2C94C]/25'
                            : 'border-black/15 dark:border-white/15'
                        }`}
                      >
                        {p} cobr.
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Sliders: Managers, Pool, Bench, Bots */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-4">
              <h2 className="font-display font-black text-lg">Mesa, Elenco & Bots</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Total de técnicos</span>
                    <span className="font-mono-num">{settings.maxManagers}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    value={settings.maxManagers}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSettings((s) => ({
                        ...s,
                        maxManagers: val,
                        botCount: Math.min(s.botCount, val - 1),
                      }));
                    }}
                    className="w-full accent-[#0B3B2E] dark:accent-[#F2C94C]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Bots de treino</span>
                    <span className="font-mono-num">{settings.botCount}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, settings.maxManagers - 1)}
                    value={settings.botCount}
                    onChange={(e) => setSettings((s) => ({ ...s, botCount: Number(e.target.value) }))}
                    className="w-full accent-[#0B3B2E] dark:accent-[#F2C94C]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Jogadores no pool por técnico</span>
                    <span className="font-mono-num">{settings.poolPerManager}</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={14}
                    value={settings.poolPerManager}
                    onChange={(e) => setSettings((s) => ({ ...s, poolPerManager: Number(e.target.value) }))}
                    className="w-full accent-[#0B3B2E] dark:accent-[#F2C94C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Banco de Reservas</label>
                  <div className="flex gap-2">
                    {([0, 2, 3] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, benchSize: b }))}
                        className={`flex-1 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          settings.benchSize === b
                            ? 'border-[#D4A017] bg-[#F2C94C]/25'
                            : 'border-black/15 dark:border-white/15'
                        }`}
                      >
                        {b === 0 ? 'Sem banco' : `+${b} res.`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {settings.botCount > 0 && (
                <div>
                  <label className="block text-xs font-bold mb-1.5">Personalidades dos Bots</label>
                  <div className="flex flex-wrap gap-1.5">
                    {BOT_PERSONALITIES.map((bp) => {
                      const active = settings.botPersonalities.includes(bp.id);
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() =>
                            setSettings((s) => {
                              const next = active
                                ? s.botPersonalities.filter((p) => p !== bp.id)
                                : [...s.botPersonalities, bp.id];
                              return {
                                ...s,
                                botPersonalities: next.length > 0 ? next : ['balanced'],
                              };
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                            active
                              ? 'border-[#D4A017] bg-[#F2C94C]/25'
                              : 'border-black/15 dark:border-white/15 opacity-60'
                          }`}
                          title={bp.description}
                        >
                          {bp.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Gameplay Enhancements Toggles */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-3">
              <h2 className="font-display font-black text-lg">Regras & Melhorias de Gameplay</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {(
                  [
                    ['isPublic', 'Sala pública (aparece na lista aberta)'],
                    ['hideOvr', 'OVR escondido ("no olho" até o fim)'],
                    ['allowHideBudget', 'Permitir técnicos esconderem o saldo'],
                    ['enableMysteryLots', 'Lotes Misteriosos com pistas'],
                    ['enableAuctionPowers', 'Poderes no leilão (Olheiro, Martelada, Fumaça)'],
                    ['enableTrades', 'Janela de Trocas (jogadores + R$)'],
                    ['enableMercado', 'Mercado pós-leilão (3 rodadas x 3 lotes)'],
                    ['enableMidTournamentMarket', 'Mercado no meio do torneio'],
                    ['enableEconomyUpgrades', 'Centro de Treinamento & Prêmios por jogo'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between p-3 rounded-xl border border-black/10 dark:border-white/10 cursor-pointer"
                  >
                    <span className="font-bold">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings[key])}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, [key]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#0B3B2E] dark:accent-[#F2C94C]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Sidebar Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 p-5 rounded-3xl bg-white dark:bg-[#0F211C] border-2 border-[#0B3B2E]/15 dark:border-[#F2C94C]/30 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-[#D4A017]" />
                <h3 className="font-display text-xl font-black">Sua sala</h3>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-black/8 dark:border-white/10">
                  <span className="opacity-70">Campeonato</span>
                  <span className="font-bold">{modeInfo.name}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-black/8 dark:border-white/10">
                  <span className="opacity-70">Elenco</span>
                  <span className="font-bold">
                    {settings.teamSize} tit. + {settings.benchSize} res.
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-black/8 dark:border-white/10">
                  <span className="opacity-70">Participantes</span>
                  <span className="font-bold">
                    {settings.maxManagers} ({settings.botCount} bots)
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-black/8 dark:border-white/10">
                  <span className="opacity-70">Lotes no leilão</span>
                  <span className="font-mono-num font-bold">~{estimatedLots} jogadores</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="opacity-70">Formação inicial</span>
                  <select
                    value={settings.startingFormationId}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, startingFormationId: e.target.value }))
                    }
                    className="font-bold bg-transparent border border-black/15 dark:border-white/15 rounded-lg px-2 py-0.5"
                  >
                    {formations.map((f) => (
                      <option key={f.id} value={f.id} className="text-black">
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-display font-black text-base shadow-lg hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Criando sala...' : 'Criar sala agora'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
