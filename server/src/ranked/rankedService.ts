import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  getTierForMmr,
  type GameMode,
  type MatchHistoryRecord,
  type RankedProfile,
} from '@rei-do-leilao/shared';

export class RankedService {
  constructor(private db: DatabaseSync) {}

  getLeaderboard(limit = 50): RankedProfile[] {
    const rows = this.db
      .prepare(`
        SELECT u.id as userId, u.username, u.club_id as clubId,
               r.mmr, r.tier, r.wins, r.losses, r.titles, r.matches_played as matchesPlayed
        FROM ranked_profiles r
        JOIN users u ON u.id = r.user_id
        ORDER BY r.mmr DESC, r.titles DESC, r.wins DESC
        LIMIT ?
      `)
      .all(limit) as Array<{
      userId: string;
      username: string;
      clubId: string;
      mmr: number;
      tier: RankedProfile['tier'];
      wins: number;
      losses: number;
      titles: number;
      matchesPlayed: number;
    }>;

    return rows.map((r) => ({
      ...r,
      tier: getTierForMmr(r.mmr).id,
    }));
  }

  getUserHistory(userId: string, limit = 20): MatchHistoryRecord[] {
    const rows = this.db
      .prepare(`
        SELECT id, room_code as roomCode, mode, is_ranked as isRanked,
               placement, total_managers as totalManagers, mmr_delta as mmrDelta,
               champion_name as championName, team_ovr as teamOvr, created_at as createdAt
        FROM match_history
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
      `)
      .all(userId, limit) as Array<Omit<MatchHistoryRecord, 'isRanked'> & { isRanked: number }>;

    return rows.map((r) => ({
      ...r,
      isRanked: Boolean(r.isRanked),
    }));
  }

  recordTournamentOutcome(params: {
    userId: string;
    roomCode: string;
    mode: GameMode;
    isRanked: boolean;
    placement: number; // 1 = champion
    totalManagers: number;
    championName: string;
    teamOvr: number;
    opponentAvgMmr?: number;
  }): number {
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

    const current = this.db
      .prepare('SELECT mmr, wins, losses, titles, matches_played FROM ranked_profiles WHERE user_id = ?')
      .get(userId) as
      | { mmr: number; wins: number; losses: number; titles: number; matches_played: number }
      | undefined;

    if (!current) return 0;

    let mmrDelta = 0;
    const isTopHalf = placement <= Math.ceil(totalManagers / 2);

    if (isRanked) {
      const expected = 1 / (1 + Math.pow(10, (opponentAvgMmr - current.mmr) / 400));
      const actualScore = totalManagers <= 2 ? (placement === 1 ? 1 : 0) : 1 - (placement - 1) / (totalManagers - 1);
      const k = 36;
      mmrDelta = Math.round(k * (actualScore - expected));
      if (placement === 1 && mmrDelta < 18) mmrDelta = 18;
      if (placement > 1 && totalManagers <= 2 && mmrDelta > -12) mmrDelta = -12;
    }

    const newMmr = Math.max(600, current.mmr + mmrDelta);
    const newTier = getTierForMmr(newMmr).id;
    const addWin = placement === 1 || (totalManagers > 2 && isTopHalf) ? 1 : 0;
    const addLoss = addWin ? 0 : 1;
    const addTitle = placement === 1 ? 1 : 0;

    this.db
      .prepare(`
        UPDATE ranked_profiles
        SET mmr = ?, tier = ?, wins = wins + ?, losses = losses + ?, titles = titles + ?, matches_played = matches_played + 1
        WHERE user_id = ?
      `)
      .run(newMmr, newTier, addWin, addLoss, addTitle, userId);

    this.db
      .prepare(`
        INSERT INTO match_history
          (id, user_id, room_code, mode, is_ranked, placement, total_managers, mmr_delta, champion_name, team_ovr, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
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
        Date.now()
      );

    return mmrDelta;
  }
}
