import type {
  GameMode,
  MatchHistoryRecord,
  PublicRoomSummary,
  RankedProfile,
  RoomSettings,
  RoomState,
  UserPublic,
} from '@rei-do-leilao/shared';

const TOKEN_KEY = 'rei_leilao_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erro na requisição');
  }
  return data as T;
}

export const api = {
  health: () => apiFetch<{ ok: boolean; onlineCount: number; publicRoomsCount: number }>('/api/health'),
  register: (username: string, email: string, password: string) =>
    apiFetch<{ user: UserPublic; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),
  login: (identifier: string, password: string) =>
    apiFetch<{ user: UserPublic; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => apiFetch<{ user: UserPublic | null }>('/api/auth/me'),
  updateClub: (clubId: string) =>
    apiFetch<{ user: UserPublic }>('/api/auth/club', {
      method: 'POST',
      body: JSON.stringify({ clubId }),
    }),
  leaderboard: () => apiFetch<{ leaderboard: RankedProfile[] }>('/api/ranked/leaderboard'),
  history: () => apiFetch<{ history: MatchHistoryRecord[] }>('/api/ranked/history'),
  listRooms: () => apiFetch<{ rooms: PublicRoomSummary[]; onlineCount: number }>('/api/rooms'),
  createRoom: (payload: { hostName: string; hostClubId?: string; settings: Partial<RoomSettings> }) =>
    apiFetch<{ code: string; managerId: string; room: RoomState }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  joinRoom: (code: string, payload: { name: string; clubId?: string; managerId?: string }) =>
    apiFetch<{ room: RoomState; managerId: string; isSpectator: boolean }>(`/api/rooms/${code}/join`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getRoom: (code: string) => apiFetch<{ room: RoomState }>(`/api/rooms/${code}`),
  getModePlayers: (mode: GameMode) => apiFetch<{ players: unknown[]; clubs: unknown[] }>(`/api/modes/${mode}/players`),
};
