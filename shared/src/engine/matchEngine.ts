import { getFormationById, POSTURES } from '../constants.js';
import type {
  ManagerState,
  MatchEvent,
  MatchPlayerState,
  MatchState,
  PenaltyKickRecord,
  PenaltyState,
  PenaltyZone,
  RoomSettings,
  SquadPlayer,
  Tactics,
} from '../types.js';
import { calculateChemistry, getPositionFitFactor } from './chemistry.js';

function makeEventId(prefix: string, minute: number): string {
  return `${prefix}-${minute}-${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildMatchPlayers(
  manager: ManagerState,
  settings: RoomSettings,
  side: 'home' | 'away'
): { players: MatchPlayerState[]; bench: SquadPlayer[] } {
  const formation = getFormationById(manager.tactics.formationId, settings.teamSize);
  const starters: MatchPlayerState[] = [];
  const usedIds = new Set<string>();

  for (const slot of formation.slots) {
    let sp = manager.squad.find((s) => s.slotIndex === slot.index && !usedIds.has(s.player.id));
    if (!sp) {
      sp = manager.squad.find((s) => !usedIds.has(s.player.id));
    }
    if (!sp) continue;
    usedIds.add(sp.player.id);

    const factor = getPositionFitFactor(sp.player, slot.role, slot.sector, settings.teamSize);
    const effectiveOvr = Math.round((sp.player.ovr + sp.ovrBonus) * factor);
    const homeX = side === 'home' ? slot.x * 0.52 : 100 - slot.x * 0.52;
    const homeY = slot.y;

    starters.push({
      player: sp.player,
      slotIndex: slot.index,
      role: slot.role,
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      stamina: 100,
      yellowCards: 0,
      redCard: false,
      goals: 0,
      assists: 0,
      saves: 0,
      rating: 6.5,
      effectiveOvr,
    });
  }

  const bench = manager.squad.filter((s) => !usedIds.has(s.player.id));
  return { players: starters, bench };
}

export function createMatchState(params: {
  id: string;
  roundLabel: string;
  home: ManagerState;
  away: ManagerState;
  settings: RoomSettings;
  groupId?: 'A' | 'B';
  knockoutStage?: 'qf' | 'sf' | 'final';
}): MatchState {
  const { id, roundLabel, home, away, settings, groupId, knockoutStage } = params;
  const isKingsLeague = settings.mode === 'kings_league';
  const maxMinutes = isKingsLeague ? 40 : 90;

  const homeBuilt = buildMatchPlayers(home, settings, 'home');
  const awayBuilt = buildMatchPlayers(away, settings, 'away');

  const homeChem = calculateChemistry(home.squad, home.tactics, settings.teamSize, home.moralBoost);
  const awayChem = calculateChemistry(away.squad, away.tactics, settings.teamSize, away.moralBoost);

  return {
    id,
    roundLabel,
    groupId,
    knockoutStage,
    homeManagerId: home.id,
    awayManagerId: away.id,
    homeName: home.name,
    awayName: away.name,
    homeClubId: home.clubId,
    awayClubId: away.clubId,
    homeScore: 0,
    awayScore: 0,
    minute: 0,
    maxMinutes,
    isKingsLeague,
    doubleGoalsActive: false,
    activeOutfieldCount: isKingsLeague ? 1 : settings.teamSize - 1,
    status: 'pre_game',
    speed: 2,
    readyManagerIds: [],
    preGameSecondsLeft: 30,
    homePlayers: homeBuilt.players,
    awayPlayers: awayBuilt.players,
    homeBench: homeBuilt.bench,
    awayBench: awayBuilt.bench,
    homeTactics: { ...home.tactics },
    awayTactics: { ...away.tactics },
    homeChemistry: homeChem,
    awayChemistry: awayChem,
    ballX: 50,
    ballY: 50,
    ballOwnerSide: 'home',
    events: [],
    stats: {
      homePossession: 50,
      awayPossession: 50,
      homeShots: 0,
      awayShots: 0,
      homeShotsOnTarget: 0,
      awayShotsOnTarget: 0,
      homeXg: 0,
      awayXg: 0,
      homeCorners: 0,
      awayCorners: 0,
      homeFouls: 0,
      awayFouls: 0,
      homeYellowCards: 0,
      awayYellowCards: 0,
      homeRedCards: 0,
      awayRedCards: 0,
    },
    winnerManagerId: null,
    decidedByPenalties: false,
  };
}

function getActivePlayers(players: MatchPlayerState[], isKingsLeague: boolean, activeOutfield: number): MatchPlayerState[] {
  const nonRed = players.filter((p) => !p.redCard);
  if (!isKingsLeague) return nonRed;
  const gk = nonRed.find((p) => p.role === 'GOL');
  const outfield = nonRed.filter((p) => p.role !== 'GOL').slice(0, activeOutfield);
  return gk ? [gk, ...outfield] : outfield;
}

function pickWeightedPlayer(players: MatchPlayerState[], mode: 'scorer' | 'assister' | 'defender'): MatchPlayerState {
  const pool = players.filter((p) => !p.redCard && (mode === 'defender' || p.role !== 'GOL'));
  const candidates = pool.length > 0 ? pool : players.filter((p) => !p.redCard);
  if (candidates.length === 0) return players[0];

  const weights = candidates.map((p) => {
    const attr = p.player.attributes;
    const base =
      mode === 'scorer'
        ? attr.finalizacao * 1.5 + (p.player.sector === 'ATACANTE' ? 35 : p.player.sector === 'MEIO-CAMPISTA' ? 16 : 4)
        : mode === 'assister'
        ? attr.passe * 1.4 + attr.drible * 0.8 + (p.player.sector === 'MEIO-CAMPISTA' ? 28 : 12)
        : attr.defesa * 1.5 + attr.fisico * 0.6;
    return Math.max(5, base);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[0];
}

function updatePositionsAndBall(match: MatchState, attackSide: 'home' | 'away'): void {
  const shiftX = attackSide === 'home' ? 14 : -14;
  match.ballOwnerSide = attackSide;
  match.ballX = clamp(
    attackSide === 'home' ? 56 + Math.random() * 34 : 10 + Math.random() * 34,
    6,
    94
  );
  match.ballY = clamp(18 + Math.random() * 64, 10, 90);

  const moveTeam = (players: MatchPlayerState[], isHome: boolean) => {
    for (const p of players) {
      if (p.redCard) continue;
      if (p.role === 'GOL') {
        p.x = isHome ? 6 + Math.random() * 4 : 94 - Math.random() * 4;
        p.y = clamp(50 + (match.ballY - 50) * 0.28, 36, 64);
        continue;
      }
      const targetX = clamp(p.homeX + shiftX + (Math.random() - 0.5) * 10, 14, 86);
      const targetY = clamp(p.homeY + (match.ballY - 50) * 0.22 + (Math.random() - 0.5) * 8, 8, 92);
      p.x = Number((p.x + (targetX - p.x) * 0.65).toFixed(1));
      p.y = Number((p.y + (targetY - p.y) * 0.65).toFixed(1));
    }
  };

  moveTeam(match.homePlayers, true);
  moveTeam(match.awayPlayers, false);
}

function teamStrength(
  players: MatchPlayerState[],
  tactics: Tactics,
  chemBonus: number,
  isKingsLeague: boolean,
  activeOutfield: number
): { attack: number; defense: number; mid: number; staminaAvg: number } {
  const active = getActivePlayers(players, isKingsLeague, activeOutfield);
  const posture = POSTURES.find((p) => p.id === tactics.posture) || POSTURES[1];
  if (active.length === 0) return { attack: 40, defense: 40, mid: 40, staminaAvg: 50 };

  let atkSum = 0;
  let defSum = 0;
  let midSum = 0;
  let stamSum = 0;

  for (const p of active) {
    const fatigueFactor = 0.72 + (p.stamina / 100) * 0.28;
    const eff = p.effectiveOvr * fatigueFactor;
    stamSum += p.stamina;

    if (p.role === 'GOL') {
      defSum += eff * 1.35;
    } else if (p.player.sector === 'DEFENSOR') {
      defSum += eff * 1.15;
      atkSum += eff * 0.45;
      midSum += eff * 0.75;
    } else if (p.player.sector === 'MEIO-CAMPISTA') {
      midSum += eff * 1.2;
      atkSum += eff * 0.85;
      defSum += eff * 0.8;
    } else {
      atkSum += eff * 1.25;
      midSum += eff * 0.75;
      defSum += eff * 0.35;
    }
  }

  const n = active.length;
  return {
    attack: (atkSum / n + chemBonus * 1.5) * posture.attackMod,
    defense: (defSum / n + chemBonus * 1.5) * posture.defenseMod,
    mid: midSum / n + chemBonus * 1.3,
    staminaAvg: stamSum / n,
  };
}

/**
 * Avança 2 minutos simulados (ou 1 minuto na Kings League) no jogo ao vivo.
 */
export function stepMatchTick(
  match: MatchState,
  homeManager: ManagerState,
  awayManager: ManagerState,
  requiresWinner: boolean
): void {
  if (match.status !== 'live') return;

  const step = match.isKingsLeague ? 1 : 2;
  const prevMinute = match.minute;
  match.minute = Math.min(match.maxMinutes, match.minute + step);
  match.isPausedForSetPiece = undefined;

  if (prevMinute === 0) {
    match.events.unshift({
      id: makeEventId('ko', 1),
      minute: 1,
      type: 'kickoff',
      side: 'neutral',
      title: 'Bola rolando!',
      description: match.isKingsLeague
        ? 'Começa a Kings League 1x1! Mais um jogador entra por minuto até fechar 7x7.'
        : `Início de partida entre ${match.homeName} e ${match.awayName}!`,
    });
  }

  // Kings League special rules
  if (match.isKingsLeague) {
    if (match.minute <= 6 && match.activeOutfieldCount < 6) {
      match.activeOutfieldCount = Math.min(6, match.minute);
      match.events.unshift({
        id: makeEventId('kl-add', match.minute),
        minute: match.minute,
        type: 'kl_reinforcement',
        side: 'neutral',
        title: `Escalada ${match.activeOutfieldCount + 1}x${match.activeOutfieldCount + 1}`,
        description: `Novo atleta entra em campo para cada lado!`,
      });
    }
    if (prevMinute < 20 && match.minute >= 20) {
      match.events.unshift({
        id: makeEventId('ht', 20),
        minute: 20,
        type: 'halftime',
        side: 'neutral',
        title: 'Intervalo',
        description: 'Fim do primeiro tempo da Kings League.',
      });
    }
    if (!match.doubleGoalsActive && match.minute >= 38) {
      match.doubleGoalsActive = true;
      match.events.unshift({
        id: makeEventId('dbl', match.minute),
        minute: match.minute,
        type: 'double_goals',
        side: 'neutral',
        title: 'GOLS DOBRADOS (2x)!',
        description: 'Minutos finais: cada gol marcado agora vale por DOIS!',
      });
    }
  } else if (prevMinute < 45 && match.minute >= 45) {
    match.events.unshift({
      id: makeEventId('ht', 45),
      minute: 45,
      type: 'halftime',
      side: 'neutral',
      title: 'Intervalo',
      description: 'Fim do 1º tempo! Aproveite para ajustar postura e substituições.',
    });
    // Slight halftime recovery
    for (const p of [...match.homePlayers, ...match.awayPlayers]) {
      p.stamina = clamp(p.stamina + 8, 15, 100);
    }
  }

  // Drain stamina
  const drainStamina = (players: MatchPlayerState[], tactics: Tactics, hasUpgrade: boolean) => {
    const posture = POSTURES.find((p) => p.id === tactics.posture) || POSTURES[1];
    const upgradeMod = hasUpgrade ? 0.75 : 1.0;
    for (const p of players) {
      if (p.redCard || p.role === 'GOL') continue;
      const fisicoResist = 1.18 - (p.player.attributes.fisico / 100) * 0.45;
      const drain = (match.isKingsLeague ? 1.05 : 0.95) * posture.staminaDrainMod * upgradeMod * fisicoResist;
      p.stamina = Number(clamp(p.stamina - drain, 18, 100).toFixed(1));
    }
  };
  drainStamina(match.homePlayers, match.homeTactics, homeManager.staminaUpgrade);
  drainStamina(match.awayPlayers, match.awayTactics, awayManager.staminaUpgrade);

  const homeStr = teamStrength(
    match.homePlayers,
    match.homeTactics,
    match.homeChemistry.ovrBonus,
    match.isKingsLeague,
    match.activeOutfieldCount
  );
  const awayStr = teamStrength(
    match.awayPlayers,
    match.awayTactics,
    match.awayChemistry.ovrBonus,
    match.isKingsLeague,
    match.activeOutfieldCount
  );

  // Possession update
  const totalMid = Math.max(1, homeStr.mid + awayStr.mid);
  const targetHomePoss = Math.round((homeStr.mid / totalMid) * 100);
  match.stats.homePossession = clamp(
    Math.round(match.stats.homePossession * 0.75 + targetHomePoss * 0.25),
    24,
    76
  );
  match.stats.awayPossession = 100 - match.stats.homePossession;

  const attackSide: 'home' | 'away' =
    Math.random() * totalMid < homeStr.mid ? 'home' : 'away';

  updatePositionsAndBall(match, attackSide);

  const atkTeam = attackSide === 'home' ? homeStr : awayStr;
  const defTeam = attackSide === 'home' ? awayStr : homeStr;
  const atkPlayers = getActivePlayers(
    attackSide === 'home' ? match.homePlayers : match.awayPlayers,
    match.isKingsLeague,
    match.activeOutfieldCount
  );
  const defPlayers = getActivePlayers(
    attackSide === 'home' ? match.awayPlayers : match.homePlayers,
    match.isKingsLeague,
    match.activeOutfieldCount
  );
  const defTactics = attackSide === 'home' ? match.awayTactics : match.homeTactics;
  const defPosture = POSTURES.find((p) => p.id === defTactics.posture) || POSTURES[1];

  const goalsValue = match.isKingsLeague && match.doubleGoalsActive ? 2 : 1;

  // Foul / Card / Set piece check
  const foulChance = (match.isKingsLeague ? 0.08 : 0.09) * defPosture.foulMod;
  if (Math.random() < foulChance && defPlayers.length > 1) {
    if (attackSide === 'home') match.stats.awayFouls++;
    else match.stats.homeFouls++;

    const fouler = pickWeightedPlayer(defPlayers, 'defender');
    const cardRoll = Math.random();
    if (cardRoll < 0.22 && !fouler.redCard && fouler.role !== 'GOL') {
      fouler.yellowCards++;
      if (attackSide === 'home') match.stats.awayYellowCards++;
      else match.stats.homeYellowCards++;

      if (fouler.yellowCards >= 2) {
        fouler.redCard = true;
        fouler.rating = clamp(Number((fouler.rating - 1.2).toFixed(1)), 3.0, 10.0);
        if (attackSide === 'home') match.stats.awayRedCards++;
        else match.stats.homeRedCards++;
        match.events.unshift({
          id: makeEventId('red', match.minute),
          minute: match.minute,
          type: 'red_card',
          side: attackSide === 'home' ? 'away' : 'home',
          title: `Cartão Vermelho!`,
          description: `${fouler.player.name} recebe o segundo amarelo e é expulso!`,
          playerId: fouler.player.id,
          playerName: fouler.player.name,
        });
      } else {
        fouler.rating = clamp(Number((fouler.rating - 0.3).toFixed(1)), 3.5, 10.0);
        match.events.unshift({
          id: makeEventId('yel', match.minute),
          minute: match.minute,
          type: 'yellow_card',
          side: attackSide === 'home' ? 'away' : 'home',
          title: `Cartão Amarelo`,
          description: `${fouler.player.name} punido após falta dura.`,
          playerId: fouler.player.id,
          playerName: fouler.player.name,
        });
      }
    }

    // Dangerous set piece (penalty or free kick)
    const setPieceRoll = Math.random();
    if (setPieceRoll < 0.14) {
      // Penalty during match!
      match.isPausedForSetPiece = 'PÊNALTI!';
      const taker = pickWeightedPlayer(atkPlayers, 'scorer');
      const gk = defPlayers.find((p) => p.role === 'GOL') || defPlayers[0];
      const xg = 0.76;
      if (attackSide === 'home') {
        match.stats.homeShots++;
        match.stats.homeShotsOnTarget++;
        match.stats.homeXg = Number((match.stats.homeXg + xg).toFixed(2));
      } else {
        match.stats.awayShots++;
        match.stats.awayShotsOnTarget++;
        match.stats.awayXg = Number((match.stats.awayXg + xg).toFixed(2));
      }

      const convChance = clamp(0.72 + (taker.player.attributes.finalizacao - (gk?.effectiveOvr || 78)) * 0.006, 0.55, 0.88);
      if (Math.random() < convChance) {
        if (attackSide === 'home') match.homeScore += goalsValue;
        else match.awayScore += goalsValue;
        taker.goals += goalsValue;
        taker.rating = clamp(Number((taker.rating + 1.0).toFixed(1)), 4, 10);
        match.events.unshift({
          id: makeEventId('pen-g', match.minute),
          minute: match.minute,
          type: 'goal',
          side: attackSide,
          title: `GOL DE PÊNALTI!`,
          description: `${taker.player.name} cobra com categoria no canto!`,
          playerId: taker.player.id,
          playerName: taker.player.name,
          goalsValue,
        });
      } else {
        if (gk) {
          gk.saves++;
          gk.rating = clamp(Number((gk.rating + 0.9).toFixed(1)), 4, 10);
        }
        match.events.unshift({
          id: makeEventId('pen-s', match.minute),
          minute: match.minute,
          type: 'save',
          side: attackSide === 'home' ? 'away' : 'home',
          title: `DEFENDEU O PÊNALTI!`,
          description: `${gk?.player.name || 'O goleiro'} voa e salva a cobrança de ${taker.player.name}!`,
          playerId: gk?.player.id,
          playerName: gk?.player.name,
        });
      }
      checkMatchEnd(match, requiresWinner);
      return;
    } else if (setPieceRoll < 0.48) {
      match.isPausedForSetPiece = 'FALTA PERIGOSA';
      const taker = pickWeightedPlayer(atkPlayers, 'scorer');
      const xg = 0.14;
      if (attackSide === 'home') {
        match.stats.homeShots++;
        match.stats.homeXg = Number((match.stats.homeXg + xg).toFixed(2));
      } else {
        match.stats.awayShots++;
        match.stats.awayXg = Number((match.stats.awayXg + xg).toFixed(2));
      }
      if (Math.random() < 0.24) {
        if (attackSide === 'home') match.stats.homeShotsOnTarget++;
        else match.stats.awayShotsOnTarget++;
        if (attackSide === 'home') match.homeScore += goalsValue;
        else match.awayScore += goalsValue;
        taker.goals += goalsValue;
        taker.rating = clamp(Number((taker.rating + 1.0).toFixed(1)), 4, 10);
        match.events.unshift({
          id: makeEventId('fk-g', match.minute),
          minute: match.minute,
          type: 'goal',
          side: attackSide,
          title: `GOLAÇO DE FALTA!`,
          description: `${taker.player.name} acerta o ângulo em cobrança ensaiada!`,
          playerId: taker.player.id,
          playerName: taker.player.name,
          goalsValue,
        });
        checkMatchEnd(match, requiresWinner);
        return;
      } else {
        match.events.unshift({
          id: makeEventId('fk', match.minute),
          minute: match.minute,
          type: 'free_kick',
          side: attackSide,
          title: `Falta perigosa`,
          description: `${taker.player.name} bate forte na barreira e ganha escanteio.`,
        });
      }
    }
  }

  // Open play shot chance
  const shotProb = match.isKingsLeague ? 0.34 : 0.24;
  if (Math.random() < shotProb) {
    const shooter = pickWeightedPlayer(atkPlayers, 'scorer');
    const assisterCandidates = atkPlayers.filter((p) => p.player.id !== shooter.player.id);
    const assister = assisterCandidates.length > 0 ? pickWeightedPlayer(assisterCandidates, 'assister') : null;
    const gk = defPlayers.find((p) => p.role === 'GOL') || defPlayers[0];

    const advantage = (atkTeam.attack - defTeam.defense) / 45;
    const xg = clamp(0.11 + advantage * 0.08 + Math.random() * 0.16, 0.04, 0.48);

    if (attackSide === 'home') {
      match.stats.homeShots++;
      match.stats.homeXg = Number((match.stats.homeXg + xg).toFixed(2));
    } else {
      match.stats.awayShots++;
      match.stats.awayXg = Number((match.stats.awayXg + xg).toFixed(2));
    }

    const gkFactor = gk ? (gk.effectiveOvr - 75) * 0.008 : 0;
    const goalProb = clamp(xg * 1.18 - gkFactor + (shooter.player.attributes.finalizacao - 78) * 0.004, 0.06, 0.46);

    const roll = Math.random();
    if (roll < goalProb) {
      if (attackSide === 'home') {
        match.stats.homeShotsOnTarget++;
        match.homeScore += goalsValue;
      } else {
        match.stats.awayShotsOnTarget++;
        match.awayScore += goalsValue;
      }
      shooter.goals += goalsValue;
      shooter.rating = clamp(Number((shooter.rating + 1.0).toFixed(1)), 4, 10);
      if (assister) {
        assister.assists++;
        assister.rating = clamp(Number((assister.rating + 0.6).toFixed(1)), 4, 10);
      }
      match.ballX = attackSide === 'home' ? 96 : 4;
      match.ballY = 50;

      match.events.unshift({
        id: makeEventId('g', match.minute),
        minute: match.minute,
        type: 'goal',
        side: attackSide,
        title: goalsValue === 2 ? 'GOL DOBRADO!' : 'GOOOOL!',
        description: assister
          ? `${shooter.player.name} finaliza após passe de ${assister.player.name}!`
          : `${shooter.player.name} solta a bomba e balança a rede!`,
        playerId: shooter.player.id,
        playerName: shooter.player.name,
        assistPlayerId: assister?.player.id,
        assistPlayerName: assister?.player.name,
        goalsValue,
      });
    } else if (roll < goalProb + 0.36) {
      if (attackSide === 'home') match.stats.homeShotsOnTarget++;
      else match.stats.awayShotsOnTarget++;
      if (gk) {
        gk.saves++;
        gk.rating = clamp(Number((gk.rating + 0.35).toFixed(1)), 4, 10);
      }
      // Corner on save sometimes
      if (Math.random() < 0.45) {
        if (attackSide === 'home') match.stats.homeCorners++;
        else match.stats.awayCorners++;
        match.isPausedForSetPiece = 'ESCANTEIO';
      }
      match.events.unshift({
        id: makeEventId('sv', match.minute),
        minute: match.minute,
        type: 'save',
        side: attackSide === 'home' ? 'away' : 'home',
        title: 'Grande defesa!',
        description: `${gk?.player.name || 'Goleiro'} evita o gol de ${shooter.player.name}!`,
        playerId: gk?.player.id,
        playerName: gk?.player.name,
      });
    }
  }

  checkMatchEnd(match, requiresWinner);
}

function checkMatchEnd(match: MatchState, requiresWinner: boolean): void {
  if (match.minute < match.maxMinutes) return;

  if (match.homeScore === match.awayScore && (requiresWinner || match.isKingsLeague)) {
    match.status = 'penalties';
    match.decidedByPenalties = true;
    match.events.unshift({
      id: makeEventId('pen-start', match.minute),
      minute: match.minute,
      type: 'shootout_start',
      side: 'neutral',
      title: match.isKingsLeague ? 'Decisão no Shootout!' : 'Decisão nos Pênaltis!',
      description: 'Empate no tempo normal! Tudo será decidido nas cobranças.',
    });
  } else {
    match.status = 'finished';
    if (match.homeScore > match.awayScore) match.winnerManagerId = match.homeManagerId;
    else if (match.awayScore > match.homeScore) match.winnerManagerId = match.awayManagerId;
    else match.winnerManagerId = null;

    match.events.unshift({
      id: makeEventId('ft', match.minute),
      minute: match.minute,
      type: 'fulltime',
      side: 'neutral',
      title: 'Fim de jogo!',
      description: `Placar final: ${match.homeName} ${match.homeScore} x ${match.awayScore} ${match.awayName}.`,
    });
  }
}

export function applyLiveSubstitution(
  match: MatchState,
  side: 'home' | 'away',
  outPlayerId: string,
  inPlayerId: string
): boolean {
  const players = side === 'home' ? match.homePlayers : match.awayPlayers;
  const bench = side === 'home' ? match.homeBench : match.awayBench;

  const outIdx = players.findIndex((p) => p.player.id === outPlayerId);
  const inIdx = bench.findIndex((b) => b.player.id === inPlayerId);
  if (outIdx === -1 || inIdx === -1) return false;
  if (players[outIdx].redCard) return false;

  const outP = players[outIdx];
  const inSp = bench.splice(inIdx, 1)[0];

  const factor = getPositionFitFactor(
    inSp.player,
    outP.role,
    outP.role === 'GOL' ? 'GOL' : outP.player.sector,
    match.isKingsLeague ? 7 : players.length === 5 ? 5 : 11
  );

  players[outIdx] = {
    player: inSp.player,
    slotIndex: outP.slotIndex,
    role: outP.role,
    x: outP.x,
    y: outP.y,
    homeX: outP.homeX,
    homeY: outP.homeY,
    stamina: 100,
    yellowCards: 0,
    redCard: false,
    goals: 0,
    assists: 0,
    saves: 0,
    rating: 6.5,
    effectiveOvr: Math.round((inSp.player.ovr + inSp.ovrBonus) * factor),
  };

  match.events.unshift({
    id: makeEventId('sub', match.minute),
    minute: match.minute,
    type: 'substitution',
    side,
    title: 'Substituição',
    description: `Entra ${inSp.player.name} no lugar de ${outP.player.name}.`,
    playerId: inSp.player.id,
    playerName: inSp.player.name,
  });

  return true;
}

export function applyLiveTactics(
  match: MatchState,
  side: 'home' | 'away',
  tactics: Partial<Tactics>
): void {
  const target = side === 'home' ? match.homeTactics : match.awayTactics;
  if (tactics.posture) target.posture = tactics.posture;
  if (tactics.playStyle) target.playStyle = tactics.playStyle;
  if (tactics.formationId) {
    target.formationId = tactics.formationId;
    const players = side === 'home' ? match.homePlayers : match.awayPlayers;
    const teamSize = match.isKingsLeague ? 7 : players.length === 5 ? 5 : 11;
    const def = getFormationById(tactics.formationId, teamSize);
    for (let i = 0; i < players.length && i < def.slots.length; i++) {
      const slot = def.slots[i];
      players[i].role = slot.role;
      players[i].homeX = side === 'home' ? slot.x * 0.52 : 100 - slot.x * 0.52;
      players[i].homeY = slot.y;
    }
  }
}

// ================= INTERACTIVE PENALTY SHOOTOUT =================

const ALL_ZONES: PenaltyZone[] = [
  'top_left',
  'top_center',
  'top_right',
  'bot_left',
  'bot_center',
  'bot_right',
];

export function initPenaltyShootout(match: MatchState, targetKicks: 3 | 5): PenaltyState {
  const state: PenaltyState = {
    active: true,
    isKingsLeagueShootout: match.isKingsLeague,
    targetKicks,
    currentTurn: 'home',
    round: 1,
    homeScore: 0,
    awayScore: 0,
    kicks: [],
    awaitingSide: 'home',
    secondsLeft: 12,
    winnerSide: null,
  };
  match.penalty = state;
  return state;
}

export function resolvePenaltyKick(match: MatchState): PenaltyKickRecord | null {
  const pen = match.penalty;
  if (!pen || !pen.active) return null;

  const shooterZone =
    pen.shooterChoice?.zone ?? ALL_ZONES[Math.floor(Math.random() * ALL_ZONES.length)];
  const timingScore = pen.shooterChoice?.timingScore ?? 65;
  const keeperZone =
    pen.keeperChoice?.zone ?? ALL_ZONES[Math.floor(Math.random() * ALL_ZONES.length)];

  const takers = pen.currentTurn === 'home' ? match.homePlayers : match.awayPlayers;
  const nonGk = takers.filter((p) => !p.redCard && p.role !== 'GOL');
  const takerList = nonGk.length > 0 ? nonGk : takers;
  const takerIdx = (pen.round - 1) % takerList.length;
  const taker = takerList[takerIdx];

  const gkTeam = pen.currentTurn === 'home' ? match.awayPlayers : match.homePlayers;
  const gk = gkTeam.find((p) => p.role === 'GOL') || gkTeam[0];

  let scored = false;
  if (timingScore < 18) {
    scored = false; // Missed the target!
  } else if (shooterZone === keeperZone) {
    // Keeper guessed right! Good timing can still beat keeper in corners
    const isCorner = shooterZone.includes('left') || shooterZone.includes('right');
    const beatChance = isCorner && timingScore >= 80 ? 0.55 : 0.22;
    scored = Math.random() < beatChance;
  } else {
    const accuracyBoost = timingScore >= 75 ? 0.96 : 0.82;
    const gkPenalty = gk ? (gk.effectiveOvr - 80) * 0.005 : 0;
    scored = Math.random() < accuracyBoost - gkPenalty;
  }

  if (scored) {
    if (pen.currentTurn === 'home') pen.homeScore++;
    else pen.awayScore++;
  }

  const record: PenaltyKickRecord = {
    round: pen.round,
    side: pen.currentTurn,
    takerName: taker?.player.name || 'Batedor',
    scored,
    shooterZone,
    keeperZone,
    timingScore,
  };
  pen.kicks.push(record);
  pen.lastOutcomeText = scored
    ? `GOL de ${record.takerName}!`
    : shooterZone === keeperZone
    ? `DEFENDEU ${gk?.player.name || 'o goleiro'}!`
    : `${record.takerName} mandou para fora!`;

  pen.shooterChoice = undefined;
  pen.keeperChoice = undefined;

  // Check if shootout is decided
  const homeKicks = pen.kicks.filter((k) => k.side === 'home').length;
  const awayKicks = pen.kicks.filter((k) => k.side === 'away').length;

  let winner: 'home' | 'away' | null = null;
  if (homeKicks <= pen.targetKicks && awayKicks <= pen.targetKicks) {
    const homeRemaining = pen.targetKicks - homeKicks;
    const awayRemaining = pen.targetKicks - awayKicks;
    if (pen.homeScore > pen.awayScore + awayRemaining) winner = 'home';
    else if (pen.awayScore > pen.homeScore + homeRemaining) winner = 'away';
  } else if (homeKicks === awayKicks && pen.homeScore !== pen.awayScore) {
    winner = pen.homeScore > pen.awayScore ? 'home' : 'away';
  }

  if (winner) {
    pen.winnerSide = winner;
    pen.active = false;
    pen.awaitingSide = null;
    match.status = 'finished';
    match.winnerManagerId = winner === 'home' ? match.homeManagerId : match.awayManagerId;
  } else {
    if (pen.currentTurn === 'home') {
      pen.currentTurn = 'away';
    } else {
      pen.currentTurn = 'home';
      pen.round++;
    }
    pen.awaitingSide = pen.currentTurn;
    pen.secondsLeft = 12;
  }

  return record;
}
