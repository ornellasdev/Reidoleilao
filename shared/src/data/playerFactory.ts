import type { ExactPosition, GameMode, Player, PlayerAttributes, Sector } from '../types.js';
import { getClubById } from './clubs.js';
import { getSectorsForPosition } from '../constants.js';

export type CompactPlayerTuple = [
  id: string,
  name: string,
  clubId: string,
  nationality: string,
  ovr: number,
  primaryPos: ExactPosition,
  shirtNumber?: number,
  heightCm?: number,
  roleLabel?: string,
  attrOverride?: Partial<PlayerAttributes>
];

const ROLE_LABELS: Record<ExactPosition, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro central',
  LE: 'Lateral esquerdo',
  LD: 'Lateral direito',
  VOL: 'Volante marcador',
  MC: 'Meio-campista',
  MEI: 'Meia ofensivo',
  PE: 'Ponta esquerda',
  PD: 'Ponta direita',
  ATA: 'Centroavante',
};

const ELIGIBLE_POSITIONS: Record<ExactPosition, ExactPosition[]> = {
  GOL: ['GOL'],
  ZAG: ['ZAG', 'VOL'],
  LE: ['LE', 'ZAG', 'PE'],
  LD: ['LD', 'ZAG', 'PD'],
  VOL: ['VOL', 'MC', 'ZAG'],
  MC: ['MC', 'VOL', 'MEI'],
  MEI: ['MEI', 'MC', 'PE', 'PD'],
  PE: ['PE', 'MEI', 'ATA', 'PD'],
  PD: ['PD', 'MEI', 'ATA', 'PE'],
  ATA: ['ATA', 'PE', 'PD'],
};

function defaultAttributes(ovr: number, pos: ExactPosition, seed: number): PlayerAttributes {
  const jitter = (offset: number) => ((seed * 7 + offset * 13) % 7) - 3;
  const clamp = (v: number) => Math.max(40, Math.min(99, Math.round(v)));

  switch (pos) {
    case 'GOL':
      return {
        ritmo: clamp(ovr - 28 + jitter(1)),
        finalizacao: clamp(ovr - 40 + jitter(2)),
        passe: clamp(ovr - 12 + jitter(3)),
        drible: clamp(ovr - 24 + jitter(4)),
        defesa: clamp(ovr + 3 + jitter(5)),
        fisico: clamp(ovr - 2 + jitter(6)),
      };
    case 'ZAG':
      return {
        ritmo: clamp(ovr - 9 + jitter(1)),
        finalizacao: clamp(ovr - 24 + jitter(2)),
        passe: clamp(ovr - 8 + jitter(3)),
        drible: clamp(ovr - 14 + jitter(4)),
        defesa: clamp(ovr + 3 + jitter(5)),
        fisico: clamp(ovr + 2 + jitter(6)),
      };
    case 'LE':
    case 'LD':
      return {
        ritmo: clamp(ovr + 3 + jitter(1)),
        finalizacao: clamp(ovr - 14 + jitter(2)),
        passe: clamp(ovr - 3 + jitter(3)),
        drible: clamp(ovr - 2 + jitter(4)),
        defesa: clamp(ovr - 2 + jitter(5)),
        fisico: clamp(ovr - 4 + jitter(6)),
      };
    case 'VOL':
      return {
        ritmo: clamp(ovr - 5 + jitter(1)),
        finalizacao: clamp(ovr - 12 + jitter(2)),
        passe: clamp(ovr + 1 + jitter(3)),
        drible: clamp(ovr - 4 + jitter(4)),
        defesa: clamp(ovr + 2 + jitter(5)),
        fisico: clamp(ovr + 2 + jitter(6)),
      };
    case 'MC':
      return {
        ritmo: clamp(ovr - 4 + jitter(1)),
        finalizacao: clamp(ovr - 6 + jitter(2)),
        passe: clamp(ovr + 3 + jitter(3)),
        drible: clamp(ovr + 1 + jitter(4)),
        defesa: clamp(ovr - 5 + jitter(5)),
        fisico: clamp(ovr - 3 + jitter(6)),
      };
    case 'MEI':
      return {
        ritmo: clamp(ovr - 2 + jitter(1)),
        finalizacao: clamp(ovr - 1 + jitter(2)),
        passe: clamp(ovr + 4 + jitter(3)),
        drible: clamp(ovr + 4 + jitter(4)),
        defesa: clamp(ovr - 22 + jitter(5)),
        fisico: clamp(ovr - 10 + jitter(6)),
      };
    case 'PE':
    case 'PD':
      return {
        ritmo: clamp(ovr + 5 + jitter(1)),
        finalizacao: clamp(ovr - 2 + jitter(2)),
        passe: clamp(ovr - 3 + jitter(3)),
        drible: clamp(ovr + 4 + jitter(4)),
        defesa: clamp(ovr - 28 + jitter(5)),
        fisico: clamp(ovr - 9 + jitter(6)),
      };
    case 'ATA':
      return {
        ritmo: clamp(ovr - 1 + jitter(1)),
        finalizacao: clamp(ovr + 4 + jitter(2)),
        passe: clamp(ovr - 9 + jitter(3)),
        drible: clamp(ovr - 2 + jitter(4)),
        defesa: clamp(ovr - 34 + jitter(5)),
        fisico: clamp(ovr + 1 + jitter(6)),
      };
  }
}

export function buildPlayers(mode: GameMode, rows: CompactPlayerTuple[]): Player[] {
  return rows.map((row, idx) => {
    const [id, name, clubId, nationality, ovr, primaryPos, shirtNumber, heightCm, roleLabel, attrOverride] = row;
    const club = getClubById(clubId);
    const sector = getSectorsForPosition(primaryPos);
    const eligiblePositions = ELIGIBLE_POSITIONS[primaryPos];
    const eligibleSectors = Array.from(new Set<Sector>(eligiblePositions.map(getSectorsForPosition)));
    const baseAttrs = defaultAttributes(ovr, primaryPos, idx + 11);

    return {
      id,
      name,
      clubId,
      clubName: club.name,
      nationality,
      ovr,
      primaryPos,
      sector,
      eligibleSectors,
      eligiblePositions,
      heightCm: heightCm ?? (primaryPos === 'GOL' ? 190 : primaryPos === 'ZAG' ? 186 : 177),
      shirtNumber: shirtNumber ?? ((idx % 29) + 1),
      roleLabel: roleLabel ?? ROLE_LABELS[primaryPos],
      attributes: { ...baseAttrs, ...attrOverride },
      mode,
    };
  });
}
