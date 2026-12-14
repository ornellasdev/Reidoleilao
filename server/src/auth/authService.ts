import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { getTierForMmr, type RankedProfile, type UserPublic } from '@rei-do-leilao/shared';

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
  constructor(private db: DatabaseSync) {}

  register(username: string, email: string, password: string): { user: UserPublic; token: string } {
    const cleanName = username.trim().slice(0, 24);
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) throw new Error('Nome de técnico deve ter pelo menos 2 caracteres.');
    if (!cleanEmail.includes('@')) throw new Error('E-mail inválido.');
    if (password.length < 4) throw new Error('Senha deve ter pelo menos 4 caracteres.');

    const existing = this.db
      .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR email = ?')
      .get(cleanName, cleanEmail) as { id: string } | undefined;
    if (existing) {
      throw new Error('Usuário ou e-mail já cadastrado.');
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const now = Date.now();
    this.db
      .prepare('INSERT INTO users (id, username, email, password_hash, club_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(userId, cleanName, cleanEmail, hashPassword(password), 'br-fla', now);

    this.db
      .prepare('INSERT INTO ranked_profiles (user_id, mmr, tier, wins, losses, titles, matches_played) VALUES (?, 1000, ?, 0, 0, 0, 0)')
      .run(userId, getTierForMmr(1000).id);

    const token = this.createSession(userId);
    const user = this.getUserById(userId)!;
    return { user, token };
  }

  login(identifier: string, password: string): { user: UserPublic; token: string } {
    const clean = identifier.trim();
    const row = this.db
      .prepare('SELECT id, password_hash FROM users WHERE LOWER(username) = LOWER(?) OR email = LOWER(?)')
      .get(clean, clean) as { id: string; password_hash: string } | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new Error('Credenciais inválidas.');
    }

    const token = this.createSession(row.id);
    const user = this.getUserById(row.id)!;
    return { user, token };
  }

  logout(token: string): void {
    this.db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }

  getUserByToken(token: string | undefined): UserPublic | null {
    if (!token) return null;
    const row = this.db
      .prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?')
      .get(token) as { user_id: string; expires_at: number } | undefined;
    if (!row) return null;
    if (row.expires_at < Date.now()) {
      this.db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      return null;
    }
    return this.getUserById(row.user_id);
  }

  getUserById(userId: string): UserPublic | null {
    const u = this.db
      .prepare('SELECT id, username, email, club_id FROM users WHERE id = ?')
      .get(userId) as { id: string; username: string; email: string; club_id: string } | undefined;
    if (!u) return null;

    const r = this.db
      .prepare('SELECT user_id, mmr, tier, wins, losses, titles, matches_played FROM ranked_profiles WHERE user_id = ?')
      .get(userId) as {
      user_id: string;
      mmr: number;
      tier: string;
      wins: number;
      losses: number;
      titles: number;
      matches_played: number;
    } | undefined;

    const mmr = r?.mmr ?? 1000;
    const ranked: RankedProfile = {
      userId: u.id,
      username: u.username,
      clubId: u.club_id,
      mmr,
      tier: getTierForMmr(mmr).id,
      wins: r?.wins ?? 0,
      losses: r?.losses ?? 0,
      titles: r?.titles ?? 0,
      matchesPlayed: r?.matches_played ?? 0,
    };

    return {
      id: u.id,
      username: u.username,
      email: u.email,
      clubId: u.club_id,
      ranked,
    };
  }

  updateClub(userId: string, clubId: string): UserPublic | null {
    this.db.prepare('UPDATE users SET club_id = ? WHERE id = ?').run(clubId, userId);
    return this.getUserById(userId);
  }

  private createSession(userId: string): string {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    this.db
      .prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(token, userId, now + SESSION_TTL_MS, now);
    return token;
  }
}
