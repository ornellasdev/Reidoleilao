import type {
  ManagerState,
  MatchState,
  RoomSettings,
  StandingRow,
  TournamentState,
} from '../types.js';
import { createMatchState } from './matchEngine.js';

function createInitialStandings(
  managers: ManagerState[],
  groupMap?: Record<string, 'A' | 'B'>
): StandingRow[] {
  return managers.map((m) => ({
    managerId: m.id,
    managerName: m.name,
    clubId: m.clubId,
    groupId: groupMap?.[m.id],
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    shootoutWins: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
  }));
}

function generateRoundRobinPairs(managers: ManagerState[]): Array<[ManagerState, ManagerState]> {
  const list = [...managers];
  if (list.length % 2 === 1) {
    // bye marker via null cast
    list.push(null as unknown as ManagerState);
  }
  const n = list.length;
  const pairs: Array<[ManagerState, ManagerState]> = [];
  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a && b) {
        pairs.push(round % 2 === 0 ? [a, b] : [b, a]);
      }
    }
    const fixed = list[0];
    const rest = list.slice(1);
    const last = rest.pop()!;
    list.splice(0, list.length, fixed, last, ...rest);
  }
  return pairs;
}

export function createTournamentState(
  managers: ManagerState[],
  settings: RoomSettings
): TournamentState {
  if (settings.format === 'mata_mata') {
    return createKnockoutTournament(managers, settings);
  }

  if (settings.format === 'grupos_mata_mata' && managers.length >= 4) {
    const groupA: ManagerState[] = [];
    const groupB: ManagerState[] = [];
    const groupMap: Record<string, 'A' | 'B'> = {};
    managers.forEach((m, idx) => {
      if (idx % 2 === 0) {
        groupA.push(m);
        groupMap[m.id] = 'A';
      } else {
        groupB.push(m);
        groupMap[m.id] = 'B';
      }
    });

    const pairsA = generateRoundRobinPairs(groupA).map((p, i) => ({ pair: p, groupId: 'A' as const, idx: i }));
    const pairsB = generateRoundRobinPairs(groupB).map((p, i) => ({ pair: p, groupId: 'B' as const, idx: i }));

    const interleaved: Array<{ pair: [ManagerState, ManagerState]; groupId: 'A' | 'B'; idx: number }> = [];
    const maxLen = Math.max(pairsA.length, pairsB.length);
    for (let i = 0; i < maxLen; i++) {
      if (pairsA[i]) interleaved.push(pairsA[i]);
      if (pairsB[i]) interleaved.push(pairsB[i]);
    }

    const matches = interleaved.map((item, idx) =>
      createMatchState({
        id: `grp-${idx + 1}`,
        roundLabel: `Grupo ${item.groupId} · Jogo ${idx + 1}`,
        home: item.pair[0],
        away: item.pair[1],
        settings,
        groupId: item.groupId,
      })
    );

    return {
      format: settings.format,
      stage: 'groups',
      currentMatchIndex: 0,
      matches,
      standings: createInitialStandings(managers, groupMap),
      championManagerId: null,
      midTournamentMarketDone: false,
      needsMidTournamentMarket: false,
    };
  }

  // Pontos corridos (if 2 managers, play Ida e Volta)
  let pairs = generateRoundRobinPairs(managers);
  if (managers.length === 2) {
    pairs = [...pairs, [managers[1], managers[0]]];
  }

  const matches = pairs.map((pair, idx) =>
    createMatchState({
      id: `lg-${idx + 1}`,
      roundLabel: `Rodada ${idx + 1}`,
      home: pair[0],
      away: pair[1],
      settings,
    })
  );

  return {
    format: 'pontos_corridos',
    stage: 'league',
    currentMatchIndex: 0,
    matches,
    standings: createInitialStandings(managers),
    championManagerId: null,
    midTournamentMarketDone: false,
    needsMidTournamentMarket: false,
  };
}

function createKnockoutTournament(
  managers: ManagerState[],
  settings: RoomSettings
): TournamentState {
  const n = managers.length;
  let stage: 'qf' | 'sf' | 'final' = 'final';
  if (n > 4) stage = 'qf';
  else if (n > 2) stage = 'sf';

  const matches: MatchState[] = [];
  if (n === 2) {
    matches.push(
      createMatchState({
        id: 'ko-final',
        roundLabel: 'Grande Final',
        home: managers[0],
        away: managers[1],
        settings,
        knockoutStage: 'final',
      })
    );
  } else if (n === 3 || n === 4) {
    const pairCount = Math.floor(n / 2);
    for (let i = 0; i < pairCount; i++) {
      matches.push(
        createMatchState({
          id: `ko-sf-${i + 1}`,
          roundLabel: `Semifinal ${i + 1}`,
          home: managers[i * 2],
          away: managers[i * 2 + 1],
          settings,
          knockoutStage: 'sf',
        })
      );
    }
  } else {
    // Up to 8 slots in QF (or top 8 seeded from managers)
    const contenders = managers.slice(0, Math.min(8, managers.length));
    const pairCount = Math.floor(contenders.length / 2);
    for (let i = 0; i < pairCount; i++) {
      matches.push(
        createMatchState({
          id: `ko-qf-${i + 1}`,
          roundLabel: `Quartas ${i + 1}`,
          home: contenders[i * 2],
          away: contenders[i * 2 + 1],
          settings,
          knockoutStage: 'qf',
        })
      );
    }
  }

  return {
    format: 'mata_mata',
    stage,
    currentMatchIndex: 0,
    matches,
    standings: createInitialStandings(managers),
    championManagerId: null,
    midTournamentMarketDone: false,
    needsMidTournamentMarket: false,
  };
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    return b.goalsFor - a.goalsFor;
  });
}

/**
 * Atualiza a tabela após o término de uma partida e cria a próxima fase se necessário.
 */
export function recordMatchCompletion(
  tournament: TournamentState,
  match: MatchState,
  managers: ManagerState[],
  settings: RoomSettings
): void {
  const homeRow = tournament.standings.find((s) => s.managerId === match.homeManagerId);
  const awayRow = tournament.standings.find((s) => s.managerId === match.awayManagerId);

  if (homeRow && awayRow) {
    homeRow.played++;
    awayRow.played++;
    homeRow.goalsFor += match.homeScore;
    homeRow.goalsAgainst += match.awayScore;
    awayRow.goalsFor += match.awayScore;
    awayRow.goalsAgainst += match.homeScore;

    if (match.isKingsLeague && match.decidedByPenalties && match.winnerManagerId) {
      if (match.winnerManagerId === homeRow.managerId) {
        homeRow.points += 2;
        homeRow.shootoutWins++;
        awayRow.points += 1;
      } else {
        awayRow.points += 2;
        awayRow.shootoutWins++;
        homeRow.points += 1;
      }
    } else if (match.homeScore > match.awayScore) {
      homeRow.wins++;
      homeRow.points += 3;
      awayRow.losses++;
    } else if (match.awayScore > match.homeScore) {
      awayRow.wins++;
      awayRow.points += 3;
      homeRow.losses++;
    } else {
      homeRow.draws++;
      awayRow.draws++;
      homeRow.points += 1;
      awayRow.points += 1;
    }
  }

  // Advance index
  const nextIdx = tournament.currentMatchIndex + 1;

  // Check Mid-Tournament Market trigger at halfway point (when enabled)
  if (
    settings.enableMidTournamentMarket &&
    !tournament.midTournamentMarketDone &&
    tournament.matches.length >= 2 &&
    nextIdx === Math.floor(tournament.matches.length / 2) &&
    (tournament.stage === 'league' || tournament.stage === 'groups')
  ) {
    tournament.needsMidTournamentMarket = true;
  }

  if (nextIdx < tournament.matches.length) {
    tournament.currentMatchIndex = nextIdx;
    return;
  }

  // All matches in current stage are done!
  if (tournament.stage === 'league') {
    const sorted = sortStandings(tournament.standings);
    tournament.stage = 'completed';
    tournament.championManagerId = sorted[0]?.managerId || null;
    return;
  }

  if (tournament.stage === 'groups') {
    const groupA = sortStandings(tournament.standings.filter((s) => s.groupId === 'A'));
    const groupB = sortStandings(tournament.standings.filter((s) => s.groupId === 'B'));
    const topA = groupA.slice(0, 2).map((r) => managers.find((m) => m.id === r.managerId)!).filter(Boolean);
    const topB = groupB.slice(0, 2).map((r) => managers.find((m) => m.id === r.managerId)!).filter(Boolean);

    if (settings.enableMidTournamentMarket && !tournament.midTournamentMarketDone) {
      tournament.needsMidTournamentMarket = true;
    }

    if (topA.length >= 2 && topB.length >= 2) {
      tournament.stage = 'sf';
      const sf1 = createMatchState({
        id: `ko-sf-${tournament.matches.length + 1}`,
        roundLabel: 'Semifinal 1',
        home: topA[0],
        away: topB[1],
        settings,
        knockoutStage: 'sf',
      });
      const sf2 = createMatchState({
        id: `ko-sf-${tournament.matches.length + 2}`,
        roundLabel: 'Semifinal 2',
        home: topB[0],
        away: topA[1],
        settings,
        knockoutStage: 'sf',
      });
      tournament.matches.push(sf1, sf2);
      tournament.currentMatchIndex = nextIdx;
    } else if (topA[0] && topB[0]) {
      tournament.stage = 'final';
      tournament.matches.push(
        createMatchState({
          id: `ko-final-${tournament.matches.length + 1}`,
          roundLabel: 'Grande Final',
          home: topA[0],
          away: topB[0],
          settings,
          knockoutStage: 'final',
        })
      );
      tournament.currentMatchIndex = nextIdx;
    }
    return;
  }

  // Knockout progression
  const stageMatches = tournament.matches.filter((m) => m.knockoutStage === tournament.stage);
  const winners = stageMatches
    .map((m) => managers.find((mgr) => mgr.id === m.winnerManagerId))
    .filter((m): m is ManagerState => Boolean(m));

  // Handle odd 3-team SF bye if applicable
  if (tournament.stage === 'sf' && winners.length === 1 && managers.length === 3) {
    const playedIds = new Set(stageMatches.flatMap((m) => [m.homeManagerId, m.awayManagerId]));
    const byeMgr = managers.find((m) => !playedIds.has(m.id));
    if (byeMgr) winners.push(byeMgr);
  }

  if (tournament.stage === 'final' || winners.length <= 1) {
    tournament.stage = 'completed';
    tournament.championManagerId = winners[0]?.id || null;
    return;
  }

  const nextStage: 'sf' | 'final' = winners.length > 2 ? 'sf' : 'final';
  if (settings.enableMidTournamentMarket && !tournament.midTournamentMarketDone) {
    tournament.needsMidTournamentMarket = true;
  }

  tournament.stage = nextStage;
  for (let i = 0; i + 1 < winners.length; i += 2) {
    tournament.matches.push(
      createMatchState({
        id: `ko-${nextStage}-${tournament.matches.length + 1}`,
        roundLabel: nextStage === 'final' ? 'Grande Final' : `Semifinal ${i / 2 + 1}`,
        home: winners[i],
        away: winners[i + 1],
        settings,
        knockoutStage: nextStage,
      })
    );
  }
  tournament.currentMatchIndex = nextIdx;
}

export function getTournamentTopScorers(tournament: TournamentState) {
  const map = new Map<
    string,
    { playerId: string; playerName: string; clubId: string; managerName: string; goals: number; assists: number }
  >();

  for (const m of tournament.matches) {
    const collect = (players: MatchState['homePlayers'], mgrName: string) => {
      for (const p of players) {
        if (p.goals === 0 && p.assists === 0) continue;
        const cur = map.get(p.player.id) || {
          playerId: p.player.id,
          playerName: p.player.name,
          clubId: p.player.clubId,
          managerName: mgrName,
          goals: 0,
          assists: 0,
        };
        cur.goals += p.goals;
        cur.assists += p.assists;
        map.set(p.player.id, cur);
      }
    };
    collect(m.homePlayers, m.homeName);
    collect(m.awayPlayers, m.awayName);
  }

  const list = Array.from(map.values());
  return {
    byGoals: [...list].sort((a, b) => b.goals - a.goals || b.assists - a.assists),
    byAssists: [...list].sort((a, b) => b.assists - a.assists || b.goals - a.goals),
  };
}
