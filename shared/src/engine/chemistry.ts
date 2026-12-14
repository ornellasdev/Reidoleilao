import { getFormationById, PLAY_STYLES } from '../constants.js';
import type {
  ChemistryLink,
  ChemistryReport,
  ExactPosition,
  Player,
  Sector,
  SquadPlayer,
  Tactics,
  TeamSize,
} from '../types.js';

const ADJACENT_POSITIONS: Record<ExactPosition, ExactPosition[]> = {
  GOL: ['GOL'],
  ZAG: ['LE', 'LD', 'VOL'],
  LE: ['ZAG', 'VOL', 'PE'],
  LD: ['ZAG', 'VOL', 'PD'],
  VOL: ['ZAG', 'MC', 'LE', 'LD'],
  MC: ['VOL', 'MEI'],
  MEI: ['MC', 'PE', 'PD', 'ATA'],
  PE: ['MEI', 'ATA', 'LE', 'PD'],
  PD: ['MEI', 'ATA', 'LD', 'PE'],
  ATA: ['PE', 'PD', 'MEI'],
};

/**
 * Calcula o fator de aproveitamento de um jogador na vaga (1.0, 0.9 ou 0.5).
 * No 5x5 e 7x7 o cálculo é por setor; no 11x11 é por posição exata/adjacente.
 * Goleiro só atua 100% no gol; jogador de linha no gol ou goleiro na linha rende 50%.
 */
export function getPositionFitFactor(
  player: Player,
  slotRole: ExactPosition,
  slotSector: Sector,
  teamSize: TeamSize
): number {
  if (slotRole === 'GOL') {
    return player.primaryPos === 'GOL' ? 1.0 : 0.5;
  }
  if (player.primaryPos === 'GOL') {
    return 0.5;
  }

  if (teamSize === 5 || teamSize === 7) {
    return player.eligibleSectors.includes(slotSector) ? 1.0 : 0.5;
  }

  // 11v11 exact/adjacent/distant
  if (player.primaryPos === slotRole || player.eligiblePositions.includes(slotRole)) {
    return 1.0;
  }
  if (ADJACENT_POSITIONS[player.primaryPos]?.includes(slotRole)) {
    return 0.9;
  }
  if (player.sector === slotSector) {
    return 0.9;
  }
  return 0.5;
}

export function calculateTacticalFit(
  starters: Array<SquadPlayer | null>,
  tactics: Tactics
): number {
  const styleDef = PLAY_STYLES.find((s) => s.id === tactics.playStyle) || PLAY_STYLES[0];
  const validPlayers = starters.filter((s): s is SquadPlayer => s !== null);
  if (validPlayers.length === 0) return 50;

  const w = styleDef.weights;
  const totalWeight = w.ritmo + w.finalizacao + w.passe + w.drible + w.defesa + w.fisico;

  let sumFit = 0;
  for (const sp of validPlayers) {
    const a = sp.player.attributes;
    const weighted =
      (a.ritmo * w.ritmo +
        a.finalizacao * w.finalizacao +
        a.passe * w.passe +
        a.drible * w.drible +
        a.defesa * w.defesa +
        a.fisico * w.fisico) /
      totalWeight;
    // Normalize relative to player OVR so style synergy differentiates styles meaningfully
    const diff = weighted - (sp.player.ovr - 12);
    const playerFit = Math.max(48, Math.min(99, 76 + diff * 1.4));
    sumFit += playerFit;
  }

  return Math.round(sumFit / validPlayers.length);
}

/**
 * Calcula Química de Elenco (elos por mesmo clube/país), Encaixe tático
 * e OVR efetivo do time titular.
 */
export function calculateChemistry(
  squad: SquadPlayer[],
  tactics: Tactics,
  teamSize: TeamSize,
  moralBoost = 0
): ChemistryReport {
  const formation = getFormationById(tactics.formationId, teamSize);
  const starters: Array<SquadPlayer | null> = formation.slots.map(
    (slot) => squad.find((sp) => sp.slotIndex === slot.index) || null
  );

  const links: ChemistryLink[] = [];
  const outOfPositionSlots: number[] = [];
  let rawChemPoints = 0;
  let effectiveOvrSum = 0;
  let baseOvrSum = 0;
  let filledCount = 0;

  for (let i = 0; i < formation.slots.length; i++) {
    const slot = formation.slots[i];
    const sp = starters[i];
    if (!sp) continue;

    filledCount++;
    const playerEffectiveBase = sp.player.ovr + sp.ovrBonus;
    baseOvrSum += playerEffectiveBase;

    const factor = getPositionFitFactor(sp.player, slot.role, slot.sector, teamSize);
    if (factor < 1.0) {
      outOfPositionSlots.push(slot.index);
    } else {
      rawChemPoints += 4;
    }

    effectiveOvrSum += playerEffectiveBase * factor;
  }

  // Pairwise links between adjacent/close slots on the pitch
  for (let i = 0; i < formation.slots.length; i++) {
    const a = starters[i];
    if (!a) continue;
    for (let j = i + 1; j < formation.slots.length; j++) {
      const b = starters[j];
      if (!b) continue;

      const slotA = formation.slots[i];
      const slotB = formation.slots[j];
      const dist = Math.hypot(slotA.x - slotB.x, slotA.y - slotB.y);
      if (dist > 55) continue; // only neighboring lines/sectors connect visually

      const sameClub = a.player.clubId === b.player.clubId;
      const sameNation = a.player.nationality === b.player.nationality;

      if (sameClub && sameNation) {
        rawChemPoints += 14;
        links.push({
          slotA: i,
          slotB: j,
          type: 'strong',
          label: `${a.player.clubName} + ${a.player.nationality}`,
        });
      } else if (sameClub) {
        rawChemPoints += 9;
        links.push({
          slotA: i,
          slotB: j,
          type: 'club',
          label: a.player.clubName,
        });
      } else if (sameNation) {
        rawChemPoints += 6;
        links.push({
          slotA: i,
          slotB: j,
          type: 'nation',
          label: a.player.nationality,
        });
      }
    }
  }

  const maxExpectedPoints = Math.max(25, teamSize * 12);
  const score = Math.max(0, Math.min(100, Math.round((rawChemPoints / maxExpectedPoints) * 100)));

  let tierLabel: ChemistryReport['tierLabel'] = 'Baixa';
  if (score >= 85) tierLabel = 'Lendária';
  else if (score >= 65) tierLabel = 'Forte';
  else if (score >= 45) tierLabel = 'Boa';
  else if (score >= 25) tierLabel = 'Razoável';

  const ovrBonus = Number(((score / 100) * 4.5 + moralBoost * 0.75).toFixed(1));
  const tacticalFit = calculateTacticalFit(starters, tactics);

  const baseTeamOvr = filledCount > 0 ? Number((baseOvrSum / teamSize).toFixed(1)) : 0;
  const tacticalFitFactor = 0.94 + (tacticalFit / 100) * 0.08;
  const effectiveTeamOvr =
    filledCount > 0
      ? Number(((effectiveOvrSum / teamSize) * tacticalFitFactor + ovrBonus).toFixed(1))
      : 0;

  return {
    score,
    tierLabel,
    ovrBonus,
    tacticalFit,
    effectiveTeamOvr,
    baseTeamOvr,
    links,
    outOfPositionSlots,
  };
}
