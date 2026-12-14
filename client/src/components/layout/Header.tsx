import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  History,
  LogIn,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RoomState } from '@rei-do-leilao/shared';
import { useApp } from '../../context/AppContext';
import { CrownGavelLogo } from '../brand/CrownGavelLogo';
import { RankBadge } from '../brand/RankBadge';

export function Header({
  room,
  onOpenHistory,
  onOpenPool,
  onLeaveRoom,
}: {
  room?: RoomState | null;
  onOpenHistory?: () => void;
  onOpenPool?: () => void;
  onLeaveRoom?: () => void;
}) {
  const {
    user,
    darkMode,
    toggleDarkMode,
    muted,
    toggleMute,
    streamMode,
    toggleStreamMode,
    setShowHowToPlay,
    setShowChangelog,
    setShowAuthModal,
    logout,
  } = useApp();
  const navigate = useNavigate();
  const [revealCode, setRevealCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = () => {
    if (!room) return;
    navigator.clipboard.writeText(`${window.location.origin}/sala/${room.code}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#0B3B2E]/10 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#0D1E19]/95">
      {/* Top Promo / Brand Strip */}
      <div className="bg-[#0B1713] text-[#F5F2EA] text-xs py-1.5 px-4 flex items-center justify-center gap-3">
        <span className="font-medium tracking-wide">
          Rei do Leilão · Arena Oficial de Leilões Táticos
        </span>
        <Link
          to="/rank"
          className="px-2.5 py-0.5 rounded-full bg-[#F2C94C] text-[#0B3B2E] font-bold hover:brightness-105 transition"
        >
          Liga Ranqueada
        </Link>
      </div>

      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <CrownGavelLogo className="w-8 h-8 sm:w-9 sm:h-9 transition-transform group-hover:scale-105" />
            <div className="leading-none">
              <span className="font-display font-black text-base sm:text-xl tracking-tight text-[#0B3B2E] dark:text-[#F5F2EA]">
                Rei do <span className="text-[#D4A017] dark:text-[#F2C94C]">Leilão</span>
              </span>
            </div>
          </Link>

          <button
            onClick={() => setShowChangelog(true)}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2C94C]/25 border border-[#D4A017]/40 text-[#0B3B2E] dark:text-[#F2C94C] text-xs font-extrabold tracking-wide hover:bg-[#F2C94C]/40 transition cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            NOVIDADES
          </button>

          {room && (
            <div className="flex items-center gap-1 pl-1.5 border-l border-[#0B3B2E]/15 dark:border-white/15 shrink-0">
              <span className="px-2 py-1 rounded-lg bg-[#0B3B2E]/8 dark:bg-white/10 font-mono-num font-bold text-xs">
                {streamMode && !revealCode ? '••••••' : room.code}
              </span>
              {streamMode && (
                <button
                  onClick={() => setRevealCode((v) => !v)}
                  title={revealCode ? 'Ocultar código' : 'Mostrar código'}
                  className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  {revealCode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                onClick={handleCopyInvite}
                title="Copiar convite"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0B3B2E]/8 hover:bg-[#0B3B2E]/15 dark:bg-white/10 dark:hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copied ? 'Copiado!' : 'Convite'}</span>
              </button>
            </div>
          )}
        </div>

        <nav className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-end">
          {room && onOpenHistory && (
            <button
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              title="Histórico do leilão"
            >
              <History className="w-4 h-4" />
              <span className="hidden lg:inline">Histórico</span>
            </button>
          )}
          {room && onOpenPool && (
            <button
              onClick={onOpenPool}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              title="Jogadores disponíveis"
            >
              <Users className="w-4 h-4" />
              <span className="hidden lg:inline">Jogadores</span>
            </button>
          )}

          <button
            onClick={toggleStreamMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              streamMode
                ? 'bg-purple-600 text-white'
                : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
            title="Modo stream (oculta código da sala)"
          >
            <Video className="w-4 h-4" />
            <span className="hidden md:inline">Modo stream</span>
          </button>

          <button
            onClick={() => setShowHowToPlay(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            title="Como jogar"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden md:inline">Como jogar</span>
          </button>

          <button
            onClick={toggleMute}
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            title={muted ? 'Ativar som' : 'Desligar o som'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            title={darkMode ? 'Usar tema claro' : 'Usar tema escuro'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#F2C94C]" /> : <Moon className="w-4 h-4" />}
          </button>

          {!room && (
            <button
              onClick={() => navigate('/rank')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B3B2E]/8 dark:bg-white/10 text-xs font-bold hover:bg-[#0B3B2E]/15 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#D4A017]" />
              Ranking
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-1.5 pl-1">
              <button
                onClick={() => navigate('/rank')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0B3B2E]/8 dark:bg-white/10 text-xs font-bold hover:bg-[#0B3B2E]/15 cursor-pointer"
              >
                <RankBadge tierId={user.ranked.tier} size="sm" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.username}</span>
              </button>
              {!room && (
                <button
                  onClick={logout}
                  title="Sair da conta"
                  className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-600 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B3B2E] text-white dark:bg-[#F2C94C] dark:text-[#0B3B2E] text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Entrar
            </button>
          )}

          {room && onLeaveRoom && (
            <button
              onClick={onLeaveRoom}
              className="ml-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
            >
              Sair
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
