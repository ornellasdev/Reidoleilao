import { describe, expect, it } from 'vitest';
import { convertPlaceholdersToPg, initDatabase } from '../db/database.js';
import { AuthService } from '../auth/authService.js';
import { RankedService } from '../ranked/rankedService.js';

describe('Dual-Engine Persistence (SQLite + Postgres Helper)', () => {
  it('converts positional ? placeholders to Postgres $1..$n outside string literals', () => {
    const sql =
      "SELECT id, '?' AS literal_q FROM users WHERE LOWER(username) = LOWER(?) OR email = ?";
    expect(convertPlaceholdersToPg(sql)).toBe(
      "SELECT id, '?' AS literal_q FROM users WHERE LOWER(username) = LOWER($1) OR email = $2"
    );
  });

  it('registers, logs in, updates ranked MMR & tiers, and reads match history asynchronously', async () => {
    const db = await initDatabase({ databaseUrl: '', sqlitePath: ':memory:' });
    expect(db.dialect).toBe('sqlite');

    const auth = new AuthService(db);
    const ranked = new RankedService(db);

    const reg = await auth.register('ReiTeste', 'rei@teste.com', '123456');
    expect(reg.user.username).toBe('ReiTeste');
    expect(reg.user.ranked.mmr).toBe(1000);
    expect(reg.user.ranked.tier).toBe('aspirante');

    const me = await auth.getUserByToken(reg.token);
    expect(me?.id).toBe(reg.user.id);

    const login = await auth.login('reiteste', '123456');
    expect(login.user.id).toBe(reg.user.id);

    const delta = await ranked.recordTournamentOutcome({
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

    const updated = (await auth.getUserById(reg.user.id))!;
    expect(updated.ranked.titles).toBe(1);
    expect(updated.ranked.mmr).toBeGreaterThan(1000);

    const leaderboard = await ranked.getLeaderboard(10);
    expect(leaderboard[0].username).toBe('ReiTeste');

    const history = await ranked.getUserHistory(reg.user.id, 10);
    expect(history.length).toBe(1);
    expect(history[0].placement).toBe(1);
    expect(history[0].isRanked).toBe(true);

    await db.close();
  });
});
