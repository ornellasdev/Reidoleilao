import { describe, expect, it } from 'vitest';
import { openDatabase } from '../db/database.js';
import { AuthService } from '../auth/authService.js';
import { RankedService } from '../ranked/rankedService.js';

describe('SQLite Auth & Ranked Persistence', () => {
  it('registers, logs in, updates ranked MMR & tiers, and reads match history', () => {
    const db = openDatabase(':memory:');
    const auth = new AuthService(db);
    const ranked = new RankedService(db);

    const reg = auth.register('ReiTeste', 'rei@teste.com', '123456');
    expect(reg.user.username).toBe('ReiTeste');
    expect(reg.user.ranked.mmr).toBe(1000);
    expect(reg.user.ranked.tier).toBe('aspirante');

    const me = auth.getUserByToken(reg.token);
    expect(me?.id).toBe(reg.user.id);

    const login = auth.login('reiteste', '123456');
    expect(login.user.id).toBe(reg.user.id);

    const delta = ranked.recordTournamentOutcome({
      userId: reg.user.id,
      roomCode: 'ABC123',
      mode: 'brasileirao',
      isRanked: true,
      placement: 1,
      totalManagers: 2,
      championName: 'ReiTeste',
      teamOvr: 84.5,
    });
    expect(delta).toBeGreaterThanOrEqual(18);

    const updated = auth.getUserById(reg.user.id)!;
    expect(updated.ranked.titles).toBe(1);
    expect(updated.ranked.mmr).toBeGreaterThan(1000);

    const leaderboard = ranked.getLeaderboard(10);
    expect(leaderboard[0].username).toBe('ReiTeste');

    const history = ranked.getUserHistory(reg.user.id, 10);
    expect(history.length).toBe(1);
    expect(history[0].placement).toBe(1);
  });
});
