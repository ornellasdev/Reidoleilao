import { useEffect, useRef, useState } from 'react';
import { ArrowRightLeft, Play, Trophy } from 'lucide-react';
import {
  getFormationsForTeamSize,
  POSTURES,
  sortStandings,
  type PenaltyZone,
  type Posture,
  type RoomState,
  type Tactics,
} from '@rei-do-leilao/shared';
import { ClubCrest } from '../../components/brand/ClubCrest';
import { LiveMatchPitch2D } from '../../components/pitch/LiveMatchPitch2D';
import { PenaltyShootoutModal } from '../../components/pitch/PenaltyShootoutModal';
import { soundEngine } from '../../audio/soundEngine';

export function ChampionshipView({
  room,
  myManagerId,
  onReadyMatch,
  onChangeSpeed,
  onLiveTactics,
  onLiveSub,
  onSubmitPenalty,
}: {
  room: RoomState;
  myManagerId: string;
  onReadyMatch: () => void;
  onChangeSpeed: (speed: 1 | 2 | 4) => void;
  onLiveTactics: (tactics: Partial<Tactics>) => void;
  onLiveSub: (outPlayerId: string, inPlayerId: string) => void;
  onSubmitPenalty: (role: 'shooter' | 'keeper', zone: PenaltyZone, timingScore?: number) => void;
}) {
  const tournament = room.tournament;
  const match = tournament?.matches[tournament.currentMatchIndex];
  const [subOutId, setSubOutId] = useState('');
  const [subInId, setSubInId] = useState('');
  const lastEventIdRef = useRef<string>('');

  useEffect(() => {
    const ev = match?.events[0];
    if (!ev || ev.id === lastEventIdRef.current) return;
    lastEventIdRef.current = ev.id;
    if (ev.type === 'goal') soundEngine.goal();
    else if (ev.type === 'kickoff' || ev.type === 'fulltime') soundEngine.whistle();
  }, [match?.events[0]?.id]);

  if (!tournament || !match) return null;

  const isHome = match.homeManagerId === myManagerId;
  const isAway = match.awayManagerId === myManagerId;
  const isParticipant = isHome || isAway;
  const myPlayers = isHome ? match.homePlayers : match.awayPlayers;
  const myBench = isHome ? match.homeBench : match.awayBench;
  const myTactics = isHome ? match.homeTactics : match.awayTactics;
  const formations = getFormationsForTeamSize(room.settings.teamSize);
  const standings = sortStandings(tournament.standings);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Sidebar: Bracket / Standings */}
      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#D4A017]" />
            <h3 className="font-display font-black text-base">Tabela & Jogos</h3>
          </div>

          {tournament.format !== 'mata_mata' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-black/10 dark:border-white/10 text-left opacity-65">
                    <th className="py-1.5">Time</th>
                    <th className="py-1.5 text-center">J</th>
                    <th className="py-1.5 text-center">SG</th>
                    <th className="py-1.5 text-right">P</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row, idx) => (
                    <tr key={row.managerId} className="border-b border-black/5 dark:border-white/5">
                      <td className="py-1.5 font-bold flex items-center gap-1.5">
                        <span className="opacity-50 w-3">{idx + 1}</span>
                        <ClubCrest clubId={row.clubId} size={18} />
                        <span className="truncate max-w-[110px]">{row.managerName}</span>
                      </td>
                      <td className="py-1.5 text-center font-mono-num">{row.played}</td>
                      <td className="py-1.5 text-center font-mono-num">{row.goalsFor - row.goalsAgainst}</td>
                      <td className="py-1.5 text-right font-mono-num font-black">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="space-y-1.5 pt-2">
            <div className="text-[11px] font-bold uppercase opacity-65">Confrontos</div>
            {tournament.matches.map((m, idx) => (
              <div
                key={m.id}
                className={`p-2 rounded-xl border text-xs flex items-center justify-between ${
                  idx === tournament.currentMatchIndex
                    ? 'border-[#D4A017] bg-[#F2C94C]/15 font-bold'
                    : 'border-black/10 dark:border-white/10 opacity-75'
                }`}
              >
                <span className="truncate max-w-[90px]">{m.homeName}</span>
                <span className="font-mono-num px-2">
                  {m.status === 'pre_game' ? 'vs' : `${m.homeScore} x ${m.awayScore}`}
                </span>
                <span className="truncate max-w-[90px] text-right">{m.awayName}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Match Area */}
      <div className="lg:col-span-8 space-y-5">
        {/* Scoreboard */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold opacity-70 mb-3">
            <span>{match.roundLabel}</span>
            <span className="font-mono-num">
              {match.status === 'pre_game'
                ? `PRÉ-JOGO · ${match.preGameSecondsLeft}s`
                : match.status === 'live'
                ? `AO VIVO · ${match.minute}'/${match.maxMinutes}'`
                : match.status === 'penalties'
                ? 'DECISÃO NOS PÊNALTIS'
                : 'ENCERRADO'}
            </span>
          </div>

          <div className="grid grid-cols-3 items-center gap-2 text-center">
            <div className="flex flex-col items-center gap-1">
              <ClubCrest clubId={match.homeClubId} size={44} />
              <div className="font-display font-black text-sm sm:text-base truncate max-w-full">
                {match.homeName}
              </div>
              <div className="text-[10px] opacity-65">
                OVR {room.settings.hideOvr ? '?' : match.homeChemistry.effectiveTeamOvr} · Química{' '}
                {match.homeChemistry.score}%
              </div>
            </div>

            <div>
              <div className="font-mono-num font-black text-4xl sm:text-5xl tracking-tight">
                {match.homeScore} <span className="opacity-30">:</span> {match.awayScore}
              </div>
              {match.status === 'live' && (
                <div className="mt-2 inline-flex gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/10">
                  {([1, 2, 4] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onChangeSpeed(sp)}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-bold cursor-pointer ${
                        match.speed === sp
                          ? 'bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E]'
                          : 'opacity-70'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col items-center gap-1">
              <ClubCrest clubId={match.awayClubId} size={44} />
              <div className="font-display font-black text-sm sm:text-base truncate max-w-full">
                {match.awayName}
              </div>
              <div className="text-[10px] opacity-65">
                OVR {room.settings.hideOvr ? '?' : match.awayChemistry.effectiveTeamOvr} · Química{' '}
                {match.awayChemistry.score}%
              </div>
            </div>
          </div>

          {match.status === 'pre_game' && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={onReadyMatch}
                disabled={match.readyManagerIds.includes(myManagerId)}
                className="px-6 py-3 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-extrabold text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                {match.readyManagerIds.includes(myManagerId) ? 'Aguardando início...' : 'Iniciar partida agora'}
              </button>
            </div>
          )}
        </div>

        {/* 2D Live Pitch */}
        {match.status !== 'pre_game' && <LiveMatchPitch2D match={match} />}

        {/* Live Tactics & Substitutions */}
        {match.status === 'live' && isParticipant && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-[#D4A017]/35 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
              Comandos ao vivo (suas decisões valem na hora)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex gap-2">
                <select
                  value={myTactics.formationId}
                  onChange={(e) => onLiveTactics({ formationId: e.target.value })}
                  className="px-2.5 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                >
                  {formations.map((f) => (
                    <option key={f.id} value={f.id} className="text-black">
                      Formação {f.name}
                    </option>
                  ))}
                </select>
                <select
                  value={myTactics.posture}
                  onChange={(e) => onLiveTactics({ posture: e.target.value as Posture })}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                >
                  {POSTURES.map((p) => (
                    <option key={p.id} value={p.id} className="text-black">
                      Postura: {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {myBench.length > 0 && (
                <div className="flex gap-1.5">
                  <select
                    value={subOutId || myPlayers[1]?.player.id || ''}
                    onChange={(e) => setSubOutId(e.target.value)}
                    className="flex-1 px-2 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                  >
                    {myPlayers
                      .filter((p) => !p.redCard)
                      .map((p) => (
                        <option key={p.player.id} value={p.player.id} className="text-black">
                          Sai: {p.player.name} ({Math.round(p.stamina)}%)
                        </option>
                      ))}
                  </select>
                  <select
                    value={subInId || myBench[0]?.player.id || ''}
                    onChange={(e) => setSubInId(e.target.value)}
                    className="flex-1 px-2 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs font-bold"
                  >
                    {myBench.map((b) => (
                      <option key={b.player.id} value={b.player.id} className="text-black">
                        Entra: {b.player.name} ({b.player.ovr})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const outId = subOutId || myPlayers[1]?.player.id;
                      const inId = subInId || myBench[0]?.player.id;
                      if (outId && inId) onLiveSub(outId, inId);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#0B3B2E] text-[#F2C94C] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Match Stats & Events */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-2.5 text-xs">
            <h4 className="font-display font-black text-sm">Estatísticas da Partida</h4>
            {(
              [
                ['Posse de bola', `${match.stats.homePossession}%`, `${match.stats.awayPossession}%`],
                ['Finalizações (no alvo)', `${match.stats.homeShots} (${match.stats.homeShotsOnTarget})`, `${match.stats.awayShots} (${match.stats.awayShotsOnTarget})`],
                ['Gols Esperados (xG)', match.stats.homeXg.toFixed(2), match.stats.awayXg.toFixed(2)],
                ['Escanteios', match.stats.homeCorners, match.stats.awayCorners],
                ['Faltas (Amarelos)', `${match.stats.homeFouls} (${match.stats.homeYellowCards})`, `${match.stats.awayFouls} (${match.stats.awayYellowCards})`],
              ] as const
            ).map(([label, h, a]) => (
              <div key={label} className="flex items-center justify-between py-1 border-b border-black/5 dark:border-white/5">
                <span className="font-mono-num font-bold w-14">{h}</span>
                <span className="opacity-70">{label}</span>
                <span className="font-mono-num font-bold w-14 text-right">{a}</span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#0F211C] border border-black/10 dark:border-white/10 space-y-2">
            <h4 className="font-display font-black text-sm">Lance a Lance</h4>
            <div className="max-h-52 overflow-y-auto space-y-1.5 text-xs">
              {match.events.length === 0 && <p className="opacity-60">Aguardando o apito inicial...</p>}
              {match.events.map((ev) => (
                <div
                  key={ev.id}
                  className={`p-2 rounded-xl ${
                    ev.type === 'goal'
                      ? 'bg-emerald-500/15 border border-emerald-500/40 font-bold'
                      : ev.type === 'red_card'
                      ? 'bg-rose-500/15'
                      : 'bg-black/4 dark:bg-white/5'
                  }`}
                >
                  <span className="font-mono-num font-black mr-1.5">{ev.minute}&apos;</span>
                  <span className="font-bold mr-1">{ev.title}:</span>
                  <span className="opacity-85">{ev.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Penalty Modal */}
      <PenaltyShootoutModal match={match} myManagerId={myManagerId} onSubmitAction={onSubmitPenalty} />
    </div>
  );
}
