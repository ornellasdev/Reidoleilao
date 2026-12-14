import type { RoomPhase, RoomSettings } from '@rei-do-leilao/shared';

export function PhaseStepper({
  phase,
  settings,
}: {
  phase: RoomPhase;
  settings: RoomSettings;
}) {
  const steps: Array<{ id: RoomPhase; label: string }> = [
    { id: 'lobby', label: 'Saguão' },
    { id: 'auction', label: 'Leilão' },
    ...(settings.enableTrades ? [{ id: 'trade' as RoomPhase, label: 'Trocas' }] : []),
    ...(settings.enableMercado ? [{ id: 'market' as RoomPhase, label: 'Mercado' }] : []),
    { id: 'lineup', label: 'Escalação' },
    { id: 'championship', label: 'Campeonato' },
    { id: 'results', label: 'Resultado' },
  ];

  const currentIdx = steps.findIndex((s) => s.id === phase);

  return (
    <div className="w-full bg-white/80 dark:bg-[#0D1E19]/80 border-b border-[#0B3B2E]/10 dark:border-white/10 py-2.5 px-4">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-1 overflow-x-auto">
        {steps.map((step, idx) => {
          const isDone = idx < currentIdx;
          const isActive = idx === currentIdx;
          return (
            <div key={step.id} className="flex items-center gap-1.5 shrink-0">
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition ${
                  isActive
                    ? 'bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] shadow-sm'
                    : isDone
                    ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300'
                    : 'text-[#0B3B2E]/50 dark:text-white/45'
                }`}
              >
                <span className="font-mono-num">{idx + 1}.</span>
                <span>{step.label}</span>
              </div>
              {idx < steps.length - 1 && (
                <span className="text-[#0B3B2E]/25 dark:text-white/20 text-xs">→</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
