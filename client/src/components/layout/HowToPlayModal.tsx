import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function HowToPlayModal() {
  const { showHowToPlay, setShowHowToPlay } = useApp();

  useEffect(() => {
    if (!showHowToPlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHowToPlay(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHowToPlay]);

  if (!showHowToPlay) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-[#0F211C] border border-[#0B3B2E]/15 dark:border-white/15 rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-black">Como jogar — Rei do Leilão</h2>
          <button
            onClick={() => setShowHowToPlay(false)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[#0B3B2E]/85 dark:text-[#F5F2EA]/85">
          <div className="p-4 rounded-xl bg-[#F2C94C]/18 border border-[#D4A017]/30">
            <h3 className="font-display font-bold text-base mb-1">1. Orçamento e Reserva Mínima</h3>
            <p>
              Todo técnico começa com <strong>R$ 100</strong>. Você precisa reservar pelo menos{' '}
              <strong>R$ 1 para cada vaga vazia restante</strong> no elenco (titulares + banco). Com 5 vagas abertas,
              seu lance máximo inicial é R$ 96.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-black/4 dark:bg-white/5">
            <h3 className="font-display font-bold text-base mb-1">2. Leilão + Lotes Misteriosos & Poderes</h3>
            <p>
              Cada jogador entra em disputa com relógio de <strong>10 segundos</strong> (lances no fim estendem para 3s).
              Atalhos: <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-mono-num">1</kbd> (+1),{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-mono-num">2</kbd> (+5),{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-mono-num">3</kbd> (+10),{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-mono-num">T</kbd> (Tudo),{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-mono-num">P</kbd> (Passar).
              Nos modos completos, surgem <strong>Lotes Misteriosos</strong> com pistas e 3 poderes:{' '}
              <em>Olheiro Secreto</em>, <em>Martelada Rápida</em> e <em>Cortina de Fumaça</em>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-black/4 dark:bg-white/5">
            <h3 className="font-display font-bold text-base mb-1">3. Trocas, Mercado e Centro de Treinamento</h3>
            <p>
              Após o leilão, negocie trocas diretas (jogadores + R$), participe do <strong>Mercado</strong> (3 lotes
              simultâneos onde o vencedor dispensa um atleta) e use as sobras de caixa no{' '}
              <strong>Centro de Treinamento</strong> para evoluir OVR, preparo físico ou moral!
            </p>
          </div>

          <div className="p-4 rounded-xl bg-black/4 dark:bg-white/5">
            <h3 className="font-display font-bold text-base mb-1">4. Química de Elenco & Simulação 2D</h3>
            <p>
              Atletas do mesmo clube ou país conectados no campo criam <strong>Elos de Química</strong> (+OVR).
              Durante a partida em 2D, controle a postura tática, faça substituições com o banco de reservas, acompanhe
              bolas paradas e decida empates em pênaltis interativos!
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowHowToPlay(false)}
          className="mt-6 w-full py-3 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-bold cursor-pointer"
        >
          Entendi, bora pro leilão!
        </button>
      </div>
    </div>
  );
}
