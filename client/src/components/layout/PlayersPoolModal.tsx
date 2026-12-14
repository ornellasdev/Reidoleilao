import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { getPlayersByMode, type GameMode, type Sector } from '@rei-do-leilao/shared';
import { PlayerAvatar } from '../brand/PlayerAvatar';

export function PlayersPoolModal({
  open,
  onClose,
  mode,
  hideOvr,
}: {
  open: boolean;
  onClose: () => void;
  mode: GameMode;
  hideOvr?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState<Sector | 'ALL'>('ALL');

  if (!open) return null;

  const players = getPlayersByMode(mode).filter((p) => {
    if (sectorFilter !== 'ALL' && p.sector !== sectorFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.clubName.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-[#0F211C] border border-[#0B3B2E]/15 dark:border-white/15 rounded-2xl max-w-3xl w-full max-h-[86vh] flex flex-col shadow-2xl">
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-black">Elenco do Campeonato</h2>
            <p className="text-xs opacity-70">{players.length} atletas disponíveis no catálogo</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex flex-wrap gap-2 border-b border-black/10 dark:border-white/10">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar jogador, clube ou país..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm"
            />
          </div>
          {(['ALL', 'GOL', 'DEFENSOR', 'MEIO-CAMPISTA', 'ATACANTE'] as const).map((sec) => (
            <button
              key={sec}
              onClick={() => setSectorFilter(sec)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                sectorFilter === sec
                  ? 'bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E]'
                  : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              {sec === 'ALL' ? 'Todos' : sec}
            </button>
          ))}
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {players.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between p-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar player={p} size="sm" hideOvr={hideOvr} />
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{p.name}</div>
                  <div className="text-xs opacity-70 truncate">
                    {p.primaryPos} · {p.clubName} · {p.nationality}
                  </div>
                </div>
              </div>
              {!hideOvr && (
                <span className="font-mono-num font-extrabold text-sm px-2 py-0.5 rounded-lg bg-[#F2C94C]/25">
                  {p.ovr}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
