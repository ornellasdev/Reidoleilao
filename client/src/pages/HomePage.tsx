import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  ChevronDown,
  Crown,
  Lock,
  Radio,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GAME_MODES, type GameMode, type PublicRoomSummary } from '@rei-do-leilao/shared';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Header } from '../components/layout/Header';
import { RoyalBanknoteArt } from '../components/brand/RoyalBanknoteArt';

const FAQ_ITEMS = [
  {
    q: 'Como funciona a regra dos R$ 100 e da reserva mínima?',
    a: 'Todos os técnicos começam com R$ 100. Para evitar gastar tudo em um único craque e ficar sem time, o sistema reserva automaticamente R$ 1 por vaga restante no seu elenco.',
  },
  {
    q: 'O que o Rei do Leilão traz de novo em relação ao formato clássico?',
    a: 'Você pode jogar no modo Clássico ou Completo com: Química de Elenco (elos por clube/país), Banco de Reservas com fadiga e substituições, Lotes Misteriosos, Poderes de Mesa, Centro de Treinamento para sobra de caixa, Mercado no meio do torneio e Liga Ranqueada.',
  },
  {
    q: 'Preciso criar conta para jogar?',
    a: 'Não! Você pode criar salas contra bots ou jogar com amigos como visitante. A conta só é necessária para salvar seu histórico e subir nas 7 patentes da Liga Ranqueada.',
  },
  {
    q: 'Como funciona a Kings League 7x7?',
    a: 'São partidas de 40 minutos começando 1x1 com entrada de +1 atleta por minuto até completar 7x7, gols dobrados nos últimos minutos e decisão automática em shootout.',
  },
];

export function HomePage() {
  const { user, guestName, setGuestName, activeSession, setActiveSession } = useApp();
  const navigate = useNavigate();

  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [onlineCount, setOnlineCount] = useState(1);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [creatingBotMode, setCreatingBotMode] = useState<GameMode | null>(null);

  useEffect(() => {
    const load = () => {
      api
        .listRooms()
        .then((res) => {
          setPublicRooms(res.rooms);
          setOnlineCount(res.onlineCount);
        })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 8000);
    return () => clearInterval(id);
  }, []);

  const handleQuickBotRoom = async (mode: GameMode) => {
    setCreatingBotMode(mode);
    try {
      const hostName = user?.username || guestName || 'Olheiro';
      const res = await api.createRoom({
        hostName,
        hostClubId: user?.clubId,
        settings: {
          mode,
          teamSize: mode === 'kings_league' ? 7 : 5,
          format: 'mata_mata',
          maxManagers: 4,
          botCount: 3,
          isPublic: false,
          preset: 'completo',
        },
      });
      setActiveSession({ code: res.code, managerId: res.managerId });
      navigate(`/sala/${res.code}`);
    } catch {
      setCreatingBotMode(null);
    }
  };

  const handleJoinWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    try {
      const code = joinCode.trim().toUpperCase();
      const res = await api.joinRoom(code, {
        name: user?.username || guestName || 'Visitante',
        clubId: user?.clubId,
      });
      setActiveSession({ code, managerId: res.managerId, isSpectator: res.isSpectator });
      setShowCodeModal(false);
      navigate(`/sala/${code}`);
    } catch (err) {
      setJoinError((err as Error).message);
    }
  };

  const handleJoinPublic = async (code: string) => {
    try {
      const res = await api.joinRoom(code, {
        name: user?.username || guestName || 'Visitante',
        clubId: user?.clubId,
      });
      setActiveSession({ code, managerId: res.managerId, isSpectator: res.isSpectator });
      navigate(`/sala/${code}`);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      {/* Session Resume Banner */}
      {activeSession && (
        <div className="bg-[#0B3B2E] text-[#F5F2EA] px-4 py-2.5 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm">
          <span>
            Você estava na sala <strong className="font-mono-num text-[#F2C94C]">{activeSession.code}</strong>.
          </span>
          <button
            type="button"
            onClick={() => navigate(`/sala/${activeSession.code}`)}
            className="px-3 py-1 rounded-lg bg-[#F2C94C] text-[#0B3B2E] font-extrabold cursor-pointer"
          >
            → Voltar para a sala
          </button>
          <button
            type="button"
            onClick={() => setActiveSession(null)}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Dispensar
          </button>
        </div>
      )}

      {/* Hero Section */}
      <section className="royal-waves-bg border-b border-[#0B3B2E]/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B3B2E] text-[#F2C94C] text-xs font-extrabold tracking-wide">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Leilão online · {onlineCount} na arena agora
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.03] text-[#0B3B2E] dark:text-[#F5F2EA]">
              R$ 100 na mão.
              <br />
              <span className="underline decoration-[#0B3B2E]/35 dark:decoration-[#F2C94C]/60">
                Seu time no comando.
              </span>
            </h1>

            <p className="text-sm sm:text-base max-w-xl font-medium text-[#0B3B2E]/85 dark:text-[#F5F2EA]/80">
              Dê lances em tempo real, use poderes estratégicos, conecte química de elenco e dispute a taça em
              simulação 2D ao vivo contra bots inteligentes ou amigos.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/sala')}
                className="px-5 py-3.5 rounded-2xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-display font-black text-sm flex items-center gap-2 shadow-lg hover:scale-[1.02] transition cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                Criar sala
              </button>

              <a
                href="#salas-abertas"
                className="px-5 py-3.5 rounded-2xl bg-white/85 dark:bg-white/10 border border-[#0B3B2E]/20 dark:border-white/20 font-bold text-sm flex items-center gap-2 hover:bg-white dark:hover:bg-white/20 transition"
              >
                <span>→ Entrar numa sala aberta</span>
                <span className="px-2 py-0.5 rounded-full bg-[#0B3B2E] text-[#F2C94C] font-mono-num text-xs">
                  {publicRooms.length}
                </span>
              </a>

              <button
                type="button"
                onClick={() => setShowCodeModal(true)}
                className="px-5 py-3.5 rounded-2xl bg-white/70 dark:bg-white/10 border border-[#0B3B2E]/20 dark:border-white/20 font-bold text-sm flex items-center gap-2 hover:bg-white dark:hover:bg-white/20 transition cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Entrar com código
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <RoyalBanknoteArt className="w-full max-w-[390px]" />
          </div>
        </div>
      </section>

      {/* Ranked Banner */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 -mt-5 relative z-10">
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0B3B2E] text-[#F5F2EA] border border-[#F2C94C]/40 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#F2C94C]/20 flex items-center justify-center text-[#F2C94C]">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="font-display font-black text-base sm:text-lg">
                Liga Ranqueada: 1x1 e Copa contra técnicos do seu nível
              </div>
              <div className="text-xs opacity-80">
                7 patentes exclusivas (Aspirante até Rei do Leilão) · MMR persistente
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/rank')}
            className="px-5 py-2.5 rounded-xl bg-[#F2C94C] text-[#0B3B2E] font-display font-black text-sm hover:brightness-105 cursor-pointer flex items-center gap-1.5"
          >
            Jogar ranqueada <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3-Step Strip */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              title: 'Dê o lance',
              desc: 'Controle seus R$ 100 com reserva mínima automática, use poderes e dispute lotes misteriosos.',
            },
            {
              step: '02',
              title: 'Monte o time',
              desc: 'Negocie trocas, ataque o Mercado, conecte elos de química e treine seus atletas no CT.',
            },
            {
              step: '03',
              title: 'Dispute a taça',
              desc: 'Simulação 2D ao vivo com postura tática, substituições do banco e pênaltis interativos.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-5 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 flex items-start gap-4"
            >
              <span className="font-display font-black text-2xl text-[#D4A017]">{item.step}</span>
              <div>
                <h3 className="font-display font-black text-base">{item.title}</h3>
                <p className="text-xs opacity-75 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Game Modes */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-12 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-black">Escolha o campeonato e crie sua sala</h2>
            <p className="text-xs sm:text-sm opacity-75">
              6 campeonatos completos com elencos reais, lendas históricas e regras oficiais da Kings League.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {GAME_MODES.map((m) => (
            <div
              key={m.id}
              className="p-5 rounded-3xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-black">{m.name}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F2C94C]/25 text-[11px] font-extrabold">
                    {m.badge}
                  </span>
                </div>
                <p className="text-xs opacity-75 leading-relaxed">{m.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {m.featuredNames.map((fn) => (
                    <span
                      key={fn}
                      className="px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 text-[11px] font-bold"
                    >
                      {fn}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/sala?mode=${m.id}`)}
                  className="py-2 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] text-xs font-extrabold cursor-pointer"
                >
                  Criar sala
                </button>
                <a
                  href="#salas-abertas"
                  className="py-2 rounded-xl border border-black/15 dark:border-white/15 text-xs font-bold text-center hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Salas
                </a>
                <button
                  type="button"
                  disabled={creatingBotMode === m.id}
                  onClick={() => handleQuickBotRoom(m.id)}
                  className="py-2 rounded-xl bg-black/6 dark:bg-white/10 hover:bg-black/12 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" />
                  {creatingBotMode === m.id ? '...' : 'vs Bots'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Open Rooms Feed */}
      <section id="salas-abertas" className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-12 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-black flex items-center gap-2">
            <Users className="w-6 h-6 text-[#D4A017]" />
            Salas abertas agora
          </h2>
          <span className="text-xs font-bold opacity-70">{publicRooms.length} salas públicas</span>
        </div>

        {publicRooms.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-[#0F211C] border border-dashed border-black/15 dark:border-white/15 text-center space-y-2">
            <p className="text-sm font-bold opacity-75">Nenhuma sala pública aberta no momento.</p>
            <button
              type="button"
              onClick={() => navigate('/sala?public=1')}
              className="px-4 py-2 rounded-xl bg-[#0B3B2E] text-[#F2C94C] text-xs font-extrabold cursor-pointer"
            >
              Abrir a primeira sala pública
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicRooms.map((r) => (
              <div
                key={r.code}
                className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-display font-black text-sm truncate">
                    {r.mode.toUpperCase()} · {r.teamSize}x{r.teamSize}
                  </div>
                  <div className="text-xs opacity-70 truncate">
                    Anfitrião: {r.hostName} · {r.currentPlayers}/{r.maxManagers} vagas
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleJoinPublic(r.code)}
                  className="px-3.5 py-2 rounded-xl bg-[#0B3B2E] text-[#F2C94C] text-xs font-extrabold cursor-pointer shrink-0"
                >
                  {r.phase === 'lobby' ? 'Entrar' : 'Assistir'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-4xl mx-auto w-full px-4 sm:px-6 pb-16 space-y-3">
        <h2 className="font-display text-2xl font-black text-center mb-4 flex items-center justify-center gap-2">
          <Sparkles className="w-5 h-5 text-[#D4A017]" />
          Perguntas Frequentes
        </h2>
        {FAQ_ITEMS.map((item, idx) => (
          <div
            key={item.q}
            className="rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
              className="w-full p-4 text-left font-bold text-sm flex items-center justify-between cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
              />
            </button>
            {openFaq === idx && (
              <div className="px-4 pb-4 text-xs opacity-80 leading-relaxed">{item.a}</div>
            )}
          </div>
        ))}
      </section>

      <footer className="mt-auto border-t border-black/10 dark:border-white/10 py-6 px-4 text-center text-xs opacity-70">
        Rei do Leilão · Leilão tático de futebol em tempo real · Todos os direitos reservados
      </footer>

      {/* Enter with Code Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0F211C] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-black/10 dark:border-white/15 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-black">Entrar com código</h3>
              <button onClick={() => setShowCodeModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleJoinWithCode} className="space-y-3">
              {!user && (
                <div>
                  <label className="block text-xs font-bold mb-1">Seu apelido</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold mb-1">Código da sala (6 letras)</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="EX: K7P9WQ"
                  className="w-full px-3 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-base font-mono-num font-black tracking-widest uppercase"
                />
              </div>
              {joinError && <p className="text-xs font-bold text-rose-600">{joinError}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#0B3B2E] text-[#F2C94C] font-extrabold text-sm cursor-pointer"
              >
                Entrar na sala
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
