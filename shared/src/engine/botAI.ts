import {
  getFormationById,
  PLAY_STYLES,
  TRAINING_CATALOG,
} from '../constants.js';
import type {
  AuctionLot,
  AuctionPowerType,
  BotPersonality,
  ManagerState,
  MarketLot,
  MatchState,
  Player,
  RoomState,
  SquadPlayer,
  TeamSize,
  TradeOffer,
} from '../types.js';
import { getMaxLegalBid, getTargetSquadSize } from './auctionRules.js';
import { calculateChemistry, getPositionFitFactor } from './chemistry.js';

export interface BotAuctionDecision {
  action: 'bid' | 'pass' | 'wait';
  amount?: number;
  usePower?: AuctionPowerType;
}

function estimateBaseValue(
  player: Player,
  lotIndex: number,
  totalLots: number,
  targetSquadSize: number
): number {
  const avgPerSlot = 100 / targetSquadSize;
  const ovrFactor = Math.max(0.25, (player.ovr - 71) / 14);
  const progress = lotIndex / Math.max(1, totalLots);
  const scarcityMod = progress > 0.7 ? 1.15 : 1.0;
  return Math.max(1, Math.round(avgPerSlot * ovrFactor * scarcityMod));
}

function countSectorInSquad(manager: ManagerState, sector: Player['sector']): number {
  return manager.squad.filter((s) => s.player.sector === sector).length;
}

function rivalsNeedSector(room: RoomState, botId: string, sector: Player['sector']): boolean {
  for (const m of room.managers) {
    if (m.id === botId) continue;
    const count = countSectorInSquad(m, sector);
    if (sector === 'GOL' && count === 0) return true;
    if (sector !== 'GOL' && count < 2 && m.budget > 18) return true;
  }
  return false;
}

/**
 * IA de leilão com 6 personalidades distintas que respeita a reserva mínima.
 */
export function decideBotAuctionBid(
  bot: ManagerState,
  lot: AuctionLot,
  room: RoomState
): BotAuctionDecision {
  const targetSize = getTargetSquadSize(room.settings.teamSize, room.settings.benchSize);
  if (bot.squad.length >= targetSize) return { action: 'pass' };
  if (lot.passedManagerIds.includes(bot.id)) return { action: 'pass' };
  if (lot.highestBidderId === bot.id) {
    // Check if bot wants to use Gavel Rush when leading an elite bargain
    if (
      room.settings.enableAuctionPowers &&
      bot.powers.gavel_rush > 0 &&
      lot.secondsLeft > 5 &&
      lot.player.ovr >= 86 &&
      lot.currentBid <= 24
    ) {
      return { action: 'wait', usePower: 'gavel_rush' };
    }
    return { action: 'wait' };
  }

  const maxLegal = getMaxLegalBid(bot.budget, bot.squad.length, targetSize);
  const minBid = lot.highestBidderId ? lot.currentBid + 1 : 1;
  if (minBid > maxLegal) return { action: 'pass' };

  const personality: BotPersonality = bot.botPersonality || 'balanced';
  const player = lot.player;
  const isKnown = !lot.isMystery || lot.revealed || bot.scoutedLotIndices.includes(lot.index);

  // Use scout power on intriguing mystery lots
  if (
    room.settings.enableAuctionPowers &&
    !isKnown &&
    bot.powers.scout > 0 &&
    bot.budget > 20 &&
    lot.secondsLeft >= 6
  ) {
    return { action: 'wait', usePower: 'scout' };
  }

  const effectiveOvr = isKnown ? player.ovr : 81;
  const baseVal = estimateBaseValue(
    { ...player, ovr: effectiveOvr },
    lot.index,
    lot.totalLots,
    targetSize
  );

  const slotsLeft = targetSize - bot.squad.length;
  const avgLeft = bot.budget / Math.max(1, slotsLeft);
  const hasGk = countSectorInSquad(bot, 'GOL') > 0;

  let multiplier = 1.0;

  if (player.primaryPos === 'GOL') {
    multiplier *= hasGk ? 0.35 : 1.25;
  }

  // Chemistry affinity check
  const sameClubCount = bot.squad.filter((s) => s.player.clubId === player.clubId).length;
  const sameNationCount = bot.squad.filter((s) => s.player.nationality === player.nationality).length;

  switch (personality) {
    case 'star_hunter':
      if (effectiveOvr >= 86) multiplier *= 1.55;
      else if (effectiveOvr <= 79) multiplier *= 0.6;
      break;
    case 'bargain_sniper':
      if (lot.index < lot.totalLots * 0.4) multiplier *= 0.72;
      else multiplier *= 1.28;
      break;
    case 'bluffer':
      if (rivalsNeedSector(room, bot.id, player.sector) && lot.currentBid < avgLeft * 0.8) {
        multiplier *= 1.22;
      } else {
        multiplier *= 0.92;
      }
      break;
    case 'defensive':
      if (player.sector === 'GOL' || player.sector === 'DEFENSOR') multiplier *= 1.35;
      else multiplier *= 0.88;
      break;
    case 'chemist':
      if (sameClubCount > 0) multiplier *= 1.32;
      else if (sameNationCount > 0) multiplier *= 1.18;
      break;
    case 'balanced':
      multiplier *= Math.min(1.25, avgLeft / Math.max(8, baseVal));
      break;
  }

  // Late auction urgency if bot still needs players
  const remainingLots = lot.totalLots - lot.index;
  if (remainingLots <= slotsLeft + 1) {
    multiplier *= 1.35;
  }

  const ceiling = Math.min(maxLegal, Math.max(1, Math.round(baseVal * multiplier)));

  if (minBid > ceiling) {
    return { action: 'pass' };
  }

  const jump =
    personality === 'star_hunter' && ceiling - minBid > 8 && lot.currentBid < ceiling * 0.55
      ? 3
      : personality === 'bluffer' && ceiling - minBid > 5
      ? 2
      : 1;

  const bidAmount = Math.min(ceiling, Math.max(minBid, minBid + jump - 1));

  const useSmoke =
    room.settings.enableAuctionPowers &&
    bot.powers.smoke_bluff > 0 &&
    personality === 'bluffer' &&
    bidAmount >= 12;

  return {
    action: 'bid',
    amount: bidAmount,
    usePower: useSmoke ? 'smoke_bluff' : undefined,
  };
}

/**
 * Decisão de bot no Mercado (Multileilão de reposição).
 */
export function decideBotMarketBid(
  bot: ManagerState,
  lot: MarketLot,
  room: RoomState
): { bidAmount?: number; dropPlayerId?: string } {
  if (lot.status !== 'active') return {};
  if (lot.passedManagerIds.includes(bot.id)) return {};
  if (lot.highestBidderId === bot.id) return {};
  if (bot.budget < 1 || bot.squad.length === 0) return {};

  const minBid = lot.highestBidderId ? lot.currentBid + 1 : 1;
  if (minBid > bot.budget) return {};

  // Find compatible player to drop (prefer same sector or weakest overall)
  const sorted = [...bot.squad].sort((a, b) => {
    const aSame = a.player.sector === lot.player.sector ? -4 : 0;
    const bSame = b.player.sector === lot.player.sector ? -4 : 0;
    return a.player.ovr + aSame - (b.player.ovr + bSame);
  });

  const dropCandidate = sorted[0];
  if (!dropCandidate) return {};

  const upgradeDelta = lot.player.ovr - dropCandidate.player.ovr;
  if (upgradeDelta < 2) return {};

  const maxWilling = Math.min(bot.budget, Math.max(2, upgradeDelta * 2));
  if (minBid > maxWilling) return {};

  return {
    bidAmount: minBid,
    dropPlayerId: dropCandidate.player.id,
  };
}

/**
 * Avalia proposta de troca enviada a um bot e responde aceitar, recusar ou contrapropor.
 */
export function evaluateBotTradeOffer(
  bot: ManagerState,
  offer: TradeOffer,
  sender: ManagerState
): { decision: 'accepted' | 'rejected' | 'countered'; counterCash?: number; reason: string } {
  const offeredPlayers = sender.squad.filter((s) => offer.offeredPlayerIds.includes(s.player.id));
  const requestedPlayers = bot.squad.filter((s) => offer.requestedPlayerIds.includes(s.player.id));

  if (offeredPlayers.length === 0 || requestedPlayers.length === 0) {
    return { decision: 'rejected', reason: 'Selecione jogadores válidos dos dois elencos.' };
  }

  const offeredValue = offeredPlayers.reduce((sum, s) => sum + (s.player.ovr - 65) * 1.6, 0);
  const requestedValue = requestedPlayers.reduce((sum, s) => sum + (s.player.ovr - 65) * 1.6, 0);

  let chemistryBonus = 0;
  for (const op of offeredPlayers) {
    if (bot.squad.some((s) => s.player.clubId === op.player.clubId)) chemistryBonus += 3;
    if (bot.squad.some((s) => s.player.nationality === op.player.nationality)) chemistryBonus += 1.5;
  }

  const netScore = offeredValue + chemistryBonus + offer.cashFromSender * 0.7 - requestedValue;

  if (netScore >= 0) {
    return { decision: 'accepted', reason: `${bot.name} aceitou a negociação!` };
  }
  if (netScore >= -6 && sender.budget >= offer.cashFromSender + 5) {
    const extraNeeded = Math.ceil(Math.abs(netScore) / 0.7);
    return {
      decision: 'countered',
      counterCash: offer.cashFromSender + extraNeeded,
      reason: `${bot.name} pede mais R$ ${extraNeeded} de volta para fechar.`,
    };
  }

  return { decision: 'rejected', reason: `${bot.name} considerou a troca desvantajosa.` };
}

/**
 * Organiza automaticamente a melhor formação, titulares, banco, estilo de jogo
 * e investe o caixa restante no Centro de Treinamento.
 */
export function optimizeBotLineup(bot: ManagerState, teamSize: TeamSize, enableEconomy: boolean): void {
  const formations = [
    ...['5-1-2-1', '5-1-1-2', '5-2-1-1', '5-2-0-2', '5-1-3', '5-3-1'],
    ...['7-2-2-2', '7-2-3-1', '7-3-2-1', '7-1-2-3'],
    ...['11-4-3-3', '11-4-4-2', '11-4-2-3-1', '11-3-5-2'],
  ];

  // Try candidate formations for teamSize and maximize effectiveTeamOvr
  let bestFormationId = bot.tactics.formationId;
  let bestAssign = new Map<string, number>();
  let bestScore = -1;

  for (const fId of formations) {
    const def = getFormationById(fId, teamSize);
    if (def.id !== fId) continue;

    const assigned = new Set<string>();
    const tempMap = new Map<string, number>();

    // Greedy best fit per slot (GK first)
    const slotsOrdered = [...def.slots].sort((a, b) => (a.role === 'GOL' ? -1 : b.role === 'GOL' ? 1 : 0));
    for (const slot of slotsOrdered) {
      let bestPlayer: SquadPlayer | null = null;
      let bestPlayerVal = -1;
      for (const sp of bot.squad) {
        if (assigned.has(sp.player.id)) continue;
        const factor = getPositionFitFactor(sp.player, slot.role, slot.sector, teamSize);
        const val = (sp.player.ovr + sp.ovrBonus) * factor;
        if (val > bestPlayerVal) {
          bestPlayerVal = val;
          bestPlayer = sp;
        }
      }
      if (bestPlayer) {
        assigned.add(bestPlayer.player.id);
        tempMap.set(bestPlayer.player.id, slot.index);
      }
    }

    let benchIdx = teamSize;
    for (const sp of bot.squad) {
      if (!assigned.has(sp.player.id)) {
        tempMap.set(sp.player.id, benchIdx++);
      }
    }

    // Apply temporarily to compute chemistry
    for (const sp of bot.squad) {
      sp.slotIndex = tempMap.get(sp.player.id) ?? null;
    }

    const report = calculateChemistry(bot.squad, { ...bot.tactics, formationId: fId }, teamSize, bot.moralBoost);
    if (report.effectiveTeamOvr > bestScore) {
      bestScore = report.effectiveTeamOvr;
      bestFormationId = fId;
      bestAssign = tempMap;
    }
  }

  bot.tactics.formationId = bestFormationId;
  for (const sp of bot.squad) {
    sp.slotIndex = bestAssign.get(sp.player.id) ?? null;
  }

  // Pick best play style for Encaixe
  let bestStyle = bot.tactics.playStyle;
  let bestFit = -1;
  for (const st of PLAY_STYLES) {
    const rep = calculateChemistry(bot.squad, { ...bot.tactics, playStyle: st.id }, teamSize, bot.moralBoost);
    if (rep.tacticalFit > bestFit) {
      bestFit = rep.tacticalFit;
      bestStyle = st.id;
    }
  }
  bot.tactics.playStyle = bestStyle;

  // Invest leftover budget into Centro de Treinamento
  if (enableEconomy && bot.budget >= TRAINING_CATALOG.treino_focado.cost) {
    if (!bot.staminaUpgrade && bot.budget >= TRAINING_CATALOG.preparo_fisico.cost) {
      bot.budget -= TRAINING_CATALOG.preparo_fisico.cost;
      bot.staminaUpgrade = true;
    }
    const starters = bot.squad
      .filter((s) => s.slotIndex !== null && s.slotIndex < teamSize)
      .sort((a, b) => b.player.ovr - a.player.ovr);

    for (const sp of starters) {
      while (sp.ovrBonus < 4 && bot.budget >= TRAINING_CATALOG.treino_focado.cost) {
        bot.budget -= TRAINING_CATALOG.treino_focado.cost;
        sp.ovrBonus += 2;
      }
    }
  }
}

export function decideBotMatchAdjustment(
  bot: ManagerState,
  match: MatchState,
  side: 'home' | 'away'
): {
  newPosture?: ManagerState['tactics']['posture'];
  substitution?: { outPlayerId: string; inPlayerId: string };
} {
  const myScore = side === 'home' ? match.homeScore : match.awayScore;
  const oppScore = side === 'home' ? match.awayScore : match.homeScore;
  const players = side === 'home' ? match.homePlayers : match.awayPlayers;
  const bench = side === 'home' ? match.homeBench : match.awayBench;
  const tactics = side === 'home' ? match.homeTactics : match.awayTactics;

  let newPosture: ManagerState['tactics']['posture'] | undefined;
  if (match.minute >= match.maxMinutes * 0.65) {
    if (myScore < oppScore && tactics.posture !== 'pressao_total') {
      newPosture = 'pressao_total';
    } else if (myScore > oppScore && tactics.posture !== 'defender') {
      newPosture = 'defender';
    }
  }

  let substitution: { outPlayerId: string; inPlayerId: string } | undefined;
  if (bench.length > 0 && match.minute >= match.maxMinutes * 0.45) {
    const tiredStarter = [...players]
      .filter((p) => !p.redCard && p.role !== 'GOL' && p.stamina < 55)
      .sort((a, b) => a.stamina - b.stamina)[0];

    if (tiredStarter) {
      const bestSub = [...bench]
        .filter((b) => b.player.primaryPos !== 'GOL')
        .sort((a, b) => b.player.ovr - a.player.ovr)[0];
      if (bestSub) {
        substitution = {
          outPlayerId: tiredStarter.player.id,
          inPlayerId: bestSub.player.id,
        };
      }
    }
  }

  return { newPosture, substitution };
}
