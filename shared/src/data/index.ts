import type { ExactPosition, GameMode, Player, Sector, TeamSize } from '../types.js';
import { getClubsByMode } from './clubs.js';
import { PLAYERS_BRASILEIRAO } from './players_brasileirao.js';
import { PLAYERS_KINGS_LEAGUE } from './players_kings_league.js';
import { PLAYERS_EUROPEU } from './players_europeu.js';
import { PLAYERS_MAIORES } from './players_maiores.js';
import { PLAYERS_SELECOES } from './players_selecoes.js';
import { PLAYERS_AMERICAS } from './players_americas.js';

export { CLUBS, getClubById, getClubsByMode } from './clubs.js';

export function getPlayersByMode(mode: GameMode): Player[] {
  switch (mode) {
    case 'brasileirao':
      return PLAYERS_BRASILEIRAO;
    case 'kings_league':
      return PLAYERS_KINGS_LEAGUE;
    case 'europeu':
      return PLAYERS_EUROPEU;
    case 'maiores':
      return PLAYERS_MAIORES;
    case 'selecoes':
      return PLAYERS_SELECOES;
    case 'americas':
      return PLAYERS_AMERICAS;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SUPPLEMENTAL_NAMES = [
  'Gabriel Silva', 'Lucas Costa', 'Mateus Rocha', 'Pedro Henrique', 'Bruno Martins',
  'Rafael Souza', 'Thiago Almeida', 'Felipe Ribeiro', 'Rodrigo Mendes', 'Diego Santos',
  'Gustavo Lima', 'Caio Ferreira', 'André Gomes', 'Danilo Barbosa', 'Vitor Nunes',
  'Henrique Dias', 'Marcelo Teixeira', 'Leonardo Cardoso', 'Eduardo Carvalho', 'Vinícius Araujo',
];

function createSupplementalPlayers(mode: GameMode, countNeeded: number, existingCount: number): Player[] {
  const clubs = getClubsByMode(mode);
  const positions: ExactPosition[] = ['GOL', 'ZAG', 'LE', 'LD', 'VOL', 'MC', 'MEI', 'PE', 'PD', 'ATA'];
  const result: Player[] = [];
  for (let i = 0; i < countNeeded; i++) {
    const club = clubs[i % clubs.length];
    const pos = positions[i % positions.length];
    const ovr = 74 + ((i * 3) % 9);
    const sector: Sector =
      pos === 'GOL'
        ? 'GOL'
        : pos === 'ZAG' || pos === 'LE' || pos === 'LD'
        ? 'DEFENSOR'
        : pos === 'VOL' || pos === 'MC' || pos === 'MEI'
        ? 'MEIO-CAMPISTA'
        : 'ATACANTE';
    result.push({
      id: `${mode}-sup-${existingCount + i + 1}`,
      name: `${SUPPLEMENTAL_NAMES[i % SUPPLEMENTAL_NAMES.length]} ${Math.floor(i / SUPPLEMENTAL_NAMES.length) + 1}`,
      clubId: club.id,
      clubName: club.name,
      nationality: club.country,
      ovr,
      primaryPos: pos,
      sector,
      eligibleSectors: [sector],
      eligiblePositions: [pos],
      heightCm: pos === 'GOL' ? 189 : 178,
      shirtNumber: (i % 90) + 10,
      roleLabel: 'Promessa da base',
      attributes: {
        ritmo: ovr,
        finalizacao: pos === 'GOL' ? 45 : ovr - 4,
        passe: ovr - 1,
        drible: ovr - 2,
        defesa: pos === 'ATA' ? 45 : ovr - 3,
        fisico: ovr,
      },
      mode,
    });
  }
  return result;
}

/**
 * Gera um pool balanceado para o leilão garantindo goleiros, defensores,
 * meias e atacantes suficientes para todos os técnicos.
 * Se uma sala gigante (ex: 16x11) precisar de mais lotes que o elenco base,
 * gera promessas adicionais para nunca faltar jogador.
 */
export function generateAuctionPool(
  mode: GameMode,
  totalLots: number,
  teamSize: TeamSize,
  managerCount: number
): Player[] {
  let source = getPlayersByMode(mode);
  if (source.length < totalLots + 12) {
    source = [...source, ...createSupplementalPlayers(mode, totalLots + 12 - source.length, source.length)];
  }

  const gks = shuffle(source.filter((p) => p.sector === 'GOL'));
  const defs = shuffle(source.filter((p) => p.sector === 'DEFENSOR'));
  const mids = shuffle(source.filter((p) => p.sector === 'MEIO-CAMPISTA'));
  const atts = shuffle(source.filter((p) => p.sector === 'ATACANTE'));

  const minGks = Math.min(gks.length, Math.max(managerCount + 1, Math.ceil(totalLots * 0.16)));
  const ratioDef = teamSize === 11 ? 0.34 : 0.27;
  const ratioMid = teamSize === 11 ? 0.28 : 0.3;
  const minDefs = Math.min(defs.length, Math.ceil(totalLots * ratioDef));
  const minMids = Math.min(mids.length, Math.ceil(totalLots * ratioMid));

  const picked: Player[] = [
    ...gks.slice(0, minGks),
    ...defs.slice(0, minDefs),
    ...mids.slice(0, minMids),
  ];

  const pickedIds = new Set(picked.map((p) => p.id));
  for (const att of atts) {
    if (picked.length >= totalLots) break;
    if (!pickedIds.has(att.id)) {
      picked.push(att);
      pickedIds.add(att.id);
    }
  }

  if (picked.length < totalLots) {
    const remaining = shuffle(source.filter((p) => !pickedIds.has(p.id)));
    for (const p of remaining) {
      if (picked.length >= totalLots) break;
      picked.push(p);
      pickedIds.add(p.id);
    }
  }

  return shuffle(picked.slice(0, totalLots));
}
