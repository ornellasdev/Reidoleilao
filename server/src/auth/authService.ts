import crypto from 'node:crypto';
import { getTierForMmr, type RankedProfile, type UserPublic } from '@rei-do-leilao/shared';
import type { DbAdapter } from '../db/database.js';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, original] = stored.split(':');
  if (!salt || !original) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(original, 'hex'));
}

export class AuthService {
  constructor(private db: DbAdapter) {}

  async register(
    username: string,
    email: string,
    password: string
  ): Promise<{ user: UserPublic; token: string }> {
    const cleanName = username.trim().slice(0, 24);
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) throw new Error('Nome de técnico deve ter pelo menos 2 caracteres.');
    if (!cleanEmail.includes('@')) throw new Error('E-mail inválido.');
    if (password.length < 4) throw new Error('Senha deve ter pelo menos 4 caracteres.');

    const existing = await this.db.get<{ id: string }>(
      'SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR email = ?',
      [cleanName, cleanEmail]
    );
    if (existing) {
      throw new Error('Usuário ou e-mail já cadastrado.');
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const now = Date.now();
    await this.db.run(
      'INSERT INTO users (id, username, email, password_hash, club_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, cleanName, cleanEmail, hashPassword(password), 'br-fla', now]
    );

    await this.db.run(
      'INSERT INTO ranked_profiles (user_id, mmr, tier, wins, losses, titles, matches_played) VALUES (?, 1000, ?, 0, 0, 0, 0)',
      [userId, getTierForMmr(1000).id]
    );

    const token = await this.createSession(userId);
    const user = (await this.getUserById(userId))!;
    return { user, token };
  }

  async login(
    identifier: string,
    password: string
  ): Promise<{ user: UserPublic; token: string }> {
    const clean = identifier.trim();
    const row = await this.db.get<{ id: string; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE LOWER(username) = LOWER(?) OR email = LOWER(?)',
      [clean, clean]
    );

    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new Error('Credenciais inválidas.');
    }

    const token = await this.createSession(row.id);
    const user = (await this.getUserById(row.id))!;
    return { user, token };
  }

  async logout(token: string): Promise<void> {
    await this.db.run('DELETE FROM sessions WHERE token = ?', [token]);
  }

  async getUserByToken(token: string | undefined): Promise<UserPublic | null> {
    if (!token) return null;
    const row = await this.db.get<{ user_id: string; expires_at: number | string }>(
      'SELECT user_id, expires_at FROM sessions WHERE token = ?',
      [token]
    );
    if (!row) return null;
    if (Number(row.expires_at) < Date.now()) {
      await this.db.run('DELETE FROM sessions WHERE token = ?', [token]);
      return null;
    }
    return this.getUserById(row.user_id);
  }

  async getUserById(userId: string): Promise<UserPublic | null> {
    const u = await this.db.get<{ id: string; username: string; email: string; club_id: string }>(
      'SELECT id, username, email, club_id FROM users WHERE id = ?',
      [userId]
    );
    if (!u) return null;

    const r = await this.db.get<{
      user_id: string;
      mmr: number;
      tier: string;
      wins: number;
      losses: number;
      titles: number;
      matches_played: number;
    }>(
      'SELECT user_id, mmr, tier, wins, losses, titles, matches_played FROM ranked_profiles WHERE user_id = ?',
      [userId]
    );

    const mmr = Number(r?.mmr ?? 1000);
    const ranked: RankedProfile = {
      userId: u.id,
      username: u.username,
      clubId: u.club_id,
      mmr,
      tier: getTierForMmr(mmr).id,
      wins: Number(r?.wins ?? 0),
      losses: Number(r?.losses ?? 0),
      titles: Number(r?.titles ?? 0),
      matchesPlayed: Number(r?.matches_played ?? 0),
    };

    return {
      id: u.id,
      username: u.username,
      email: u.email,
      clubId: u.club_id,
      ranked,
    };
  }

  async updateClub(userId: string, clubId: string): Promise<UserPublic | null> {
    await this.db.run('UPDATE users SET club_id = ? WHERE id = ?', [clubId, userId]);
    return this.getUserById(userId);
  }

  private async createSession(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    await this.db.run(
      'INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
      [token, userId, now + SESSION_TTL_MS, now]
    );
    return token;
  }
}
