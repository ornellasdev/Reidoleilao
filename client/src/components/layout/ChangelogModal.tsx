import { Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ChangelogModal() {
  const { showChangelog, setShowChangelog } = useApp();
  if (!showChangelog) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-[#0F211C] border border-[#0B3B2E]/15 dark:border-white/15 rounded-2xl max-w-xl w-full shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#D4A017]" />
            <h2 className="font-display text-xl font-black">Novidades — Rei do Leilão v1.0</h2>
          </div>
          <button
            onClick={() => setShowChangelog(false)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <ul className="space-y-3 text-sm text-[#0B3B2E]/85 dark:text-[#F5F2EA]/85">
          <li className="p-3 rounded-xl bg-[#F2C94C]/15">
            <strong>Química & Banco de Reservas:</strong> Linhas visuais de conexão por clube/país no campo + fadiga em tempo real e substituições durante o jogo.
          </li>
          <li className="p-3 rounded-xl bg-black/4 dark:bg-white/5">
            <strong>Lotes Misteriosos, Poderes & 6 IAs:</strong> Olheiro Secreto, Martelada Rápida, Cortina de Fumaça e 6 personalidades de bots (Caçador, Sniper, Blefador, Muralha, Química, Estrategista).
          </li>
          <li className="p-3 rounded-xl bg-black/4 dark:bg-white/5">
            <strong>Economia Evoluída:</strong> Centro de Treinamento para investir sobra de R$, prêmios em dinheiro por vitória/clean sheet e Mercado de Meio de Torneio.
          </li>
          <li className="p-3 rounded-xl bg-black/4 dark:bg-white/5">
            <strong>Liga Ranqueada & Pênaltis Interativos:</strong> 7 patentes (Aspirante ao Rei do Leilão), histórico persistente e cobranças com barra de precisão e defesa no canto.
          </li>
        </ul>
      </div>
    </div>
  );
}
