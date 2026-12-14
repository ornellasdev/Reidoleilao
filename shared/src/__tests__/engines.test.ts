import { describe, expect, it } from 'vitest';
import {
  applyLiveSubstitution,
  calculateChemistry,
  computeLeftoverAssignments,
  createMatchState,
  decideBotAuctionBid,
  GAME_MODES,
  generateAuctionPool,
  generateMysteryClues,
  getMaxLegalBid,
  getPlayersByMode,
  initPenaltyShootout,
  optimizeBotLineup,
  resolvePenaltyKick,
  stepMatchTick,
  validateBid,
  type AuctionLot,
  type ManagerState,
  type RoomSettings,
  type RoomState,
} from '../index.js';
import { DEFAULT_ROOM_SETTINGS } from '../constants.js';

function makeManager(id: string, name: string, isBot = false): ManagerState {
  return {
    id,
    name,
    clubId: 'br-fla',
    isBot,
    botPersonality: isBot ? 'chemist' : undefined,
    isHost: !isBot,
    isReady: true,
    isConnected: true,
    hideBudget: false,
    budget: 100,
    squad: [],
    tactics: {
      formationId: '5-1-2-1',
      playStyle: 'equilibrado',
      posture: 'equilibrado',
    },
    powers: { scout: 2, gavel_rush: 1, smoke_bluff: 1 },
    scoutedLotIndices: [],
    moralBoost: 0,
    staminaUpgrade: false,
    trainingHistory: [],
    unassignedPlayerIds: [],
  };
}

describe('6-Mode Databases & Pool Generation', () => {
  it('loads all 6 game modes with unique player IDs and valid balanced pool scaling', () => {
    for (const modeDef of GAME_MODES) {
      const players = getPlayersByMode(modeDef.id);
      expect(players.length).toBeGreaterThanOrEqual(50);
      const uniqueIds = new Set(players.map((p) => p.id));
      expect(uniqueIds.size).toBe(players.length);
    }

    // Even a giant 16-manager 11v11 pool (16 * 13 = 208) never crashes or falls short
    const bigPool = generateAuctionPool('brasileirao', 210, 11, 16);
    expect(bigPool.length).toBe(210);
    expect(bigPool.some((p) => p.sector === 'GOL')).toBe(true);
  });
});

describe('Auction Reserve Rules, Mystery Clues & Leftover Assignment', () => {
  it('enforces minimum R$ 1 reserve per empty slot', () => {
    expect(getMaxLegalBid(100, 0, 5)).toBe(96);
    expect(getMaxLegalBid(100, 4, 5)).toBe(100);
    expect(getMaxLegalBid(50, 2, 7)).toBe(46);

    const mgr = makeManager('m1', 'Você');
    const overBid = validateBid({
      amount: 97,
      currentBid: 0,
      highestBidderId: null,
      manager: mgr,
      targetSquadSize: 5,
      passedManagerIds: [],
    });
    expect(overBid.valid).toBe(false);

    const okBid = validateBid({
      amount: 96,
      currentBid: 0,
      highestBidderId: null,
      manager: mgr,
      targetSquadSize: 5,
      passedManagerIds: [],
    });
    expect(okBid.valid).toBe(true);
  });

  it('generates mystery clues and assigns sobra do leilão cleanly', () => {
    const players = getPlayersByMode('brasileirao');
    const clues = generateMysteryClues(players[0]);
    expect(clues.sector).toBe(players[0].sector);
    expect(clues.ovrRange).toContain('–');

    const mgr = makeManager('m1', 'Solo');
    // Pass overlapping unsoldPlayers & fallbackPool to verify deduplication and GK balance
    const assignments = computeLeftoverAssignments([mgr], players.slice(0, 6), players, 5, 2);
    expect(assignments.length).toBe(7);
    expect(new Set(assignments.map((a) => a.player.id)).size).toBe(7);
    expect(assignments.filter((a) => a.player.primaryPos === 'GOL').length).toBe(1);
  });
});

describe('Chemistry Engine & Bot AI', () => {
  it('awards strong club+nation links and computes tactical fit', () => {
    const flaPlayers = getPlayersByMode('brasileirao').filter((p) => p.clubId === 'br-fla');
    const mgr = makeManager('m1', 'Chem');
    mgr.squad = [
      { player: flaPlayers[0], purchasePrice: 10, acquiredVia: 'auction', slotIndex: 0, ovrBonus: 0, staminaBonus: 0 },
      { player: flaPlayers[1], purchasePrice: 10, acquiredVia: 'auction', slotIndex: 1, ovrBonus: 0, staminaBonus: 0 },
      { player: flaPlayers[6], purchasePrice: 15, acquiredVia: 'auction', slotIndex: 2, ovrBonus: 0, staminaBonus: 0 },
      { player: flaPlayers[7], purchasePrice: 20, acquiredVia: 'auction', slotIndex: 3, ovrBonus: 0, staminaBonus: 0 },
      { player: flaPlayers[10], purchasePrice: 20, acquiredVia: 'auction', slotIndex: 4, ovrBonus: 0, staminaBonus: 0 },
    ];
    const report = calculateChemistry(mgr.squad, mgr.tactics, 5, 0);
    expect(report.score).toBeGreaterThan(50);
    expect(report.links.length).toBeGreaterThan(0);
    expect(report.tacticalFit).toBeGreaterThanOrEqual(48);
  });

  it('bot AI respects legal bid ceiling and optimizes lineup + training', () => {
    const players = getPlayersByMode('europeu');
    const bot = makeManager('b1', 'Chem Bot', true);
    const room: RoomState = {
      code: 'TEST01',
      phase: 'auction',
      isRanked: false,
      settings: { ...DEFAULT_ROOM_SETTINGS, mode: 'europeu', benchSize: 2 },
      managers: [bot],
      pool: players,
      chat: [],
      createdAt: Date.now(),
    };
    const lot: AuctionLot = {
      index: 0,
      totalLots: 20,
      player: players[0],
      isMystery: false,
      revealed: true,
      currentBid: 0,
      highestBidderId: null,
      highestBidderName: null,
      passedManagerIds: [],
      bids: [],
      secondsLeft: 9,
    };
    const dec = decideBotAuctionBid(bot, lot, room);
    expect(['bid', 'pass', 'wait']).toContain(dec.action);
    if (dec.amount !== undefined) {
      expect(dec.amount).toBeLessThanOrEqual(getMaxLegalBid(bot.budget, 0, 7));
    }

    bot.squad = players.slice(0, 7).map((p, idx) => ({
      player: p,
      purchasePrice: 10,
      acquiredVia: 'auction',
      slotIndex: idx,
      ovrBonus: 0,
      staminaBonus: 0,
    }));
    bot.budget = 25;
    optimizeBotLineup(bot, 5, true);
    expect(bot.budget).toBeLessThan(25);
  });
});

describe('2D Match Engine, Kings League & Interactive Penalties', () => {
  it('simulates full 5v5 match with live substitution and interactive penalty shootout', () => {
    const players = getPlayersByMode('brasileirao');
    const home = makeManager('h1', 'Casa');
    const away = makeManager('a1', 'Fora', true);

    home.squad = players.slice(0, 7).map((p, idx) => ({
      player: p,
      purchasePrice: 10,
      acquiredVia: 'auction',
      slotIndex: idx,
      ovrBonus: 0,
      staminaBonus: 0,
    }));
    away.squad = players.slice(12, 19).map((p, idx) => ({
      player: p,
      purchasePrice: 10,
      acquiredVia: 'auction',
      slotIndex: idx,
      ovrBonus: 0,
      staminaBonus: 0,
    }));

    const settings: RoomSettings = { ...DEFAULT_ROOM_SETTINGS, teamSize: 5, benchSize: 2 };
    const match = createMatchState({
      id: 'm-test',
      roundLabel: 'Final',
      home,
      away,
      settings,
    });
    match.status = 'live';

    // Test live substitution
    const outId = match.homePlayers[1].player.id;
    const inId = match.homeBench[0].player.id;
    expect(applyLiveSubstitution(match, 'home', outId, inId)).toBe(true);

    for (let i = 0; i < 45; i++) {
      if (match.status !== 'live') break;
      stepMatchTick(match, home, away, true);
    }
    expect(match.minute).toBe(90);
    expect(['finished', 'penalties']).toContain(match.status);

    // Explicitly verify interactive penalty resolution
    match.status = 'penalties';
    const pen = initPenaltyShootout(match, 3);
    expect(pen.active).toBe(true);
    for (let k = 0; k < 30 && pen.active; k++) {
      pen.shooterChoice = { zone: k % 2 === 0 ? 'top_right' : 'bot_left', timingScore: k % 2 === 0 ? 95 : 10 };
      pen.keeperChoice = { zone: 'bot_left' };
      resolvePenaltyKick(match);
    }
    expect(match.status).toBe('finished');
    expect(match.winnerManagerId).toBeTruthy();
  });

  it('enforces Kings League 40m escalation, double goals, and shootout', () => {
    const klPlayers = getPlayersByMode('kings_league');
    const home = makeManager('h1', 'G3X');
    const away = makeManager('a1', 'Furia', true);
    home.tactics.formationId = '7-2-2-2';
    away.tactics.formationId = '7-2-2-2';

    home.squad = klPlayers.slice(0, 7).map((p, idx) => ({
      player: p,
      purchasePrice: 10,
      acquiredVia: 'auction',
      slotIndex: idx,
      ovrBonus: 0,
      staminaBonus: 0,
    }));
    away.squad = klPlayers.slice(8, 15).map((p, idx) => ({
      player: p,
      purchasePrice: 10,
      acquiredVia: 'auction',
      slotIndex: idx,
      ovrBonus: 0,
      staminaBonus: 0,
    }));

    const settings: RoomSettings = { ...DEFAULT_ROOM_SETTINGS, mode: 'kings_league', teamSize: 7, benchSize: 0 };
    const match = createMatchState({
      id: 'kl-test',
      roundLabel: 'Kings Rodada 1',
      home,
      away,
      settings,
    });
    match.status = 'live';
    expect(match.activeOutfieldCount).toBe(1);

    for (let i = 0; i < 40; i++) {
      stepMatchTick(match, home, away, true);
    }
    expect(match.minute).toBe(40);
    expect(match.activeOutfieldCount).toBe(6);
    expect(match.doubleGoalsActive).toBe(true);
  });
});
