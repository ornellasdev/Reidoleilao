import { getFormationById } from '../constants.js';
import type {
  AuctionHistoryEntry,
  ManagerState,
  MysteryClues,
  Player,
  RoomAward,
  TeamSize,
} from '../types.js';

/**
 * Calcula quantas vagas totais (titulares + banco) o técnico precisa preencher.
 */
export function getTargetSquadSize(teamSize: TeamSize, benchSize: number): number {
  return teamSize + benchSize;
}

/**
 * Regra da reserva mínima: é obrigatório guardar pelo menos R$ 1 para cada
 * vaga restante no elenco (além do jogador atual em disputa).
 */
export function getMaxLegalBid(
  budget: number,
  currentSquadCount: number,
  targetSquadSize: number
): number {
  const emptyAfterThis = Math.max(0, targetSquadSize - currentSquadCount - 1);
  return Math.max(0, budget - emptyAfterThis);
}

export function validateBid(params: {
  amount: number;
  currentBid: number;
  highestBidderId: string | null;
  manager: ManagerState;
  targetSquadSize: number;
  passedManagerIds: string[];
}): { valid: boolean; reason?: string } {
  const { amount, currentBid, highestBidderId, manager, targetSquadSize, passedManagerIds } = params;

  if (manager.squad.length >= targetSquadSize) {
    return { valid: false, reason: 'Seu elenco já está completo.' };
  }
  if (passedManagerIds.includes(manager.id)) {
    return { valid: false, reason: 'Você já passou neste lote.' };
  }
  if (highestBidderId === manager.id) {
    return { valid: false, reason: 'O maior lance já é seu.' };
  }
  if (!Number.isInteger(amount) || amount < 1) {
    return { valid: false, reason: 'Lance inválido.' };
  }
  const minRequired = highestBidderId ? currentBid + 1 : 1;
  if (amount < minRequired) {
    return { valid: false, reason: `O lance mínimo é R$ ${minRequired}.` };
  }
  const maxLegal = getMaxLegalBid(manager.budget, manager.squad.length, targetSquadSize);
  if (amount > maxLegal) {
    return {
      valid: false,
      reason: `Reserva mínima ativa: você pode ir até R$ ${maxLegal}.`,
    };
  }
  return { valid: true };
}

export function generateMysteryClues(player: Player): MysteryClues {
  const low = Math.max(70, Math.floor((player.ovr - 2) / 2) * 2);
  const high = Math.min(99, low + 5);
  const attrs = player.attributes;
  const pairs: Array<[string, number]> = [
    ['Ritmo', attrs.ritmo],
    ['Finalização', attrs.finalizacao],
    ['Passe', attrs.passe],
    ['Drible', attrs.drible],
    ['Defesa', attrs.defesa],
    ['Físico', attrs.fisico],
  ];
  pairs.sort((a, b) => b[1] - a[1]);

  return {
    nationality: player.nationality,
    sector: player.sector,
    ovrRange: `${low}–${high}`,
    clubHint: `${player.clubName.slice(0, 3).toUpperCase()}•••`,
    topAttribute: `${pairs[0][0]} (${pairs[0][1]})`,
  };
}

/**
 * Encontra automaticamente a melhor vaga disponível para um jogador recém-adquirido.
 */
export function findBestAvailableSlot(
  manager: ManagerState,
  player: Player,
  teamSize: TeamSize,
  benchSize: number
): number {
  const formation = getFormationById(manager.tactics.formationId, teamSize);
  const occupied = new Set(
    manager.squad.map((s) => s.slotIndex).filter((idx): idx is number => idx !== null)
  );

  // 1. Exact position match in starter slots
  for (const slot of formation.slots) {
    if (!occupied.has(slot.index) && player.primaryPos === slot.role) {
      return slot.index;
    }
  }
  // 2. Sector match in starter slots (avoid putting outfield in GOL if possible)
  for (const slot of formation.slots) {
    if (occupied.has(slot.index)) continue;
    if (slot.sector === 'GOL' && player.primaryPos !== 'GOL') continue;
    if (player.eligibleSectors.includes(slot.sector)) {
      return slot.index;
    }
  }
  // 3. Any open starter slot (non-GK preferred unless player is GK)
  for (const slot of formation.slots) {
    if (!occupied.has(slot.index)) {
      if (slot.sector !== 'GOL' || player.primaryPos === 'GOL') {
        return slot.index;
      }
    }
  }
  for (const slot of formation.slots) {
    if (!occupied.has(slot.index)) return slot.index;
  }
  // 4. Bench slot
  const total = getTargetSquadSize(teamSize, benchSize);
  for (let b = teamSize; b < total; b++) {
    if (!occupied.has(b)) return b;
  }
  return teamSize;
}

/**
 * Ao fim do leilão, se algum técnico ainda tiver vagas abertas,
 * distribui gratuitamente jogadores não vendidos (sobra do leilão).
 */
export function computeLeftoverAssignments(
  managers: ManagerState[],
  unsoldPlayers: Player[],
  fallbackPool: Player[],
  teamSize: TeamSize,
  benchSize: number
): Array<{ managerId: string; player: Player }> {
  const targetSize = getTargetSquadSize(teamSize, benchSize);
  const usedIds = new Set<string>();
  for (const m of managers) {
    for (const sp of m.squad) usedIds.add(sp.player.id);
  }

  const seenAvailable = new Set<string>(usedIds);
  const available: Player[] = [];
  for (const p of [...unsoldPlayers, ...fallbackPool]) {
    if (!seenAvailable.has(p.id)) {
      seenAvailable.add(p.id);
      available.push(p);
    }
  }

  const assignments: Array<{ managerId: string; player: Player }> = [];

  for (const m of managers) {
    let needed = targetSize - m.squad.length;
    let hasGk = m.squad.some((s) => s.player.primaryPos === 'GOL');
    while (needed > 0 && available.length > 0) {
      let pickIdx = 0;
      if (!hasGk) {
        const gkIdx = available.findIndex((p) => p.primaryPos === 'GOL');
        if (gkIdx !== -1) pickIdx = gkIdx;
      } else {
        const fieldIdx = available.findIndex((p) => p.primaryPos !== 'GOL');
        if (fieldIdx !== -1) pickIdx = fieldIdx;
      }
      const [player] = available.splice(pickIdx, 1);
      if (player.primaryPos === 'GOL') hasGk = true;
      usedIds.add(player.id);
      assignments.push({ managerId: m.id, player });
      needed--;
    }
  }

  return assignments;
}

export function computeAuctionAwards(
  history: AuctionHistoryEntry[],
  managers: ManagerState[]
): RoomAward[] {
  const sold = history.filter((h) => h.outcome === 'sold' && h.winnerName);
  const awards: RoomAward[] = [];

  if (sold.length > 0) {
    const mostExpensive = [...sold].sort((a, b) => b.price - a.price)[0];
    awards.push({
      title: 'Maior Contratação',
      managerName: mostExpensive.winnerName!,
      playerName: mostExpensive.player.name,
      detail: `OVR ${mostExpensive.player.ovr} por R$ ${mostExpensive.price}`,
    });

    const bestBargain = [...sold].sort(
      (a, b) => b.player.ovr / Math.max(1, b.price) - a.player.ovr / Math.max(1, a.price)
    )[0];
    awards.push({
      title: 'Melhor Barganha',
      managerName: bestBargain.winnerName!,
      playerName: bestBargain.player.name,
      detail: `OVR ${bestBargain.player.ovr} por apenas R$ ${bestBargain.price}`,
    });
  }

  if (managers.length > 0) {
    const richest = [...managers].sort((a, b) => b.budget - a.budget)[0];
    if (richest.budget > 0) {
      awards.push({
        title: 'Cofre Cheio',
        managerName: richest.name,
        detail: `Terminou o torneio com R$ ${richest.budget} em caixa`,
      });
    }
  }

  return awards;
}
