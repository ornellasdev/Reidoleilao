import { X } from 'lucide-react';
import type { AuctionHistoryEntry } from '@rei-do-leilao/shared';
import { PlayerAvatar } from '../brand/PlayerAvatar';

export function AuctionHistoryDrawer({
  open,
  onClose,
  history,
}: {
  open: boolean;
  onClose: () => void;
  history: AuctionHistoryEntry[];
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-[#0F211C] h-full shadow-2xl flex flex-col border-l border-black/10 dark:border-white/10">
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-black">Histórico do Leilão</h2>
            <p className="text-xs opacity-70">{history.length} lotes finalizados</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {history.length === 0 && (
            <p className="text-sm opacity-60 text-center py-8">Nenhum lote finalizado ainda.</p>
          )}
          {history.map((item, i) => (
            <div
              key={`${item.player.id}-${i}`}
              className="flex items-center justify-between p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar player={item.player} size="sm" />
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">
                    {item.player.name}{' '}
                    {item.isMystery && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-600/20 text-purple-700 dark:text-purple-300">
                        Misterioso
                      </span>
                    )}
                  </div>
                  <div className="text-xs opacity-70 truncate">
                    {item.outcome === 'sold'
                      ? `${item.winnerName} arrematou`
                      : item.outcome === 'sobra'
                      ? `${item.winnerName} · Sobra do leilão`
                      : 'Sem lances'}
                  </div>
                </div>
              </div>
              <span
                className={`font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                  item.outcome === 'sold'
                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                    : item.outcome === 'sobra'
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                    : 'bg-black/10 dark:bg-white/10 opacity-60'
                }`}
              >
                {item.outcome === 'sold' ? `R$ ${item.price}` : item.outcome === 'sobra' ? 'Grátis' : 'Passou'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
