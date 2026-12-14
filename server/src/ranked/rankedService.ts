import crypto from 'node:crypto';
import {
  getTierForMmr,
  type GameMode,
  type MatchHistoryRecord,
  type RankedProfile,
} from '@rei-do-leilao/shared';
import type { DbAdapter } from '../db/database.js';

export class RankedService {
  constructor(private db: DbAdapter) {}

  async getLeaderboard(limit = 50): Promise<RankedProfile[]> {
    const rows = await this.db.all<{
      user_id: string;
      username: string;
      club_id: string;
      mmr: number;
      tier: RankedProfile['tier'];
      wins: number;
      losses: number;
      titles: number;
      matches_played: number;
    }>(
      `SELECT u.id AS user_id, u.username, u.club_id,
              r.mmr, r.tier, r.wins, r.losses, r.titles, r.matches_played
       FROM ranked_profiles r
       JOIN users u ON u.id = r.user_id
       ORDER BY r.mmr DESC, r.titles DESC, r.wins DESC
       LIMIT ?`,
      [limit]
    );

    return rows.map((r) => {
      const mmr = Number(r.mmr);
      return {
        userId: r.user_id,
        username: r.username,
        clubId: r.club_id,
        mmr,
        tier: getTierForMmr(mmr).id,
        wins: Number(r.wins),
        losses: Number(r.losses),
        titles: Number(r.titles),
        matchesPlayed: Number(r.matches_played),
      };
    });
  }

  async getUserHistory(userId: string, limit = 20): Promise<MatchHistoryRecord[]> {
    const rows = await this.db.all<{
      id: string;
      room_code: string;
      mode: GameMode;
      is_ranked: number;
      placement: number;
      total_managers: number;
      mmr_delta: number;
      champion_name: string;
      team_ovr: number;
      created_at: number | string;
    }>(
      `SELECT id, room_code, mode, is_ranked, placement, total_managers,
              mmr_delta, champion_name, team_ovr, created_at
       FROM match_history
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, limit]
    );

    return rows.map((r) => ({
      id: r.id,
      roomCode: r.room_code,
      mode: r.mode,
      isRanked: Boolean(Number(r.is_ranked)),
      placement: Number(r.placement),
      totalManagers: Number(r.total_managers),
      mmrDelta: Number(r.mmr_delta),
      championName: r.champion_name,
      teamOvr: Number(r.team_ovr),
      createdAt: Number(r.created_at),
    }));
  }

  async recordTournamentOutcome(params: {
    userId: string;
    roomCode: string;
    mode: GameMode;
    isRanked: boolean;
    placement: number; // 1 = champion
    totalManagers: number;
    championName: string;
    teamOvr: number;
    opponentAvgMmr?: number;
  }): Promise<number> {
    const {
      userId,
      roomCode,
      mode,
      isRanked,
      placement,
      totalManagers,
      championName,
      teamOvr,
      opponentAvgMmr = 1000,
    } = params;

    const current = await this.db.get<{
      mmr: number;
      wins: number;
      losses: number;
      titles: number;
      matches_played: number;
    }>('SELECT mmr, wins, losses, titles, matches_played FROM ranked_profiles WHERE user_id = ?', [
      userId,
    ]);

    if (!current) return 0;

    let mmrDelta = 0;
    const isTopHalf = placement <= Math.ceil(totalManagers / 2);
    const currentMmr = Number(current.mmr);

    if (isRanked) {
      const expected = 1 / (1 + Math.pow(10, (opponentAvgMmr - currentMmr) / 400));
      const actualScore =
        totalManagers <= 2
          ? placement === 1
            ? 1
            : 0
          : 1 - (placement - 1) / (totalManagers - 1);
      const k = 36;
      mmrDelta = Math.round(k * (actualScore - expected));
      if (placement === 1 && mmrDelta < 18) mmrDelta = 18;
      if (placement > 1 && totalManagers <= 2 && mmrDelta > -12) mmrDelta = -12;
    }

    const newMmr = Math.max(600, currentMmr + mmrDelta);
    const newTier = getTierForMmr(newMmr).id;
    const addWin = placement === 1 || (totalManagers > 2 && isTopHalf) ? 1 : 0;
    const addLoss = addWin ? 0 : 1;
    const addTitle = placement === 1 ? 1 : 0;

    await this.db.run(
      `UPDATE ranked_profiles
       SET mmr = ?, tier = ?, wins = wins + ?, losses = losses + ?, titles = titles + ?, matches_played = matches_played + 1
       WHERE user_id = ?`,
      [newMmr, newTier, addWin, addLoss, addTitle, userId]
    );

    await this.db.run(
      `INSERT INTO match_history
        (id, user_id, room_code, mode, is_ranked, placement, total_managers, mmr_delta, champion_name, team_ovr, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `mh-${crypto.randomUUID()}`,
        userId,
        roomCode,
        mode,
        isRanked ? 1 : 0,
        placement,
        totalManagers,
        mmrDelta,
        championName,
        teamOvr,
        Date.now(),
      ]
    );

    return mmrDelta;
  }
}
