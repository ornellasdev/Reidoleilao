import type {
  BotPersonality,
  ExactPosition,
  FormationDef,
  GameMode,
  PlayStyle,
  Posture,
  RankedTierId,
  RoomSettings,
  Sector,
  TeamSize,
  TrainingType,
} from './types.js';

export const STARTING_BUDGET = 100;
export const AUCTION_LOT_SECONDS = 10;
export const AUCTION_URGENT_RESET_SECONDS = 3;
export const MARKET_ROUND_SECONDS = 45;
export const TRADE_WINDOW_SECONDS = 90;
export const LINEUP_SECONDS = 90;

export const GAME_MODES: Array<{
  id: GameMode;
  name: string;
  badge: string;
  description: string;
  allowedTeamSizes: TeamSize[];
  defaultTeamSize: TeamSize;
  featuredNames: string[];
}> = [
  {
    id: 'brasileirao',
    name: 'Brasileirão',
    badge: 'Série A & Clássicos',
    description: 'Estrelas e destaques dos maiores clubes do futebol brasileiro em disputa acirrada.',
    allowedTeamSizes: [5, 11],
    defaultTeamSize: 5,
    featuredNames: ['Arrascaeta', 'Estêvão', 'Pedro', 'Hulk'],
  },
  {
    id: 'kings_league',
    name: 'Kings League',
    badge: '7x7 Especial',
    description: 'Regras oficiais: 40 minutos, escalada 1x1 até 7x7, gols dobrados no fim e shootout.',
    allowedTeamSizes: [7],
    defaultTeamSize: 7,
    featuredNames: ['Kelvin Oliveira', 'Lipão', 'Leleti', 'Andreas'],
  },
  {
    id: 'europeu',
    name: 'Futebol Europeu',
    badge: 'Elite da Europa',
    description: 'Os craques das principais potências europeias: Real Madrid, City, Bayern, Arsenal e mais.',
    allowedTeamSizes: [5, 11],
    defaultTeamSize: 5,
    featuredNames: ['Mbappé', 'Vinícius Jr.', 'Haaland', 'Yamal'],
  },
  {
    id: 'maiores',
    name: 'Os Maiores',
    badge: 'Lendas no Auge',
    description: 'Ícones históricos de todas as eras no auge físico e técnico. Só lenda no leilão.',
    allowedTeamSizes: [5, 11],
    defaultTeamSize: 5,
    featuredNames: ['Pelé', 'Maradona', 'Messi', 'Ronaldo Fenômeno'],
  },
  {
    id: 'selecoes',
    name: 'Seleções',
    badge: 'Copa do Mundo',
    description: 'Monte sua seleção escolhendo escudos nacionais e busque química perfeita por país.',
    allowedTeamSizes: [5, 11],
    defaultTeamSize: 5,
    featuredNames: ['Bellingham', 'Rodri', 'Raphinha', 'Lautaro'],
  },
  {
    id: 'americas',
    name: 'Américas',
    badge: 'Sul & Norte',
    description: 'Da Libertadores à MLS: craques do continente americano reunidos em um único leilão.',
    allowedTeamSizes: [5, 11],
    defaultTeamSize: 5,
    featuredNames: ['Messi', 'Savinho', 'Almada', 'James Rodríguez'],
  },
];

export const FORMATIONS: FormationDef[] = [
  // 5v5 Formations (1 GK + 4)
  {
    id: '5-1-2-1',
    name: '1-2-1',
    subtitle: 'Equilibrada',
    teamSize: 5,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 10, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 32, y: 50 },
      { index: 2, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 26 },
      { index: 3, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 74 },
      { index: 4, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 50 },
    ],
  },
  {
    id: '5-1-1-2',
    name: '1-1-2',
    subtitle: 'Ofensiva',
    teamSize: 5,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 10, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 30, y: 50 },
      { index: 2, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 54, y: 50 },
      { index: 3, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 80, y: 30 },
      { index: 4, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 80, y: 70 },
    ],
  },
  {
    id: '5-2-1-1',
    name: '2-1-1',
    subtitle: 'Sólida',
    teamSize: 5,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 10, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 32, y: 30 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 32, y: 70 },
      { index: 3, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 58, y: 50 },
      { index: 4, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 50 },
    ],
  },
  {
    id: '5-2-0-2',
    name: '2-0-2',
    subtitle: 'Direta',
    teamSize: 5,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 10, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 34, y: 30 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 34, y: 70 },
      { index: 3, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 78, y: 30 },
      { index: 4, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 78, y: 70 },
    ],
  },
  {
    id: '5-1-3',
    name: '1-3',
    subtitle: 'Tudo ou nada',
    teamSize: 5,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 10, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 28, y: 50 },
      { index: 2, role: 'PE', sector: 'ATACANTE', label: 'ATA', x: 76, y: 20 },
      { index: 3, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 84, y: 50 },
      { index: 4, role: 'PD', sector: 'ATACANTE', label: 'ATA', x: 76, y: 80 },
    ],
  },
  {
    id: '5-3-1',
    name: '3-1',
    subtitle: 'Retranca',
    teamSize: 5,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 10, y: 50 },
      { index: 1, role: 'LE', sector: 'DEFENSOR', label: 'DEF', x: 32, y: 20 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 28, y: 50 },
      { index: 3, role: 'LD', sector: 'DEFENSOR', label: 'DEF', x: 32, y: 80 },
      { index: 4, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 78, y: 50 },
    ],
  },

  // 7v7 Kings League Formations (1 GK + 6)
  {
    id: '7-2-2-2',
    name: '2-2-2',
    subtitle: 'Clássica 7x7',
    teamSize: 7,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 9, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 30, y: 30 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 30, y: 70 },
      { index: 3, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 54, y: 28 },
      { index: 4, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 54, y: 72 },
      { index: 5, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 80, y: 32 },
      { index: 6, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 80, y: 68 },
    ],
  },
  {
    id: '7-2-3-1',
    name: '2-3-1',
    subtitle: 'Controle de meio',
    teamSize: 7,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 9, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 29, y: 32 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 29, y: 68 },
      { index: 3, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 52, y: 20 },
      { index: 4, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 50 },
      { index: 5, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 52, y: 80 },
      { index: 6, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 50 },
    ],
  },
  {
    id: '7-3-2-1',
    name: '3-2-1',
    subtitle: 'Defensiva',
    teamSize: 7,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 9, y: 50 },
      { index: 1, role: 'LE', sector: 'DEFENSOR', label: 'DEF', x: 30, y: 20 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 27, y: 50 },
      { index: 3, role: 'LD', sector: 'DEFENSOR', label: 'DEF', x: 30, y: 80 },
      { index: 4, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 32 },
      { index: 5, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 68 },
      { index: 6, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 50 },
    ],
  },
  {
    id: '7-1-2-3',
    name: '1-2-3',
    subtitle: 'Pressão Kings',
    teamSize: 7,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 9, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'DEF', x: 28, y: 50 },
      { index: 2, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 50, y: 32 },
      { index: 3, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 50, y: 68 },
      { index: 4, role: 'PE', sector: 'ATACANTE', label: 'ATA', x: 78, y: 20 },
      { index: 5, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 84, y: 50 },
      { index: 6, role: 'PD', sector: 'ATACANTE', label: 'ATA', x: 78, y: 80 },
    ],
  },

  // 11v11 Formations (1 GK + 10)
  {
    id: '11-4-3-3',
    name: '4-3-3',
    subtitle: 'Ofensiva moderna',
    teamSize: 11,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 8, y: 50 },
      { index: 1, role: 'LE', sector: 'DEFENSOR', label: 'LE', x: 26, y: 15 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 24, y: 38 },
      { index: 3, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 24, y: 62 },
      { index: 4, role: 'LD', sector: 'DEFENSOR', label: 'LD', x: 26, y: 85 },
      { index: 5, role: 'VOL', sector: 'MEIO-CAMPISTA', label: 'VOL', x: 46, y: 50 },
      { index: 6, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MC', x: 54, y: 26 },
      { index: 7, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 54, y: 74 },
      { index: 8, role: 'PE', sector: 'ATACANTE', label: 'PE', x: 78, y: 18 },
      { index: 9, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 84, y: 50 },
      { index: 10, role: 'PD', sector: 'ATACANTE', label: 'PD', x: 78, y: 82 },
    ],
  },
  {
    id: '11-4-4-2',
    name: '4-4-2',
    subtitle: 'Tradicional',
    teamSize: 11,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 8, y: 50 },
      { index: 1, role: 'LE', sector: 'DEFENSOR', label: 'LE', x: 26, y: 15 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 24, y: 38 },
      { index: 3, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 24, y: 62 },
      { index: 4, role: 'LD', sector: 'DEFENSOR', label: 'LD', x: 26, y: 85 },
      { index: 5, role: 'VOL', sector: 'MEIO-CAMPISTA', label: 'VOL', x: 48, y: 36 },
      { index: 6, role: 'VOL', sector: 'MEIO-CAMPISTA', label: 'VOL', x: 48, y: 64 },
      { index: 7, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 16 },
      { index: 8, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 56, y: 84 },
      { index: 9, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 35 },
      { index: 10, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 65 },
    ],
  },
  {
    id: '11-4-2-3-1',
    name: '4-2-3-1',
    subtitle: 'Controle total',
    teamSize: 11,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 8, y: 50 },
      { index: 1, role: 'LE', sector: 'DEFENSOR', label: 'LE', x: 25, y: 15 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 23, y: 38 },
      { index: 3, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 23, y: 62 },
      { index: 4, role: 'LD', sector: 'DEFENSOR', label: 'LD', x: 25, y: 85 },
      { index: 5, role: 'VOL', sector: 'MEIO-CAMPISTA', label: 'VOL', x: 44, y: 34 },
      { index: 6, role: 'VOL', sector: 'MEIO-CAMPISTA', label: 'VOL', x: 44, y: 66 },
      { index: 7, role: 'PE', sector: 'ATACANTE', label: 'PE', x: 64, y: 18 },
      { index: 8, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 64, y: 50 },
      { index: 9, role: 'PD', sector: 'ATACANTE', label: 'PD', x: 64, y: 82 },
      { index: 10, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 85, y: 50 },
    ],
  },
  {
    id: '11-3-5-2',
    name: '3-5-2',
    subtitle: 'Alas e dupla',
    teamSize: 11,
    slots: [
      { index: 0, role: 'GOL', sector: 'GOL', label: 'GOL', x: 8, y: 50 },
      { index: 1, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 24, y: 24 },
      { index: 2, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 22, y: 50 },
      { index: 3, role: 'ZAG', sector: 'DEFENSOR', label: 'ZAG', x: 24, y: 76 },
      { index: 4, role: 'LE', sector: 'DEFENSOR', label: 'LE', x: 48, y: 14 },
      { index: 5, role: 'VOL', sector: 'MEIO-CAMPISTA', label: 'VOL', x: 46, y: 38 },
      { index: 6, role: 'MEI', sector: 'MEIO-CAMPISTA', label: 'MEI', x: 58, y: 50 },
      { index: 7, role: 'MC', sector: 'MEIO-CAMPISTA', label: 'MC', x: 46, y: 62 },
      { index: 8, role: 'LD', sector: 'DEFENSOR', label: 'LD', x: 48, y: 86 },
      { index: 9, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 35 },
      { index: 10, role: 'ATA', sector: 'ATACANTE', label: 'ATA', x: 82, y: 65 },
    ],
  },
];

export const PLAY_STYLES: Array<{
  id: PlayStyle;
  name: string;
  description: string;
  weights: { ritmo: number; finalizacao: number; passe: number; drible: number; defesa: number; fisico: number };
}> = [
  {
    id: 'equilibrado',
    name: 'Jogo equilibrado',
    description: 'Distribui posse, marcação e infiltrações sem expor nenhum setor.',
    weights: { ritmo: 1, finalizacao: 1, passe: 1, drible: 1, defesa: 1, fisico: 1 },
  },
  {
    id: 'toque_de_bola',
    name: 'Toque de bola',
    description: 'Posse paciente e tabelas curtas. Premia meias e zagueiros técnicos.',
    weights: { ritmo: 0.7, finalizacao: 0.9, passe: 1.6, drible: 1.4, defesa: 0.8, fisico: 0.6 },
  },
  {
    id: 'contra_ataque',
    name: 'Contra-ataque',
    description: 'Linhas compactas e transição veloz nas costas da defesa adversária.',
    weights: { ritmo: 1.6, finalizacao: 1.2, passe: 0.9, drible: 1.1, defesa: 1.2, fisico: 0.9 },
  },
  {
    id: 'bola_longa',
    name: 'Bola longa',
    description: 'Ligação direta para pivôs fortes e chutes de segunda bola.',
    weights: { ritmo: 0.9, finalizacao: 1.3, passe: 1.1, drible: 0.6, defesa: 1.1, fisico: 1.6 },
  },
  {
    id: 'pelas_pontas',
    name: 'Jogo pelas pontas',
    description: 'Amplitude máxima com dribles no 1x1 e cruzamentos para a área.',
    weights: { ritmo: 1.5, finalizacao: 1.0, passe: 1.1, drible: 1.5, defesa: 0.7, fisico: 0.8 },
  },
  {
    id: 'chute_de_fora',
    name: 'Chute de fora',
    description: 'Arrisca finalizações de média distância contra defesas fechadas.',
    weights: { ritmo: 0.8, finalizacao: 1.6, passe: 1.2, drible: 1.0, defesa: 0.8, fisico: 1.1 },
  },
];

export const POSTURES: Array<{
  id: Posture;
  name: string;
  description: string;
  attackMod: number;
  defenseMod: number;
  staminaDrainMod: number;
  foulMod: number;
}> = [
  {
    id: 'defender',
    name: 'Defender',
    description: 'Bloco baixo para segurar resultado e gastar menos fôlego.',
    attackMod: 0.84,
    defenseMod: 1.18,
    staminaDrainMod: 0.82,
    foulMod: 0.85,
  },
  {
    id: 'equilibrado',
    name: 'Equilibrado',
    description: 'Ritmo natural entre marcação e ataque.',
    attackMod: 1.0,
    defenseMod: 1.0,
    staminaDrainMod: 1.0,
    foulMod: 1.0,
  },
  {
    id: 'atacar',
    name: 'Atacar',
    description: 'Adianta as linhas para criar mais chances e pressionar.',
    attackMod: 1.15,
    defenseMod: 0.88,
    staminaDrainMod: 1.15,
    foulMod: 1.1,
  },
  {
    id: 'pressao_total',
    name: 'Pressão total',
    description: 'Abafa o rival na saída de bola. Alto desgaste físico e risco de faltas.',
    attackMod: 1.26,
    defenseMod: 0.78,
    staminaDrainMod: 1.38,
    foulMod: 1.35,
  },
];

export const RANKED_TIERS: Array<{
  id: RankedTierId;
  name: string;
  minMmr: number;
  color: string;
  bgColor: string;
  description: string;
}> = [
  { id: 'aspirante', name: 'Aspirante', minMmr: 0, color: '#78716C', bgColor: '#F5F5F4', description: 'Iniciando no salão de leilões.' },
  { id: 'olheiro', name: 'Olheiro', minMmr: 1050, color: '#15803D', bgColor: '#DCFCE7', description: 'Enxerga talento onde ninguém vê.' },
  { id: 'diretor', name: 'Diretor', minMmr: 1200, color: '#0369A1', bgColor: '#E0F2FE', description: 'Gerencia elenco e caixa com frieza.' },
  { id: 'magnata', name: 'Magnata', minMmr: 1400, color: '#7E22CE', bgColor: '#F3E8FF', description: 'Domina os grandes lances da rodada.' },
  { id: 'barao', name: 'Barão', minMmr: 1650, color: '#B45309', bgColor: '#FEF3C7', description: 'Respeitado em toda mesa de negociação.' },
  { id: 'monarca', name: 'Monarca', minMmr: 1900, color: '#BE123C', bgColor: '#FFE4E6', description: 'Tática refinada e sangue frio nos pênaltis.' },
  { id: 'rei_do_leilao', name: 'Rei do Leilão', minMmr: 2200, color: '#D4A017', bgColor: '#FEF9C3', description: 'A elite absoluta do martelo e da prancheta.' },
];

export const BOT_PERSONALITIES: Array<{
  id: BotPersonality;
  name: string;
  shortTag: string;
  description: string;
  coachNames: string[];
}> = [
  {
    id: 'star_hunter',
    name: 'Caçador de Craques',
    shortTag: 'Craques',
    description: 'Abre o cofre por jogadores 85+ e economiza nas vagas restantes.',
    coachNames: ['Telê Bot', 'Zico Bot', 'Pep Bot', 'Ancelotti Bot'],
  },
  {
    id: 'bargain_sniper',
    name: 'Sniper de Barganha',
    shortTag: 'Barganha',
    description: 'Espera os adversários gastarem tudo e domina a segunda metade.',
    coachNames: ['Sabella Bot', 'Bielsa Bot', 'Klopp Bot', 'Muricy Bot'],
  },
  {
    id: 'bluffer',
    name: 'Blefador',
    shortTag: 'Blefe',
    description: 'Pressiona lances em posições que o rival precisa para drenar caixa.',
    coachNames: ['Mourinho Bot', 'Simeone Bot', 'Renato Bot', 'Luxa Bot'],
  },
  {
    id: 'defensive',
    name: 'Muralha Tática',
    shortTag: 'Defesa',
    description: 'Prioriza goleiro de elite e zagueiros sólidos antes de atacar.',
    coachNames: ['Tite Bot', 'Felipão Bot', 'Capello Bot', 'Conte Bot'],
  },
  {
    id: 'chemist',
    name: 'Mestre da Química',
    shortTag: 'Química',
    description: 'Paga mais caro por atletas do mesmo clube ou país para gerar elos.',
    coachNames: ['Guardiola Bot', 'Xabi Bot', 'Diniz Bot', 'Filipe Bot'],
  },
  {
    id: 'balanced',
    name: 'Estrategista',
    shortTag: 'Equilíbrio',
    description: 'Distribui R$ 100 de forma regular para montar um time sem pontos fracos.',
    coachNames: ['Abel Bot', 'Vojvoda Bot', 'Arteta Bot', 'Scaloni Bot'],
  },
];

export const TRAINING_CATALOG: Record<
  TrainingType,
  { name: string; cost: number; description: string; shortEffect: string }
> = {
  treino_focado: {
    name: 'Treino Focado',
    cost: 5,
    description: 'Aumenta +2 de OVR permanente em um jogador escolhido (máx. +4 por jogador).',
    shortEffect: '+2 OVR permanente',
  },
  preparo_fisico: {
    name: 'Preparo Físico',
    cost: 6,
    description: 'Reduz em 25% a perda de fôlego de todo o elenco durante os jogos.',
    shortEffect: '-25% fadiga no time',
  },
  bicho_moral: {
    name: 'Bicho / Moral',
    cost: 8,
    description: 'Premiação de vestiário: +2 pontos efetivos coletivos e recuperação extra.',
    shortEffect: '+2 Moral coletiva',
  },
};

export const AUCTION_POWERS_INFO: Record<
  'scout' | 'gavel_rush' | 'smoke_bluff',
  { name: string; description: string; initialCount: number }
> = {
  scout: {
    name: 'Olheiro Secreto',
    description: 'Revela antes dos rivais um lote misterioso ou a avaliação real do jogador.',
    initialCount: 2,
  },
  gavel_rush: {
    name: 'Martelada Rápida',
    description: 'Corta o relógio do lote atual para 3s (1x por leilão). Use quando estiver liderando!',
    initialCount: 1,
  },
  smoke_bluff: {
    name: 'Cortina de Fumaça',
    description: 'Oculta seu nome no lance atual por 5s para mascarar sua estratégia.',
    initialCount: 1,
  },
};

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  preset: 'completo',
  mode: 'brasileirao',
  teamSize: 5,
  format: 'mata_mata',
  penaltiesCount: 3,
  maxManagers: 4,
  poolPerManager: 7,
  benchSize: 2,
  botCount: 3,
  botPersonalities: ['star_hunter', 'bargain_sniper', 'chemist'],
  isPublic: false,
  hideOvr: false,
  allowHideBudget: true,
  enableMysteryLots: true,
  enableAuctionPowers: true,
  enableTrades: true,
  enableMercado: true,
  enableMidTournamentMarket: true,
  enableEconomyUpgrades: true,
  startingFormationId: '5-1-2-1',
};

export function getFormationsForTeamSize(teamSize: TeamSize): FormationDef[] {
  return FORMATIONS.filter((f) => f.teamSize === teamSize);
}

export function getFormationById(id: string, teamSize: TeamSize): FormationDef {
  return (
    FORMATIONS.find((f) => f.id === id && f.teamSize === teamSize) ||
    getFormationsForTeamSize(teamSize)[0]
  );
}

export function getTierForMmr(mmr: number) {
  let current = RANKED_TIERS[0];
  for (const tier of RANKED_TIERS) {
    if (mmr >= tier.minMmr) {
      current = tier;
    }
  }
  return current;
}

export function getSectorsForPosition(pos: ExactPosition): Sector {
  if (pos === 'GOL') return 'GOL';
  if (pos === 'ZAG' || pos === 'LE' || pos === 'LD') return 'DEFENSOR';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'MEIO-CAMPISTA';
  return 'ATACANTE';
}
