export type GameMode =
  | 'brasileirao'
  | 'kings_league'
  | 'europeu'
  | 'maiores'
  | 'selecoes'
  | 'americas';

export type TeamSize = 5 | 7 | 11;

export type FormatType = 'pontos_corridos' | 'mata_mata' | 'grupos_mata_mata';

export type Sector = 'GOL' | 'DEFENSOR' | 'MEIO-CAMPISTA' | 'ATACANTE';

export type ExactPosition =
  | 'GOL'
  | 'ZAG'
  | 'LE'
  | 'LD'
  | 'VOL'
  | 'MC'
  | 'MEI'
  | 'PE'
  | 'PD'
  | 'ATA';

export type BotPersonality =
  | 'star_hunter'
  | 'bargain_sniper'
  | 'bluffer'
  | 'defensive'
  | 'chemist'
  | 'balanced';

export type AuctionPowerType = 'scout' | 'gavel_rush' | 'smoke_bluff';

export type PlayStyle =
  | 'equilibrado'
  | 'toque_de_bola'
  | 'contra_ataque'
  | 'bola_longa'
  | 'pelas_pontas'
  | 'chute_de_fora';

export type Posture = 'atacar' | 'equilibrado' | 'defender' | 'pressao_total';

export type RoomPhase =
  | 'lobby'
  | 'auction'
  | 'trade'
  | 'market'
  | 'lineup'
  | 'championship'
  | 'results';

export type RankedTierId =
  | 'aspirante'
  | 'olheiro'
  | 'diretor'
  | 'magnata'
  | 'barao'
  | 'monarca'
  | 'rei_do_leilao';

export interface PlayerAttributes {
  ritmo: number;
  finalizacao: number;
  passe: number;
  drible: number;
  defesa: number;
  fisico: number;
}

export interface Player {
  id: string;
  name: string;
  clubId: string;
  clubName: string;
  nationality: string;
  ovr: number;
  primaryPos: ExactPosition;
  sector: Sector;
  eligibleSectors: Sector[];
  eligiblePositions: ExactPosition[];
  heightCm: number;
  shirtNumber: number;
  roleLabel: string;
  attributes: PlayerAttributes;
  mode: GameMode;
}

export interface ClubInfo {
  id: string;
  name: string;
  shortCode: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  pattern: 'stripes' | 'hoops' | 'halves' | 'diagonal' | 'solid' | 'flag';
  country: string;
  mode: GameMode;
}

export interface MysteryClues {
  nationality: string;
  sector: Sector;
  ovrRange: string;
  clubHint: string;
  topAttribute: string;
}

export interface BidRecord {
  id: string;
  managerId: string;
  managerName: string;
  amount: number;
  timestamp: number;
  isBluff?: boolean;
}

export interface AuctionLot {
  index: number;
  totalLots: number;
  player: Player;
  isMystery: boolean;
  revealed: boolean;
  clues?: MysteryClues;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  passedManagerIds: string[];
  bids: BidRecord[];
  secondsLeft: number;
  smokeBluffActive?: boolean;
  smokeBluffBy?: string;
  gavelRushBy?: string;
}

export interface AuctionHistoryEntry {
  lotIndex: number;
  player: Player;
  winnerId: string | null;
  winnerName: string | null;
  price: number;
  outcome: 'sold' | 'unsold' | 'sobra';
  isMystery: boolean;
}

export interface MarketLot {
  slotIndex: number;
  player: Player;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  passedManagerIds: string[];
  dropSelectionByManager: Record<string, string>;
  status: 'active' | 'sold' | 'unsold';
  bids: BidRecord[];
}

export interface MarketMovement {
  id: string;
  round: number;
  managerId: string;
  managerName: string;
  acquiredPlayer: Player;
  droppedPlayer: Player;
  price: number;
  timestamp: number;
}

export interface TradeOffer {
  id: string;
  fromManagerId: string;
  fromManagerName: string;
  toManagerId: string;
  toManagerName: string;
  offeredPlayerIds: string[];
  requestedPlayerIds: string[];
  cashFromSender: number; // positive: sender pays receiver; negative: receiver pays sender
  status: 'pending' | 'accepted' | 'rejected' | 'countered' | 'expired';
  message?: string;
  createdAt: number;
}

export interface SquadPlayer {
  player: Player;
  purchasePrice: number;
  acquiredVia: 'auction' | 'sobra' | 'market' | 'trade';
  slotIndex: number | null; // 0..teamSize-1 for starters, >= teamSize for bench, null for unassigned
  ovrBonus: number; // from Treino Focado
  staminaBonus: number; // from Preparo Fisico
}

export interface FormationSlot {
  index: number;
  role: ExactPosition;
  sector: Sector;
  label: string;
  x: number; // 0-100 horizontal (GK at ~10, ATA at ~86)
  y: number; // 0-100 vertical
}

export interface FormationDef {
  id: string;
  name: string;
  subtitle?: string;
  teamSize: TeamSize;
  slots: FormationSlot[];
}

export interface ChemistryLink {
  slotA: number;
  slotB: number;
  type: 'strong' | 'club' | 'nation';
  label: string;
}

export interface ChemistryReport {
  score: number; // 0..100
  tierLabel: 'Baixa' | 'Razoável' | 'Boa' | 'Forte' | 'Lendária';
  ovrBonus: number; // 0..5.0
  tacticalFit: number; // 0..99 Encaixe
  effectiveTeamOvr: number;
  baseTeamOvr: number;
  links: ChemistryLink[];
  outOfPositionSlots: number[];
}

export interface Tactics {
  formationId: string;
  playStyle: PlayStyle;
  posture: Posture;
}

export type TrainingType = 'treino_focado' | 'bicho_moral' | 'preparo_fisico';

export interface TrainingRecord {
  type: TrainingType;
  targetPlayerId?: string;
  cost: number;
  appliedAt: number;
}

export interface ManagerState {
  id: string;
  userId?: string;
  name: string;
  clubId: string;
  isBot: boolean;
  botPersonality?: BotPersonality;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  hideBudget: boolean;
  budget: number;
  squad: SquadPlayer[];
  tactics: Tactics;
  powers: Record<AuctionPowerType, number>;
  scoutedLotIndices: number[];
  moralBoost: number; // 0..2
  staminaUpgrade: boolean;
  trainingHistory: TrainingRecord[];
  unassignedPlayerIds: string[];
}

export interface RoomSettings {
  preset: 'completo' | 'classico';
  mode: GameMode;
  teamSize: TeamSize;
  format: FormatType;
  penaltiesCount: 3 | 5;
  maxManagers: number;
  poolPerManager: number;
  benchSize: 0 | 2 | 3;
  botCount: number;
  botPersonalities: BotPersonality[];
  isPublic: boolean;
  hideOvr: boolean;
  allowHideBudget: boolean;
  enableMysteryLots: boolean;
  enableAuctionPowers: boolean;
  enableTrades: boolean;
  enableMercado: boolean;
  enableMidTournamentMarket: boolean;
  enableEconomyUpgrades: boolean;
  startingFormationId: string;
}

export interface MatchPlayerState {
  player: Player;
  slotIndex: number;
  role: ExactPosition;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  stamina: number; // 0..100
  yellowCards: number;
  redCard: boolean;
  goals: number;
  assists: number;
  saves: number;
  rating: number;
  effectiveOvr: number;
}

export type MatchEventType =
  | 'kickoff'
  | 'goal'
  | 'save'
  | 'miss'
  | 'free_kick'
  | 'corner'
  | 'penalty_awarded'
  | 'yellow_card'
  | 'red_card'
  | 'substitution'
  | 'halftime'
  | 'double_goals'
  | 'kl_reinforcement'
  | 'fulltime'
  | 'shootout_start';

export interface MatchEvent {
  id: string;
  minute: number;
  type: MatchEventType;
  side: 'home' | 'away' | 'neutral';
  title: string;
  description: string;
  playerId?: string;
  playerName?: string;
  assistPlayerId?: string;
  assistPlayerName?: string;
  goalsValue?: number; // 1 or 2 during Kings League double goals
}

export interface MatchStats {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeXg: number;
  awayXg: number;
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

export type PenaltyZone = 'top_left' | 'top_center' | 'top_right' | 'bot_left' | 'bot_center' | 'bot_right';

export interface PenaltyKickRecord {
  round: number;
  side: 'home' | 'away';
  takerName: string;
  scored: boolean;
  shooterZone: PenaltyZone;
  keeperZone: PenaltyZone;
  timingScore: number;
}

export interface PenaltyState {
  active: boolean;
  isKingsLeagueShootout: boolean;
  targetKicks: number;
  currentTurn: 'home' | 'away';
  round: number;
  homeScore: number;
  awayScore: number;
  kicks: PenaltyKickRecord[];
  awaitingSide: 'home' | 'away' | null;
  shooterChoice?: { zone: PenaltyZone; timingScore: number };
  keeperChoice?: { zone: PenaltyZone };
  secondsLeft: number;
  winnerSide: 'home' | 'away' | null;
  lastOutcomeText?: string;
}

export interface MatchState {
  id: string;
  roundLabel: string;
  groupId?: 'A' | 'B';
  knockoutStage?: 'qf' | 'sf' | 'final';
  homeManagerId: string;
  awayManagerId: string;
  homeName: string;
  awayName: string;
  homeClubId: string;
  awayClubId: string;
  homeScore: number;
  awayScore: number;
  minute: number;
  maxMinutes: number; // 90 or 40 (Kings League)
  isKingsLeague: boolean;
  doubleGoalsActive: boolean;
  activeOutfieldCount: number; // used for KL 1v1 escalation
  status: 'pre_game' | 'live' | 'penalties' | 'finished';
  speed: 1 | 2 | 4;
  readyManagerIds: string[];
  preGameSecondsLeft: number;
  homePlayers: MatchPlayerState[];
  awayPlayers: MatchPlayerState[];
  homeBench: SquadPlayer[];
  awayBench: SquadPlayer[];
  homeTactics: Tactics;
  awayTactics: Tactics;
  homeChemistry: ChemistryReport;
  awayChemistry: ChemistryReport;
  ballX: number;
  ballY: number;
  ballOwnerSide: 'home' | 'away';
  events: MatchEvent[];
  stats: MatchStats;
  penalty?: PenaltyState;
  winnerManagerId: string | null;
  decidedByPenalties: boolean;
  isPausedForSetPiece?: string;
}

export interface StandingRow {
  managerId: string;
  managerName: string;
  clubId: string;
  groupId?: 'A' | 'B';
  played: number;
  wins: number;
  draws: number;
  losses: number;
  shootoutWins: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface TournamentState {
  format: FormatType;
  stage: 'groups' | 'league' | 'qf' | 'sf' | 'final' | 'completed';
  currentMatchIndex: number;
  matches: MatchState[];
  standings: StandingRow[];
  championManagerId: string | null;
  midTournamentMarketDone: boolean;
  needsMidTournamentMarket: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface RoomAward {
  title: string;
  managerName: string;
  playerName?: string;
  detail: string;
}

export interface RoomState {
  code: string;
  phase: RoomPhase;
  isRanked: boolean;
  rankedType?: 'md1_1v1' | 'copa_4';
  settings: RoomSettings;
  managers: ManagerState[];
  pool: Player[];
  auction?: {
    currentLotIndex: number;
    lot: AuctionLot | null;
    history: AuctionHistoryEntry[];
    pendingPlacementByManager: Record<string, string[]>;
  };
  trade?: {
    secondsLeft: number;
    offers: TradeOffer[];
    readyManagerIds: string[];
  };
  market?: {
    round: number; // 1..3
    totalRounds: number;
    secondsLeft: number;
    lots: MarketLot[];
    movements: MarketMovement[];
    isMidTournament: boolean;
  };
  lineup?: {
    secondsLeft: number;
    readyManagerIds: string[];
  };
  tournament?: TournamentState;
  chat: ChatMessage[];
  awards?: RoomAward[];
  createdAt: number;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  mode: GameMode;
  teamSize: TeamSize;
  format: FormatType;
  phase: RoomPhase;
  currentPlayers: number;
  maxManagers: number;
  hasBots: boolean;
}

export interface RankedProfile {
  userId: string;
  username: string;
  clubId: string;
  mmr: number;
  tier: RankedTierId;
  wins: number;
  losses: number;
  titles: number;
  matchesPlayed: number;
}

export interface UserPublic {
  id: string;
  username: string;
  email: string;
  clubId: string;
  ranked: RankedProfile;
}

export interface MatchHistoryRecord {
  id: string;
  roomCode: string;
  mode: GameMode;
  isRanked: boolean;
  placement: number;
  totalManagers: number;
  mmrDelta: number;
  championName: string;
  teamOvr: number;
  createdAt: number;
}
