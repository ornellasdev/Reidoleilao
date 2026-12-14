import crypto from 'node:crypto';
import type { Server } from 'socket.io';
import {
  AUCTION_LOT_SECONDS,
  AUCTION_POWERS_INFO,
  AUCTION_URGENT_RESET_SECONDS,
  BOT_PERSONALITIES,
  calculateChemistry,
  computeAuctionAwards,
  computeLeftoverAssignments,
  createMatchState,
  createTournamentState,
  decideBotAuctionBid,
  decideBotMarketBid,
  decideBotMatchAdjustment,
  DEFAULT_ROOM_SETTINGS,
  evaluateBotTradeOffer,
  findBestAvailableSlot,
  generateAuctionPool,
  generateMysteryClues,
  getClubsByMode,
  getFormationById,
  getPlayersByMode,
  getTargetSquadSize,
  initPenaltyShootout,
  LINEUP_SECONDS,
  MARKET_ROUND_SECONDS,
  optimizeBotLineup,
  recordMatchCompletion,
  resolvePenaltyKick,
  sortStandings,
  STARTING_BUDGET,
  stepMatchTick,
  TRADE_WINDOW_SECONDS,
  TRAINING_CATALOG,
  validateBid,
  applyLiveSubstitution,
  applyLiveTactics,
  type AuctionHistoryEntry,
  type AuctionPowerType,
  type BotPersonality,
  type ManagerState,
  type MarketLot,
  type MatchState,
  type PenaltyZone,
  type Player,
  type PublicRoomSummary,
  type RoomSettings,
  type RoomState,
  type Tactics,
  type TradeOffer,
  type TrainingType,
} from '@rei-do-leilao/shared';
import type { RankedService } from '../ranked/rankedService.js';

interface InternalRoom {
  state: RoomState;
  timers: {
    main?: ReturnType<typeof setInterval>;
    bot?: ReturnType<typeof setTimeout>;
  };
  socketByManagerId: Map<string, string>;
  rankedRecorded: boolean;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sanitizeText(raw: string, maxLen = 120): string {
  return raw
    .replace(/https?:\/\/\S+/gi, '[link]')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private rankedQueue: Array<{
    socketId: string;
    userId?: string;
    name: string;
    clubId: string;
    mmr: number;
    type: 'md1_1v1' | 'copa_4';
  }> = [];

  constructor(private io: Server, private rankedService: RankedService) {}

  getOnlineCount(): number {
    let total = 0;
    for (const r of this.rooms.values()) {
      total += r.state.managers.filter((m) => !m.isBot && m.isConnected).length;
    }
    return Math.max(1, total + this.rankedQueue.length);
  }

  listPublicRooms(): PublicRoomSummary[] {
    const out: PublicRoomSummary[] = [];
    for (const { state } of this.rooms.values()) {
      if (!state.settings.isPublic) continue;
      if (state.phase === 'results') continue;
      const host = state.managers.find((m) => m.isHost) || state.managers[0];
      out.push({
        code: state.code,
        hostName: host?.name || 'Anfitrião',
        mode: state.settings.mode,
        teamSize: state.settings.teamSize,
        format: state.settings.format,
        phase: state.phase,
        currentPlayers: state.managers.length,
        maxManagers: state.settings.maxManagers,
        hasBots: state.managers.some((m) => m.isBot),
      });
    }
    return out;
  }

  getRoom(code: string): RoomState | null {
    return this.rooms.get(code.toUpperCase())?.state ?? null;
  }

  createRoom(params: {
    hostName: string;
    hostUserId?: string;
    hostClubId?: string;
    settings?: Partial<RoomSettings>;
    isRanked?: boolean;
    rankedType?: 'md1_1v1' | 'copa_4';
  }): { room: RoomState; hostManagerId: string } {
    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();

    const merged: RoomSettings = { ...DEFAULT_ROOM_SETTINGS, ...params.settings };
    if (merged.mode === 'kings_league') {
      merged.teamSize = 7;
    } else if (merged.teamSize === 7) {
      merged.teamSize = 5;
    }
    const defaultFormation = getFormationById(merged.startingFormationId, merged.teamSize);
    merged.startingFormationId = defaultFormation.id;

    if (merged.preset === 'classico') {
      merged.benchSize = 0;
      merged.enableMysteryLots = false;
      merged.enableAuctionPowers = false;
      merged.enableTrades = false;
      merged.enableMidTournamentMarket = false;
      merged.enableEconomyUpgrades = false;
    }

    const clubs = getClubsByMode(merged.mode);
    const hostClubId =
      params.hostClubId && clubs.some((c) => c.id === params.hostClubId)
        ? params.hostClubId
        : clubs[0].id;

    const hostManager = this.buildManager({
      name: sanitizeText(params.hostName, 20) || 'Técnico Rei',
      userId: params.hostUserId,
      clubId: hostClubId,
      isBot: false,
      isHost: true,
      settings: merged,
    });

    const managers: ManagerState[] = [hostManager];

    // Add requested bots up to maxManagers - 1
    const botsToAdd = Math.min(merged.botCount, Math.max(0, merged.maxManagers - 1));
    for (let i = 0; i < botsToAdd; i++) {
      const personality =
        merged.botPersonalities[i % Math.max(1, merged.botPersonalities.length)] || 'balanced';
      managers.push(this.buildBot(personality, i, merged, managers));
    }

    const state: RoomState = {
      code,
      phase: 'lobby',
      isRanked: Boolean(params.isRanked),
      rankedType: params.rankedType,
      settings: merged,
      managers,
      pool: [],
      chat: [
        {
          id: `sys-${Date.now()}`,
          senderId: 'system',
          senderName: 'Mesa do Leilão',
          text: `Sala ${code} criada! Escolha seu escudo e prepare os lances.`,
          timestamp: Date.now(),
          isSystem: true,
        },
      ],
      createdAt: Date.now(),
    };

    this.rooms.set(code, {
      state,
      timers: {},
      socketByManagerId: new Map(),
      rankedRecorded: false,
    });

    return { room: state, hostManagerId: hostManager.id };
  }

  joinRoom(params: {
    code: string;
    name: string;
    userId?: string;
    clubId?: string;
    managerId?: string;
  }): { room: RoomState; managerId: string; isSpectator: boolean } {
    const internal = this.rooms.get(params.code.toUpperCase());
    if (!internal) throw new Error('Sala não encontrada.');
    const state = internal.state;

    // Reconnect existing manager if managerId or userId matches
    const existing = state.managers.find(
      (m) =>
        !m.isBot &&
        ((params.managerId && m.id === params.managerId) ||
          (params.userId && m.userId === params.userId))
    );
    if (existing) {
      existing.isConnected = true;
      return { room: state, managerId: existing.id, isSpectator: false };
    }

    if (state.phase !== 'lobby') {
      // Join as spectator
      return { room: state, managerId: `spec-${crypto.randomUUID().slice(0, 8)}`, isSpectator: true };
    }

    // If room is full, try replacing a bot if any
    if (state.managers.length >= state.settings.maxManagers) {
      const botIdx = state.managers.findIndex((m) => m.isBot);
      if (botIdx !== -1) {
        state.managers.splice(botIdx, 1);
      } else {
        throw new Error('Sala lotada.');
      }
    }

    const clubs = getClubsByMode(state.settings.mode);
    const usedClubs = new Set(state.managers.map((m) => m.clubId));
    const freeClub = clubs.find((c) => !usedClubs.has(c.id)) || clubs[0];
    const mgr = this.buildManager({
      name: sanitizeText(params.name, 20) || `Técnico ${state.managers.length + 1}`,
      userId: params.userId,
      clubId: params.clubId && clubs.some((c) => c.id === params.clubId) ? params.clubId : freeClub.id,
      isBot: false,
      isHost: false,
      settings: state.settings,
    });
    state.managers.push(mgr);
    this.addSystemChat(state, `${mgr.name} entrou na sala.`);
    this.broadcastRoom(state.code);

    return { room: state, managerId: mgr.id, isSpectator: false };
  }

  attachSocket(code: string, managerId: string, socketId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    internal.socketByManagerId.set(managerId, socketId);
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (mgr) {
      mgr.isConnected = true;
    }
    this.broadcastRoom(internal.state.code);
  }

  handleDisconnect(socketId: string): void {
    // Remove from ranked queue
    this.rankedQueue = this.rankedQueue.filter((q) => q.socketId !== socketId);

    for (const internal of this.rooms.values()) {
      for (const [mgrId, sId] of internal.socketByManagerId.entries()) {
        if (sId === socketId) {
          const mgr = internal.state.managers.find((m) => m.id === mgrId);
          if (mgr) mgr.isConnected = false;
          this.broadcastRoom(internal.state.code);
        }
      }
    }
  }

  // ================= LOBBY ACTIONS =================

  selectClub(code: string, managerId: string, clubId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'lobby') return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return;
    mgr.clubId = clubId;
    this.broadcastRoom(code);
  }

  toggleReady(code: string, managerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'lobby') return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return;
    mgr.isReady = !mgr.isReady;
    this.broadcastRoom(code);
  }

  addBotToLobby(code: string, managerId: string, personality: BotPersonality = 'balanced'): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'lobby') return;
    const host = internal.state.managers.find((m) => m.id === managerId);
    if (!host?.isHost) return;
    if (internal.state.managers.length >= internal.state.settings.maxManagers) return;

    const bot = this.buildBot(personality, internal.state.managers.length, internal.state.settings, internal.state.managers);
    internal.state.managers.push(bot);
    this.addSystemChat(internal.state, `${bot.name} (${personality}) entrou como bot.`);
    this.broadcastRoom(code);
  }

  removeManagerFromLobby(code: string, requesterId: string, targetId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'lobby') return;
    const host = internal.state.managers.find((m) => m.id === requesterId);
    if (!host?.isHost || requesterId === targetId) return;
    internal.state.managers = internal.state.managers.filter((m) => m.id !== targetId);
    this.broadcastRoom(code);
  }

  updateFormation(code: string, managerId: string, formationId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return;
    const def = getFormationById(formationId, internal.state.settings.teamSize);
    mgr.tactics.formationId = def.id;
    this.broadcastRoom(code);
  }

  toggleHideBudget(code: string, managerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.settings.allowHideBudget) return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return;
    mgr.hideBudget = !mgr.hideBudget;
    this.broadcastRoom(code);
  }

  sendChat(code: string, managerId: string, text: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    const clean = sanitizeText(text, 120);
    if (!clean) return;
    internal.state.chat.push({
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: managerId,
      senderName: mgr?.name || 'Visitante',
      text: clean,
      timestamp: Date.now(),
    });
    if (internal.state.chat.length > 60) {
      internal.state.chat.shift();
    }
    this.broadcastRoom(code);
  }

  // ================= START & AUCTION PHASE =================

  startAuction(code: string, requesterId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'lobby') return;
    const host = internal.state.managers.find((m) => m.id === requesterId);
    if (!host?.isHost) return;
    if (internal.state.managers.length < 2) {
      throw new Error('São necessários pelo menos 2 técnicos para iniciar.');
    }

    const state = internal.state;
    const targetPerMgr = getTargetSquadSize(state.settings.teamSize, state.settings.benchSize);
    const desiredLots = Math.max(
      state.managers.length * targetPerMgr + 2,
      state.managers.length * state.settings.poolPerManager
    );
    state.pool = generateAuctionPool(
      state.settings.mode,
      desiredLots,
      state.settings.teamSize,
      state.managers.length
    );

    state.phase = 'auction';
    state.auction = {
      currentLotIndex: 0,
      lot: null,
      history: [],
      pendingPlacementByManager: {},
    };

    this.addSystemChat(state, 'O leilão começou! Boa sorte nos lances.');
    this.openAuctionLot(internal, 0);
  }

  private openAuctionLot(internal: InternalRoom, lotIndex: number): void {
    this.clearTimers(internal);
    const state = internal.state;
    const auction = state.auction!;

    // Check if everyone is already full
    const targetSize = getTargetSquadSize(state.settings.teamSize, state.settings.benchSize);
    const someoneNeedsPlayers = state.managers.some((m) => m.squad.length < targetSize);

    if (!someoneNeedsPlayers || lotIndex >= state.pool.length) {
      this.finishAuctionPhase(internal);
      return;
    }

    const player = state.pool[lotIndex];
    const isMystery =
      state.settings.enableMysteryLots && lotIndex > 0 && lotIndex % 4 === 2;

    auction.currentLotIndex = lotIndex;
    auction.lot = {
      index: lotIndex,
      totalLots: state.pool.length,
      player,
      isMystery,
      revealed: !isMystery,
      clues: isMystery ? generateMysteryClues(player) : undefined,
      currentBid: 0,
      highestBidderId: null,
      highestBidderName: null,
      passedManagerIds: state.managers
        .filter((m) => m.squad.length >= targetSize)
        .map((m) => m.id),
      bids: [],
      secondsLeft: AUCTION_LOT_SECONDS,
    };

    this.broadcastRoom(state.code);

    internal.timers.main = setInterval(() => {
      const lot = state.auction?.lot;
      if (!lot) return;
      lot.secondsLeft--;

      // Trigger bot evaluations
      if (lot.secondsLeft > 0) {
        this.runBotAuctionStep(internal);
      }

      if (lot.secondsLeft <= 0) {
        this.closeCurrentAuctionLot(internal);
      } else {
        this.broadcastRoom(state.code);
      }
    }, 1000);
  }

  private runBotAuctionStep(internal: InternalRoom): void {
    const state = internal.state;
    const lot = state.auction?.lot;
    if (!lot) return;

    const bots = state.managers.filter(
      (m) => m.isBot && !lot.passedManagerIds.includes(m.id) && lot.highestBidderId !== m.id
    );
    if (bots.length === 0) return;

    // Shuffle bots so no single bot always jumps first
    const pickedBot = bots[Math.floor(Math.random() * bots.length)];
    const decision = decideBotAuctionBid(pickedBot, lot, state);

    if (decision.usePower === 'scout') {
      this.useAuctionPower(state.code, pickedBot.id, 'scout');
      return;
    }
    if (decision.usePower === 'gavel_rush') {
      this.useAuctionPower(state.code, pickedBot.id, 'gavel_rush');
      return;
    }
    if (decision.action === 'bid' && decision.amount) {
      if (decision.usePower === 'smoke_bluff') {
        this.useAuctionPower(state.code, pickedBot.id, 'smoke_bluff');
      }
      this.placeAuctionBid(state.code, pickedBot.id, decision.amount);
    } else if (decision.action === 'pass' && lot.secondsLeft <= 7) {
      this.passAuctionLot(state.code, pickedBot.id);
    }
  }

  placeAuctionBid(code: string, managerId: string, amount: number): { error?: string } {
    const internal = this.rooms.get(code.toUpperCase());
    const state = internal?.state;
    const lot = state?.auction?.lot;
    if (!internal || !state || state.phase !== 'auction' || !lot) {
      return { error: 'Leilão inativo.' };
    }
    const mgr = state.managers.find((m) => m.id === managerId);
    if (!mgr) return { error: 'Técnico inválido.' };

    const targetSize = getTargetSquadSize(state.settings.teamSize, state.settings.benchSize);
    const check = validateBid({
      amount,
      currentBid: lot.currentBid,
      highestBidderId: lot.highestBidderId,
      manager: mgr,
      targetSquadSize: targetSize,
      passedManagerIds: lot.passedManagerIds,
    });
    if (!check.valid) return { error: check.reason };

    lot.currentBid = amount;
    lot.highestBidderId = mgr.id;
    lot.highestBidderName =
      lot.smokeBluffActive && lot.smokeBluffBy === mgr.id ? '??? (Cortina de Fumaça)' : mgr.name;
    lot.bids.unshift({
      id: `bid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      managerId: mgr.id,
      managerName: lot.highestBidderName,
      amount,
      timestamp: Date.now(),
      isBluff: lot.smokeBluffActive && lot.smokeBluffBy === mgr.id,
    });
    if (lot.bids.length > 8) lot.bids.pop();

    if (lot.secondsLeft < AUCTION_URGENT_RESET_SECONDS) {
      lot.secondsLeft = AUCTION_URGENT_RESET_SECONDS;
    }

    this.broadcastRoom(code);
    return {};
  }

  passAuctionLot(code: string, managerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'auction' || !internal.state.auction?.lot) return;
    const lot = internal.state.auction.lot;
    if (lot.highestBidderId === managerId) return;
    if (!lot.passedManagerIds.includes(managerId)) {
      lot.passedManagerIds.push(managerId);
    }

    const activeBidders = internal.state.managers.filter(
      (m) => !lot.passedManagerIds.includes(m.id)
    );
    if (
      (lot.highestBidderId && activeBidders.length <= 1) ||
      (!lot.highestBidderId && activeBidders.length === 0)
    ) {
      this.closeCurrentAuctionLot(internal);
    } else {
      this.broadcastRoom(code);
    }
  }

  useAuctionPower(code: string, managerId: string, power: AuctionPowerType): { error?: string } {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.settings.enableAuctionPowers) {
      return { error: 'Poderes desativados.' };
    }
    const lot = internal.state.auction?.lot;
    if (!lot) return { error: 'Nenhum lote ativo.' };
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr || mgr.powers[power] <= 0) return { error: 'Sem cargas desse poder.' };

    if (power === 'scout') {
      if (!lot.isMystery || mgr.scoutedLotIndices.includes(lot.index)) {
        return { error: 'Este lote já está visível para você.' };
      }
      mgr.powers.scout--;
      mgr.scoutedLotIndices.push(lot.index);
      if (mgr.isBot) {
        // Silent for bots
      }
    } else if (power === 'gavel_rush') {
      if (lot.highestBidderId !== mgr.id) {
        return { error: 'Você precisa estar liderando o lance para bater o martelo!' };
      }
      mgr.powers.gavel_rush--;
      lot.secondsLeft = Math.min(lot.secondsLeft, 3);
      lot.gavelRushBy = mgr.name;
      this.addSystemChat(internal.state, `${mgr.name} usou MARTELADA RÁPIDA! Relógio em 3s!`);
    } else if (power === 'smoke_bluff') {
      mgr.powers.smoke_bluff--;
      lot.smokeBluffActive = true;
      lot.smokeBluffBy = mgr.id;
      if (lot.highestBidderId === mgr.id) {
        lot.highestBidderName = '??? (Cortina de Fumaça)';
      }
    }

    this.broadcastRoom(code);
    return {};
  }

  assignPlayerToSlot(code: string, managerId: string, playerId: string, slotIndex: number): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    const state = internal.state;
    const mgr = state.managers.find((m) => m.id === managerId);
    if (!mgr) return;

    const targetSp = mgr.squad.find((s) => s.player.id === playerId);
    if (!targetSp) return;

    const existingInSlot = mgr.squad.find((s) => s.slotIndex === slotIndex);
    if (existingInSlot) {
      existingInSlot.slotIndex = targetSp.slotIndex;
    }
    targetSp.slotIndex = slotIndex;
    mgr.unassignedPlayerIds = mgr.unassignedPlayerIds.filter((id) => id !== playerId);

    this.broadcastRoom(code);
  }

  private closeCurrentAuctionLot(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    const auction = state.auction!;
    const lot = auction.lot;
    if (!lot) return;

    lot.revealed = true;

    let entry: AuctionHistoryEntry;
    if (lot.highestBidderId) {
      const winner = state.managers.find((m) => m.id === lot.highestBidderId)!;
      winner.budget -= lot.currentBid;
      const autoSlot = findBestAvailableSlot(
        winner,
        lot.player,
        state.settings.teamSize,
        state.settings.benchSize
      );
      winner.squad.push({
        player: lot.player,
        purchasePrice: lot.currentBid,
        acquiredVia: 'auction',
        slotIndex: autoSlot,
        ovrBonus: 0,
        staminaBonus: 0,
      });
      if (!winner.isBot) {
        winner.unassignedPlayerIds.push(lot.player.id);
      }

      entry = {
        lotIndex: lot.index,
        player: lot.player,
        winnerId: winner.id,
        winnerName: winner.name,
        price: lot.currentBid,
        outcome: 'sold',
        isMystery: lot.isMystery,
      };
      this.addSystemChat(
        state,
        `Vendido! ${winner.name} levou ${lot.player.name} (${lot.player.ovr}) por R$ ${lot.currentBid}.`
      );
    } else {
      entry = {
        lotIndex: lot.index,
        player: lot.player,
        winnerId: null,
        winnerName: null,
        price: 0,
        outcome: 'unsold',
        isMystery: lot.isMystery,
      };
      this.addSystemChat(state, `Ninguém deu lance por ${lot.player.name}.`);
    }

    auction.history.unshift(entry);
    this.openAuctionLot(internal, lot.index + 1);
  }

  private finishAuctionPhase(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    const auction = state.auction!;

    // Leftover auto-assignments (sobra do leilão)
    const unsoldPlayers = auction.history
      .filter((h) => h.outcome === 'unsold')
      .map((h) => h.player);
    const unusedFromPool = state.pool.slice(auction.currentLotIndex);
    const allModePlayers = getPlayersByMode(state.settings.mode);
    const fallbackPool = [...unusedFromPool, ...allModePlayers];

    const assignments = computeLeftoverAssignments(
      state.managers,
      unsoldPlayers,
      fallbackPool,
      state.settings.teamSize,
      state.settings.benchSize
    );

    for (const item of assignments) {
      const mgr = state.managers.find((m) => m.id === item.managerId);
      if (!mgr) continue;
      const slotIndex = findBestAvailableSlot(
        mgr,
        item.player,
        state.settings.teamSize,
        state.settings.benchSize
      );
      mgr.squad.push({
        player: item.player,
        purchasePrice: 0,
        acquiredVia: 'sobra',
        slotIndex,
        ovrBonus: 0,
        staminaBonus: 0,
      });
      auction.history.unshift({
        lotIndex: auction.history.length,
        player: item.player,
        winnerId: mgr.id,
        winnerName: mgr.name,
        price: 0,
        outcome: 'sobra',
        isMystery: false,
      });
    }

    for (const m of state.managers) {
      m.unassignedPlayerIds = [];
      // Normalize any duplicate or missing slotIndex values across squad
      const seenSlots = new Set<number>();
      for (const sp of m.squad) {
        if (sp.slotIndex === null || seenSlots.has(sp.slotIndex)) {
          sp.slotIndex = null;
        } else {
          seenSlots.add(sp.slotIndex);
        }
      }
      for (const sp of m.squad) {
        if (sp.slotIndex === null) {
          sp.slotIndex = findBestAvailableSlot(m, sp.player, state.settings.teamSize, state.settings.benchSize);
        }
      }
      if (m.isBot) {
        optimizeBotLineup(m, state.settings.teamSize, false);
      }
    }

    // Decide next phase: Trade -> Market -> Lineup
    if (state.settings.enableTrades) {
      this.startTradePhase(internal);
    } else if (state.settings.enableMercado) {
      this.startMarketPhase(internal, false);
    } else {
      this.startLineupPhase(internal);
    }
  }

  // ================= TRADE PHASE =================

  private startTradePhase(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    state.phase = 'trade';
    state.trade = {
      secondsLeft: TRADE_WINDOW_SECONDS,
      offers: [],
      readyManagerIds: state.managers.filter((m) => m.isBot).map((m) => m.id),
    };
    this.addSystemChat(state, 'Janela de Trocas aberta! Negocie jogadores e dinheiro.');
    this.broadcastRoom(state.code);

    internal.timers.main = setInterval(() => {
      if (!state.trade) return;
      state.trade.secondsLeft--;
      if (state.trade.secondsLeft <= 0) {
        this.finishTradePhase(internal);
      } else {
        this.broadcastRoom(state.code);
      }
    }, 1000);
  }

  sendTradeOffer(
    code: string,
    fromManagerId: string,
    toManagerId: string,
    offeredPlayerIds: string[],
    requestedPlayerIds: string[],
    cashFromSender: number
  ): { error?: string } {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'trade' || !internal.state.trade) {
      return { error: 'Janela de trocas fechada.' };
    }
    const sender = internal.state.managers.find((m) => m.id === fromManagerId);
    const receiver = internal.state.managers.find((m) => m.id === toManagerId);
    if (!sender || !receiver || sender.id === receiver.id) {
      return { error: 'Técnicos inválidos.' };
    }
    if (cashFromSender > sender.budget || -cashFromSender > receiver.budget) {
      return { error: 'Saldo insuficiente para o valor em dinheiro.' };
    }

    const offer: TradeOffer = {
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromManagerId: sender.id,
      fromManagerName: sender.name,
      toManagerId: receiver.id,
      toManagerName: receiver.name,
      offeredPlayerIds,
      requestedPlayerIds,
      cashFromSender,
      status: 'pending',
      createdAt: Date.now(),
    };

    if (receiver.isBot) {
      const evalRes = evaluateBotTradeOffer(receiver, offer, sender);
      offer.status = evalRes.decision;
      offer.message = evalRes.reason;
      if (evalRes.decision === 'accepted') {
        this.executeTradeSwap(internal.state, offer);
      } else if (evalRes.decision === 'countered' && evalRes.counterCash !== undefined) {
        offer.cashFromSender = evalRes.counterCash;
      }
    }

    internal.state.trade.offers.unshift(offer);
    this.broadcastRoom(code);
    return {};
  }

  respondTradeOffer(code: string, managerId: string, offerId: string, accept: boolean): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.trade) return;
    const offer = internal.state.trade.offers.find((o) => o.id === offerId);
    if (!offer) return;

    const canRespond =
      (offer.status === 'pending' && offer.toManagerId === managerId) ||
      (offer.status === 'countered' && offer.fromManagerId === managerId);
    if (!canRespond) return;

    if (accept) {
      this.executeTradeSwap(internal.state, offer);
      offer.status = 'accepted';
    } else {
      offer.status = 'rejected';
    }
    this.broadcastRoom(code);
  }

  private executeTradeSwap(state: RoomState, offer: TradeOffer): void {
    const sender = state.managers.find((m) => m.id === offer.fromManagerId);
    const receiver = state.managers.find((m) => m.id === offer.toManagerId);
    if (!sender || !receiver) return;
    if (offer.cashFromSender > sender.budget || -offer.cashFromSender > receiver.budget) return;

    const senderGiving = sender.squad.filter((s) => offer.offeredPlayerIds.includes(s.player.id));
    const receiverGiving = receiver.squad.filter((s) => offer.requestedPlayerIds.includes(s.player.id));
    if (senderGiving.length === 0 || receiverGiving.length === 0) return;

    sender.squad = sender.squad.filter((s) => !offer.offeredPlayerIds.includes(s.player.id));
    receiver.squad = receiver.squad.filter((s) => !offer.requestedPlayerIds.includes(s.player.id));

    for (const s of receiverGiving) {
      sender.squad.push({
        ...s,
        acquiredVia: 'trade',
        slotIndex: findBestAvailableSlot(sender, s.player, state.settings.teamSize, state.settings.benchSize),
      });
    }
    for (const s of senderGiving) {
      receiver.squad.push({
        ...s,
        acquiredVia: 'trade',
        slotIndex: findBestAvailableSlot(receiver, s.player, state.settings.teamSize, state.settings.benchSize),
      });
    }

    sender.budget -= offer.cashFromSender;
    receiver.budget += offer.cashFromSender;
    this.addSystemChat(
      state,
      `Troca fechada entre ${sender.name} e ${receiver.name}!`
    );
  }

  readyTradePhase(code: string, managerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'trade' || !internal.state.trade) return;
    if (!internal.state.trade.readyManagerIds.includes(managerId)) {
      internal.state.trade.readyManagerIds.push(managerId);
    }
    const allHumansReady = internal.state.managers
      .filter((m) => !m.isBot)
      .every((m) => internal.state.trade!.readyManagerIds.includes(m.id));
    if (allHumansReady) {
      this.finishTradePhase(internal);
    } else {
      this.broadcastRoom(code);
    }
  }

  private finishTradePhase(internal: InternalRoom): void {
    this.clearTimers(internal);
    if (internal.state.settings.enableMercado) {
      this.startMarketPhase(internal, false);
    } else {
      this.startLineupPhase(internal);
    }
  }

  // ================= MERCADO (MULTILEILÃO) =================

  private startMarketPhase(internal: InternalRoom, isMidTournament: boolean): void {
    this.clearTimers(internal);
    const state = internal.state;

    // Check if anyone actually has money to spend in Mercado
    const anyoneHasCash = state.managers.some((m) => m.budget >= 1);
    if (!anyoneHasCash) {
      if (isMidTournament) {
        this.resumeChampionshipAfterMarket(internal);
      } else {
        this.startLineupPhase(internal);
      }
      return;
    }

    state.phase = 'market';
    state.market = {
      round: 0,
      totalRounds: isMidTournament ? 2 : 3,
      secondsLeft: MARKET_ROUND_SECONDS,
      lots: [],
      movements: state.market?.movements || [],
      isMidTournament,
    };
    this.openNextMarketRound(internal);
  }

  private openNextMarketRound(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    const market = state.market!;
    const nextRound = market.round + 1;

    if (nextRound > market.totalRounds) {
      if (market.isMidTournament) {
        this.resumeChampionshipAfterMarket(internal);
      } else {
        this.startLineupPhase(internal);
      }
      return;
    }

    const usedIds = new Set<string>();
    for (const m of state.managers) {
      for (const s of m.squad) usedIds.add(s.player.id);
    }
    const availablePool = getPlayersByMode(state.settings.mode)
      .filter((p) => !usedIds.has(p.id))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    if (availablePool.length === 0) {
      if (market.isMidTournament) this.resumeChampionshipAfterMarket(internal);
      else this.startLineupPhase(internal);
      return;
    }

    market.round = nextRound;
    market.secondsLeft = MARKET_ROUND_SECONDS;
    market.lots = availablePool.map((p, idx) => ({
      slotIndex: idx,
      player: p,
      currentBid: 0,
      highestBidderId: null,
      highestBidderName: null,
      passedManagerIds: state.managers.filter((m) => m.budget < 1).map((m) => m.id),
      dropSelectionByManager: {},
      status: 'active',
      bids: [],
    }));

    this.broadcastRoom(state.code);

    internal.timers.main = setInterval(() => {
      if (!state.market) return;
      state.market.secondsLeft--;

      // Bots check market lots periodically
      if (state.market.secondsLeft % 4 === 0 && state.market.secondsLeft > 2) {
        this.runBotMarketStep(internal);
      }

      if (state.market.secondsLeft <= 0) {
        this.closeMarketRound(internal);
      } else {
        this.broadcastRoom(state.code);
      }
    }, 1000);
  }

  private runBotMarketStep(internal: InternalRoom): void {
    const state = internal.state;
    const market = state.market;
    if (!market) return;

    for (const bot of state.managers.filter((m) => m.isBot)) {
      for (const lot of market.lots) {
        const decision = decideBotMarketBid(bot, lot, state);
        if (decision.bidAmount && decision.dropPlayerId) {
          this.placeMarketBid(state.code, bot.id, lot.slotIndex, decision.bidAmount, decision.dropPlayerId);
          break;
        }
      }
    }
  }

  placeMarketBid(
    code: string,
    managerId: string,
    lotSlotIndex: number,
    amount: number,
    dropPlayerId: string
  ): { error?: string } {
    const internal = this.rooms.get(code.toUpperCase());
    const state = internal?.state;
    const market = state?.market;
    if (!internal || !state || state.phase !== 'market' || !market) {
      return { error: 'Mercado inativo.' };
    }
    const lot = market.lots.find((l) => l.slotIndex === lotSlotIndex);
    const mgr = state.managers.find((m) => m.id === managerId);
    if (!lot || !mgr || lot.status !== 'active') return { error: 'Lote indisponível.' };
    if (lot.highestBidderId === mgr.id) return { error: 'Você já lidera este lote.' };

    const dropSp = mgr.squad.find((s) => s.player.id === dropPlayerId);
    if (!dropSp) return { error: 'Escolha qual jogador sai do seu elenco.' };

    const minBid = lot.highestBidderId ? lot.currentBid + 1 : 1;
    if (amount < minBid || amount > mgr.budget) {
      return { error: `Lance deve ficar entre R$ ${minBid} e R$ ${mgr.budget}.` };
    }

    // Check total committed across active market lots where this manager leads
    const committedElsewhere = market.lots
      .filter((l) => l.slotIndex !== lotSlotIndex && l.highestBidderId === mgr.id)
      .reduce((sum, l) => sum + l.currentBid, 0);
    if (committedElsewhere + amount > mgr.budget) {
      return { error: 'Saldo insuficiente somando os outros lotes que você lidera.' };
    }

    lot.currentBid = amount;
    lot.highestBidderId = mgr.id;
    lot.highestBidderName = mgr.name;
    lot.dropSelectionByManager[mgr.id] = dropPlayerId;
    lot.bids.unshift({
      id: `mb-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      managerId: mgr.id,
      managerName: mgr.name,
      amount,
      timestamp: Date.now(),
    });

    if (market.secondsLeft < 5) market.secondsLeft = 5;
    this.broadcastRoom(code);
    return {};
  }

  passMarketLot(code: string, managerId: string, lotSlotIndex: number): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.market) return;
    const lot = internal.state.market.lots.find((l) => l.slotIndex === lotSlotIndex);
    if (!lot || lot.highestBidderId === managerId) return;
    if (!lot.passedManagerIds.includes(managerId)) {
      lot.passedManagerIds.push(managerId);
    }

    const allPassedAllLots = internal.state.market.lots.every((l) => {
      const remaining = internal.state.managers.filter((m) => !l.passedManagerIds.includes(m.id));
      return (l.highestBidderId && remaining.length <= 1) || (!l.highestBidderId && remaining.length === 0);
    });

    if (allPassedAllLots) {
      this.closeMarketRound(internal);
    } else {
      this.broadcastRoom(code);
    }
  }

  private closeMarketRound(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    const market = state.market!;

    for (const lot of market.lots) {
      if (lot.highestBidderId) {
        const winner = state.managers.find((m) => m.id === lot.highestBidderId);
        const dropId = lot.dropSelectionByManager[lot.highestBidderId];
        const dropIdx = winner?.squad.findIndex((s) => s.player.id === dropId) ?? -1;

        if (winner && winner.budget >= lot.currentBid && dropIdx !== -1) {
          const [dropped] = winner.squad.splice(dropIdx, 1);
          winner.budget -= lot.currentBid;
          winner.squad.push({
            player: lot.player,
            purchasePrice: lot.currentBid,
            acquiredVia: 'market',
            slotIndex: dropped.slotIndex,
            ovrBonus: 0,
            staminaBonus: 0,
          });
          lot.status = 'sold';
          market.movements.unshift({
            id: `mov-${Date.now()}-${lot.slotIndex}`,
            round: market.round,
            managerId: winner.id,
            managerName: winner.name,
            acquiredPlayer: lot.player,
            droppedPlayer: dropped.player,
            price: lot.currentBid,
            timestamp: Date.now(),
          });
        } else {
          lot.status = 'unsold';
        }
      } else {
        lot.status = 'unsold';
      }
    }

    this.broadcastRoom(state.code);

    // Brief pause to display SOLD/NINGUÉM QUIS stamps before next round
    internal.timers.bot = setTimeout(() => {
      this.openNextMarketRound(internal);
    }, 2200);
  }

  // ================= LINEUP & CENTRO DE TREINAMENTO =================

  private startLineupPhase(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    state.phase = 'lineup';
    state.lineup = {
      secondsLeft: LINEUP_SECONDS,
      readyManagerIds: state.managers.filter((m) => m.isBot).map((m) => m.id),
    };

    for (const m of state.managers) {
      if (m.isBot) {
        optimizeBotLineup(m, state.settings.teamSize, state.settings.enableEconomyUpgrades);
      }
    }

    this.broadcastRoom(state.code);

    internal.timers.main = setInterval(() => {
      if (!state.lineup) return;
      state.lineup.secondsLeft--;
      if (state.lineup.secondsLeft <= 0) {
        this.startChampionshipPhase(internal);
      } else {
        this.broadcastRoom(state.code);
      }
    }, 1000);
  }

  updateManagerTactics(code: string, managerId: string, tactics: Partial<Tactics>): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return;

    if (tactics.formationId) {
      mgr.tactics.formationId = getFormationById(tactics.formationId, internal.state.settings.teamSize).id;
    }
    if (tactics.playStyle) mgr.tactics.playStyle = tactics.playStyle;
    if (tactics.posture) mgr.tactics.posture = tactics.posture;

    this.broadcastRoom(code);
  }

  swapSquadSlots(code: string, managerId: string, playerIdA: string, slotB: number): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return;

    const spA = mgr.squad.find((s) => s.player.id === playerIdA);
    if (!spA) return;
    const spB = mgr.squad.find((s) => s.slotIndex === slotB);
    const oldSlotA = spA.slotIndex;
    spA.slotIndex = slotB;
    if (spB) spB.slotIndex = oldSlotA;

    this.broadcastRoom(code);
  }

  applyTraining(
    code: string,
    managerId: string,
    type: TrainingType,
    targetPlayerId?: string
  ): { error?: string } {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.settings.enableEconomyUpgrades) {
      return { error: 'Centro de Treinamento desativado.' };
    }
    const mgr = internal.state.managers.find((m) => m.id === managerId);
    if (!mgr) return { error: 'Técnico inválido.' };

    const item = TRAINING_CATALOG[type];
    if (mgr.budget < item.cost) return { error: 'Saldo insuficiente.' };

    if (type === 'treino_focado') {
      const sp = mgr.squad.find((s) => s.player.id === targetPlayerId);
      if (!sp) return { error: 'Selecione um jogador.' };
      if (sp.ovrBonus >= 4) return { error: 'Este jogador já atingiu o limite de +4 OVR.' };
      mgr.budget -= item.cost;
      sp.ovrBonus += 2;
    } else if (type === 'preparo_fisico') {
      if (mgr.staminaUpgrade) return { error: 'Preparo físico já aplicado.' };
      mgr.budget -= item.cost;
      mgr.staminaUpgrade = true;
    } else if (type === 'bicho_moral') {
      if (mgr.moralBoost >= 2) return { error: 'Moral já está no máximo!' };
      mgr.budget -= item.cost;
      mgr.moralBoost++;
    }

    mgr.trainingHistory.push({
      type,
      targetPlayerId,
      cost: item.cost,
      appliedAt: Date.now(),
    });
    this.broadcastRoom(code);
    return {};
  }

  readyLineupPhase(code: string, managerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || internal.state.phase !== 'lineup' || !internal.state.lineup) return;
    if (!internal.state.lineup.readyManagerIds.includes(managerId)) {
      internal.state.lineup.readyManagerIds.push(managerId);
    }
    const allReady = internal.state.managers
      .filter((m) => !m.isBot)
      .every((m) => internal.state.lineup!.readyManagerIds.includes(m.id));
    if (allReady) {
      this.startChampionshipPhase(internal);
    } else {
      this.broadcastRoom(code);
    }
  }

  // ================= CHAMPIONSHIP & LIVE MATCH =================

  private startChampionshipPhase(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    state.phase = 'championship';
    state.tournament = createTournamentState(state.managers, state.settings);
    this.prepareCurrentMatch(internal);
  }

  private resumeChampionshipAfterMarket(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    state.phase = 'championship';
    if (state.tournament) {
      state.tournament.midTournamentMarketDone = true;
      state.tournament.needsMidTournamentMarket = false;
      // Rebuild upcoming match squads with newly signed market players
      const match = state.tournament.matches[state.tournament.currentMatchIndex];
      if (match && match.status === 'pre_game') {
        const home = state.managers.find((m) => m.id === match.homeManagerId)!;
        const away = state.managers.find((m) => m.id === match.awayManagerId)!;
        const rebuilt = createMatchState({
          id: match.id,
          roundLabel: match.roundLabel,
          home,
          away,
          settings: state.settings,
          groupId: match.groupId,
          knockoutStage: match.knockoutStage,
        });
        state.tournament.matches[state.tournament.currentMatchIndex] = rebuilt;
      }
    }
    this.prepareCurrentMatch(internal);
  }

  private prepareCurrentMatch(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    const tournament = state.tournament;
    if (!tournament) return;

    const match = tournament.matches[tournament.currentMatchIndex];
    if (!match) {
      this.finishChampionship(internal);
      return;
    }

    // Re-sync tactics & chemistry from latest manager edits
    const homeMgr = state.managers.find((m) => m.id === match.homeManagerId)!;
    const awayMgr = state.managers.find((m) => m.id === match.awayManagerId)!;
    match.homeChemistry = calculateChemistry(homeMgr.squad, homeMgr.tactics, state.settings.teamSize, homeMgr.moralBoost);
    match.awayChemistry = calculateChemistry(awayMgr.squad, awayMgr.tactics, state.settings.teamSize, awayMgr.moralBoost);
    match.readyManagerIds = state.managers.filter((m) => m.isBot).map((m) => m.id);
    match.preGameSecondsLeft = 20;

    this.broadcastRoom(state.code);

    internal.timers.main = setInterval(() => {
      if (match.status !== 'pre_game') return;
      match.preGameSecondsLeft--;
      if (match.preGameSecondsLeft <= 0) {
        this.kickoffMatch(internal, match);
      } else {
        this.broadcastRoom(state.code);
      }
    }, 1000);
  }

  readyForMatch(code: string, managerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.tournament) return;
    const match = internal.state.tournament.matches[internal.state.tournament.currentMatchIndex];
    if (!match || match.status !== 'pre_game') return;

    if (!match.readyManagerIds.includes(managerId)) {
      match.readyManagerIds.push(managerId);
    }

    const requiredHumans = internal.state.managers.filter((m) => !m.isBot);
    if (requiredHumans.every((m) => match.readyManagerIds.includes(m.id))) {
      this.kickoffMatch(internal, match);
    } else {
      this.broadcastRoom(code);
    }
  }

  setMatchSpeed(code: string, speed: 1 | 2 | 4): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.tournament) return;
    const match = internal.state.tournament.matches[internal.state.tournament.currentMatchIndex];
    if (!match) return;
    match.speed = speed;
    if (match.status === 'live') {
      this.startLiveMatchLoop(internal, match);
    }
    this.broadcastRoom(code);
  }

  private kickoffMatch(internal: InternalRoom, match: MatchState): void {
    this.clearTimers(internal);
    match.status = 'live';
    this.startLiveMatchLoop(internal, match);
    this.broadcastRoom(internal.state.code);
  }

  private startLiveMatchLoop(internal: InternalRoom, match: MatchState): void {
    this.clearTimers(internal);
    const intervalMs = match.speed === 4 ? 220 : match.speed === 2 ? 480 : 900;

    internal.timers.main = setInterval(() => {
      if (match.status !== 'live') return;
      const state = internal.state;
      const homeMgr = state.managers.find((m) => m.id === match.homeManagerId)!;
      const awayMgr = state.managers.find((m) => m.id === match.awayManagerId)!;

      // Bot tactical decisions mid-match
      if (homeMgr.isBot && Math.random() < 0.25) {
        const adj = decideBotMatchAdjustment(homeMgr, match, 'home');
        if (adj.newPosture) applyLiveTactics(match, 'home', { posture: adj.newPosture });
        if (adj.substitution) {
          applyLiveSubstitution(match, 'home', adj.substitution.outPlayerId, adj.substitution.inPlayerId);
        }
      }
      if (awayMgr.isBot && Math.random() < 0.25) {
        const adj = decideBotMatchAdjustment(awayMgr, match, 'away');
        if (adj.newPosture) applyLiveTactics(match, 'away', { posture: adj.newPosture });
        if (adj.substitution) {
          applyLiveSubstitution(match, 'away', adj.substitution.outPlayerId, adj.substitution.inPlayerId);
        }
      }

      const requiresWinner =
        state.tournament?.format === 'mata_mata' ||
        match.knockoutStage !== undefined ||
        match.isKingsLeague;

      stepMatchTick(match, homeMgr, awayMgr, requiresWinner);

      const postStatus = (match as MatchState).status;
      if (postStatus === 'penalties') {
        this.startPenaltyLoop(internal, match);
      } else if (postStatus === 'finished') {
        this.onMatchFinished(internal, match);
      } else {
        this.broadcastRoom(state.code);
      }
    }, intervalMs);
  }

  liveMatchTactics(code: string, managerId: string, tactics: Partial<Tactics>): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.tournament) return;
    const match = internal.state.tournament.matches[internal.state.tournament.currentMatchIndex];
    if (!match || match.status !== 'live') return;

    const side =
      match.homeManagerId === managerId ? 'home' : match.awayManagerId === managerId ? 'away' : null;
    if (!side) return;
    applyLiveTactics(match, side, tactics);
    this.broadcastRoom(code);
  }

  liveMatchSubstitution(code: string, managerId: string, outPlayerId: string, inPlayerId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.tournament) return;
    const match = internal.state.tournament.matches[internal.state.tournament.currentMatchIndex];
    if (!match || match.status !== 'live') return;

    const side =
      match.homeManagerId === managerId ? 'home' : match.awayManagerId === managerId ? 'away' : null;
    if (!side) return;
    applyLiveSubstitution(match, side, outPlayerId, inPlayerId);
    this.broadcastRoom(code);
  }

  private startPenaltyLoop(internal: InternalRoom, match: MatchState): void {
    this.clearTimers(internal);
    initPenaltyShootout(match, internal.state.settings.penaltiesCount);
    this.broadcastRoom(internal.state.code);

    internal.timers.main = setInterval(() => {
      const pen = match.penalty;
      if (!pen || !pen.active) return;
      pen.secondsLeft--;

      const shooterMgrId = pen.currentTurn === 'home' ? match.homeManagerId : match.awayManagerId;
      const keeperMgrId = pen.currentTurn === 'home' ? match.awayManagerId : match.homeManagerId;
      const shooterMgr = internal.state.managers.find((m) => m.id === shooterMgrId);
      const keeperMgr = internal.state.managers.find((m) => m.id === keeperMgrId);

      const zones: PenaltyZone[] = ['top_left', 'top_center', 'top_right', 'bot_left', 'bot_center', 'bot_right'];

      if (shooterMgr?.isBot && !pen.shooterChoice && pen.secondsLeft <= 9) {
        pen.shooterChoice = {
          zone: zones[Math.floor(Math.random() * zones.length)],
          timingScore: 55 + Math.floor(Math.random() * 40),
        };
      }
      if (keeperMgr?.isBot && !pen.keeperChoice && pen.secondsLeft <= 9) {
        pen.keeperChoice = {
          zone: zones[Math.floor(Math.random() * zones.length)],
        };
      }

      if ((pen.shooterChoice && pen.keeperChoice) || pen.secondsLeft <= 0) {
        resolvePenaltyKick(match);
        if (match.status === 'finished') {
          this.onMatchFinished(internal, match);
          return;
        }
      }
      this.broadcastRoom(internal.state.code);
    }, 1000);
  }

  submitPenaltyAction(
    code: string,
    managerId: string,
    role: 'shooter' | 'keeper',
    zone: PenaltyZone,
    timingScore?: number
  ): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal || !internal.state.tournament) return;
    const match = internal.state.tournament.matches[internal.state.tournament.currentMatchIndex];
    const pen = match?.penalty;
    if (!match || !pen || !pen.active) return;

    const shooterMgrId = pen.currentTurn === 'home' ? match.homeManagerId : match.awayManagerId;
    const keeperMgrId = pen.currentTurn === 'home' ? match.awayManagerId : match.homeManagerId;

    if (role === 'shooter' && managerId === shooterMgrId) {
      pen.shooterChoice = { zone, timingScore: timingScore ?? 70 };
    } else if (role === 'keeper' && managerId === keeperMgrId) {
      pen.keeperChoice = { zone };
    }

    if (pen.shooterChoice && pen.keeperChoice) {
      resolvePenaltyKick(match);
      if (match.status === 'finished') {
        this.onMatchFinished(internal, match);
        return;
      }
    }
    this.broadcastRoom(code);
  }

  private onMatchFinished(internal: InternalRoom, match: MatchState): void {
    this.clearTimers(internal);
    const state = internal.state;
    const tournament = state.tournament!;

    // Economy prizes for match performance
    if (state.settings.enableEconomyUpgrades) {
      const home = state.managers.find((m) => m.id === match.homeManagerId);
      const away = state.managers.find((m) => m.id === match.awayManagerId);
      if (home && away) {
        if (match.winnerManagerId === home.id) home.budget += 4;
        else if (match.winnerManagerId === away.id) away.budget += 4;
        else {
          home.budget += 2;
          away.budget += 2;
        }
        if (match.awayScore === 0) home.budget += 2;
        if (match.homeScore === 0) away.budget += 2;
      }
    }

    recordMatchCompletion(tournament, match, state.managers, state.settings);
    this.broadcastRoom(state.code);

    internal.timers.bot = setTimeout(() => {
      if (tournament.stage === 'completed') {
        this.finishChampionship(internal);
      } else if (tournament.needsMidTournamentMarket) {
        this.addSystemChat(state, 'Mercado de Meio de Torneio aberto! Aproveite o prêmio dos jogos.');
        this.startMarketPhase(internal, true);
      } else {
        this.prepareCurrentMatch(internal);
      }
    }, 2600);
  }

  private finishChampionship(internal: InternalRoom): void {
    this.clearTimers(internal);
    const state = internal.state;
    state.phase = 'results';
    state.awards = computeAuctionAwards(state.auction?.history || [], state.managers);

    if (!internal.rankedRecorded && state.tournament) {
      internal.rankedRecorded = true;
      const champion = state.managers.find((m) => m.id === state.tournament?.championManagerId);
      const sorted = sortStandings(state.tournament.standings);

      for (const m of state.managers) {
        if (m.isBot || !m.userId) continue;
        const chem = calculateChemistry(m.squad, m.tactics, state.settings.teamSize, m.moralBoost);
        let placement = sorted.findIndex((s) => s.managerId === m.id) + 1;
        if (champion?.id === m.id) placement = 1;
        else if (placement <= 1) placement = 2;

        this.rankedService
          .recordTournamentOutcome({
            userId: m.userId,
            roomCode: state.code,
            mode: state.settings.mode,
            isRanked: state.isRanked,
            placement,
            totalManagers: state.managers.length,
            championName: champion?.name || 'Campeão',
            teamOvr: chem.effectiveTeamOvr,
          })
          .catch((err) => {
            console.error('Failed to record tournament outcome:', err);
          });
      }
    }

    this.broadcastRoom(state.code);
  }

  playAgain(code: string, requesterId: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    const host = internal.state.managers.find((m) => m.id === requesterId);
    if (!host?.isHost) return;

    this.clearTimers(internal);
    const state = internal.state;
    state.phase = 'lobby';
    state.pool = [];
    state.auction = undefined;
    state.trade = undefined;
    state.market = undefined;
    state.lineup = undefined;
    state.tournament = undefined;
    state.awards = undefined;
    internal.rankedRecorded = false;

    for (const m of state.managers) {
      m.budget = STARTING_BUDGET;
      m.squad = [];
      m.isReady = m.isBot;
      m.moralBoost = 0;
      m.staminaUpgrade = false;
      m.trainingHistory = [];
      m.scoutedLotIndices = [];
      m.unassignedPlayerIds = [];
      m.powers = {
        scout: AUCTION_POWERS_INFO.scout.initialCount,
        gavel_rush: AUCTION_POWERS_INFO.gavel_rush.initialCount,
        smoke_bluff: AUCTION_POWERS_INFO.smoke_bluff.initialCount,
      };
    }

    this.addSystemChat(state, 'Nova partida preparada no saguão! Todos com R$ 100.');
    this.broadcastRoom(code);
  }

  // ================= RANKED QUEUE =================

  joinRankedQueue(params: {
    socketId: string;
    userId?: string;
    name: string;
    clubId: string;
    mmr: number;
    type: 'md1_1v1' | 'copa_4';
    instantBotFallback?: boolean;
  }): { matchedRoomCode?: string; managerId?: string; queued?: boolean } {
    this.rankedQueue = this.rankedQueue.filter((q) => q.socketId !== params.socketId);

    const neededHumans = params.type === 'md1_1v1' ? 2 : 4;
    const sameType = this.rankedQueue.filter((q) => q.type === params.type);

    if (params.instantBotFallback) {
      const { room, hostManagerId } = this.createRoom({
        hostName: params.name,
        hostUserId: params.userId,
        hostClubId: params.clubId,
        isRanked: true,
        rankedType: params.type,
        settings: {
          mode: 'brasileirao',
          teamSize: 5,
          format: params.type === 'md1_1v1' ? 'mata_mata' : 'mata_mata',
          maxManagers: neededHumans,
          botCount: neededHumans - 1,
          isPublic: false,
        },
      });
      return { matchedRoomCode: room.code, managerId: hostManagerId };
    }

    if (sameType.length + 1 >= neededHumans) {
      const opponents = sameType.slice(0, neededHumans - 1);
      const opponentIds = new Set(opponents.map((o) => o.socketId));
      this.rankedQueue = this.rankedQueue.filter((q) => !opponentIds.has(q.socketId));

      const { room, hostManagerId } = this.createRoom({
        hostName: params.name,
        hostUserId: params.userId,
        hostClubId: params.clubId,
        isRanked: true,
        rankedType: params.type,
        settings: {
          mode: 'brasileirao',
          teamSize: 5,
          format: 'mata_mata',
          maxManagers: neededHumans,
          botCount: 0,
          isPublic: false,
        },
      });

      this.io.to(params.socketId).emit('ranked:matched', { code: room.code, managerId: hostManagerId });

      for (const opp of opponents) {
        const joined = this.joinRoom({
          code: room.code,
          name: opp.name,
          userId: opp.userId,
          clubId: opp.clubId,
        });
        this.io.to(opp.socketId).emit('ranked:matched', { code: room.code, managerId: joined.managerId });
      }

      return { matchedRoomCode: room.code, managerId: hostManagerId };
    }

    this.rankedQueue.push({
      socketId: params.socketId,
      userId: params.userId,
      name: params.name,
      clubId: params.clubId,
      mmr: params.mmr,
      type: params.type,
    });
    return { queued: true };
  }

  leaveRankedQueue(socketId: string): void {
    this.rankedQueue = this.rankedQueue.filter((q) => q.socketId !== socketId);
  }

  // ================= HELPERS =================

  private buildManager(params: {
    name: string;
    userId?: string;
    clubId: string;
    isBot: boolean;
    botPersonality?: BotPersonality;
    isHost: boolean;
    settings: RoomSettings;
  }): ManagerState {
    return {
      id: `mgr-${crypto.randomUUID().slice(0, 8)}`,
      userId: params.userId,
      name: params.name,
      clubId: params.clubId,
      isBot: params.isBot,
      botPersonality: params.botPersonality,
      isHost: params.isHost,
      isReady: params.isBot,
      isConnected: true,
      hideBudget: false,
      budget: STARTING_BUDGET,
      squad: [],
      tactics: {
        formationId: params.settings.startingFormationId,
        playStyle: 'equilibrado',
        posture: 'equilibrado',
      },
      powers: {
        scout: AUCTION_POWERS_INFO.scout.initialCount,
        gavel_rush: AUCTION_POWERS_INFO.gavel_rush.initialCount,
        smoke_bluff: AUCTION_POWERS_INFO.smoke_bluff.initialCount,
      },
      scoutedLotIndices: [],
      moralBoost: 0,
      staminaUpgrade: false,
      trainingHistory: [],
      unassignedPlayerIds: [],
    };
  }

  private buildBot(
    personality: BotPersonality,
    idx: number,
    settings: RoomSettings,
    existing: ManagerState[]
  ): ManagerState {
    const def = BOT_PERSONALITIES.find((b) => b.id === personality) || BOT_PERSONALITIES[0];
    const usedNames = new Set(existing.map((m) => m.name));
    let name = def.coachNames[idx % def.coachNames.length];
    if (usedNames.has(name)) {
      name = `${name.replace(' Bot', '')} #${idx + 1} Bot`;
    }

    const clubs = getClubsByMode(settings.mode);
    const usedClubs = new Set(existing.map((m) => m.clubId));
    const club = clubs.find((c) => !usedClubs.has(c.id)) || clubs[(idx + 1) % clubs.length];

    return this.buildManager({
      name,
      clubId: club.id,
      isBot: true,
      botPersonality: personality,
      isHost: false,
      settings,
    });
  }

  private addSystemChat(state: RoomState, text: string): void {
    state.chat.push({
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: 'system',
      senderName: 'Leiloeiro',
      text,
      timestamp: Date.now(),
      isSystem: true,
    });
    if (state.chat.length > 60) state.chat.shift();
  }

  private clearTimers(internal: InternalRoom): void {
    if (internal.timers.main) {
      clearInterval(internal.timers.main);
      internal.timers.main = undefined;
    }
    if (internal.timers.bot) {
      clearTimeout(internal.timers.bot);
      internal.timers.bot = undefined;
    }
  }

  shutdown(): void {
    for (const internal of this.rooms.values()) {
      this.clearTimers(internal);
    }
  }

  private broadcastRoom(code: string): void {
    const internal = this.rooms.get(code.toUpperCase());
    if (!internal) return;
    this.io.to(code.toUpperCase()).emit('room:state', internal.state);
  }
}
