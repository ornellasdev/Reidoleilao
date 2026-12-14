import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import {
  getClubsByMode,
  getPlayersByMode,
  type AuctionPowerType,
  type BotPersonality,
  type GameMode,
  type PenaltyZone,
  type RoomSettings,
  type Tactics,
  type TrainingType,
} from '@rei-do-leilao/shared';
import { initDatabase } from './db/database.js';
import { AuthService } from './auth/authService.js';
import { RankedService } from './ranked/rankedService.js';
import { RoomManager } from './rooms/RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);

function resolveCorsOrigin(): string | string[] {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw || raw === '*') return '*';
  const origins = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return origins.length === 1 ? origins[0] : origins;
}

function extractToken(req: express.Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return undefined;
}

async function bootstrap() {
  const corsOrigin = resolveCorsOrigin();
  const app = express();
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: corsOrigin },
  });

  const db = await initDatabase();
  const authService = new AuthService(db);
  const rankedService = new RankedService(db);
  const roomManager = new RoomManager(io, rankedService);

  // ================= REST API =================

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      db: db.dialect,
      onlineCount: roomManager.getOnlineCount(),
      publicRoomsCount: roomManager.listPublicRooms().length,
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, email, password } = req.body || {};
      const result = await authService.register(
        String(username || ''),
        String(email || ''),
        String(password || '')
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { identifier, password } = req.body || {};
      const result = await authService.login(String(identifier || ''), String(password || ''));
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    const token = extractToken(req);
    if (token) await authService.logout(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', async (req, res) => {
    try {
      const user = await authService.getUserByToken(extractToken(req));
      res.json({ user });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/club', async (req, res) => {
    try {
      const user = await authService.getUserByToken(extractToken(req));
      if (!user) {
        res.status(401).json({ error: 'Não autenticado.' });
        return;
      }
      const updated = await authService.updateClub(user.id, String(req.body?.clubId || 'br-fla'));
      res.json({ user: updated });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/ranked/leaderboard', async (_req, res) => {
    try {
      res.json({ leaderboard: await rankedService.getLeaderboard(50) });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/ranked/history', async (req, res) => {
    try {
      const user = await authService.getUserByToken(extractToken(req));
      if (!user) {
        res.json({ history: [] });
        return;
      }
      res.json({ history: await rankedService.getUserHistory(user.id, 20) });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({
      rooms: roomManager.listPublicRooms(),
      onlineCount: roomManager.getOnlineCount(),
    });
  });

  app.post('/api/rooms', async (req, res) => {
    try {
      const user = await authService.getUserByToken(extractToken(req));
      const { hostName, hostClubId, settings } = req.body as {
        hostName?: string;
        hostClubId?: string;
        settings?: Partial<RoomSettings>;
      };
      const { room, hostManagerId } = roomManager.createRoom({
        hostName: hostName || user?.username || 'Técnico',
        hostUserId: user?.id,
        hostClubId: hostClubId || user?.clubId,
        settings,
      });
      res.json({ code: room.code, managerId: hostManagerId, room });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/rooms/:code/join', async (req, res) => {
    try {
      const user = await authService.getUserByToken(extractToken(req));
      const { name, clubId, managerId } = req.body || {};
      const result = roomManager.joinRoom({
        code: req.params.code,
        name: name || user?.username || 'Visitante',
        userId: user?.id,
        clubId: clubId || user?.clubId,
        managerId,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/rooms/:code', (req, res) => {
    const room = roomManager.getRoom(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Sala não encontrada.' });
      return;
    }
    res.json({ room });
  });

  app.get('/api/modes/:mode/players', (req, res) => {
    const mode = req.params.mode as GameMode;
    res.json({
      players: getPlayersByMode(mode),
      clubs: getClubsByMode(mode),
    });
  });

  // ================= SOCKET.IO =================

  io.on('connection', (socket) => {
    socket.on('room:subscribe', (payload: { code: string; managerId?: string }) => {
      const code = payload.code?.toUpperCase();
      if (!code) return;
      socket.join(code);
      if (payload.managerId) {
        roomManager.attachSocket(code, payload.managerId, socket.id);
      } else {
        const room = roomManager.getRoom(code);
        if (room) socket.emit('room:state', room);
      }
    });

    socket.on('lobby:club', (p: { code: string; managerId: string; clubId: string }) => {
      roomManager.selectClub(p.code, p.managerId, p.clubId);
    });

    socket.on('lobby:ready', (p: { code: string; managerId: string }) => {
      roomManager.toggleReady(p.code, p.managerId);
    });

    socket.on('lobby:add_bot', (p: { code: string; managerId: string; personality: BotPersonality }) => {
      roomManager.addBotToLobby(p.code, p.managerId, p.personality);
    });

    socket.on('lobby:remove_manager', (p: { code: string; managerId: string; targetId: string }) => {
      roomManager.removeManagerFromLobby(p.code, p.managerId, p.targetId);
    });

    socket.on('lobby:start', (p: { code: string; managerId: string }, ack?: (res: { error?: string }) => void) => {
      try {
        roomManager.startAuction(p.code, p.managerId);
        ack?.({});
      } catch (err) {
        ack?.({ error: (err as Error).message });
      }
    });

    socket.on('room:chat', (p: { code: string; managerId: string; text: string }) => {
      roomManager.sendChat(p.code, p.managerId, p.text);
    });

    socket.on('room:hide_budget', (p: { code: string; managerId: string }) => {
      roomManager.toggleHideBudget(p.code, p.managerId);
    });

    socket.on('room:formation', (p: { code: string; managerId: string; formationId: string }) => {
      roomManager.updateFormation(p.code, p.managerId, p.formationId);
    });

    socket.on('auction:bid', (p: { code: string; managerId: string; amount: number }, ack?: (res: { error?: string }) => void) => {
      const res = roomManager.placeAuctionBid(p.code, p.managerId, p.amount);
      ack?.(res);
    });

    socket.on('auction:pass', (p: { code: string; managerId: string }) => {
      roomManager.passAuctionLot(p.code, p.managerId);
    });

    socket.on('auction:power', (p: { code: string; managerId: string; power: AuctionPowerType }, ack?: (res: { error?: string }) => void) => {
      const res = roomManager.useAuctionPower(p.code, p.managerId, p.power);
      ack?.(res);
    });

    socket.on('auction:assign_slot', (p: { code: string; managerId: string; playerId: string; slotIndex: number }) => {
      roomManager.assignPlayerToSlot(p.code, p.managerId, p.playerId, p.slotIndex);
    });

    socket.on(
      'trade:offer',
      (
        p: {
          code: string;
          managerId: string;
          toManagerId: string;
          offeredPlayerIds: string[];
          requestedPlayerIds: string[];
          cashFromSender: number;
        },
        ack?: (res: { error?: string }) => void
      ) => {
        const res = roomManager.sendTradeOffer(
          p.code,
          p.managerId,
          p.toManagerId,
          p.offeredPlayerIds,
          p.requestedPlayerIds,
          p.cashFromSender
        );
        ack?.(res);
      }
    );

    socket.on('trade:respond', (p: { code: string; managerId: string; offerId: string; accept: boolean }) => {
      roomManager.respondTradeOffer(p.code, p.managerId, p.offerId, p.accept);
    });

    socket.on('trade:ready', (p: { code: string; managerId: string }) => {
      roomManager.readyTradePhase(p.code, p.managerId);
    });

    socket.on(
      'market:bid',
      (
        p: { code: string; managerId: string; lotSlotIndex: number; amount: number; dropPlayerId: string },
        ack?: (res: { error?: string }) => void
      ) => {
        const res = roomManager.placeMarketBid(p.code, p.managerId, p.lotSlotIndex, p.amount, p.dropPlayerId);
        ack?.(res);
      }
    );

    socket.on('market:pass', (p: { code: string; managerId: string; lotSlotIndex: number }) => {
      roomManager.passMarketLot(p.code, p.managerId, p.lotSlotIndex);
    });

    socket.on('lineup:tactics', (p: { code: string; managerId: string; tactics: Partial<Tactics> }) => {
      roomManager.updateManagerTactics(p.code, p.managerId, p.tactics);
    });

    socket.on('lineup:swap', (p: { code: string; managerId: string; playerIdA: string; slotB: number }) => {
      roomManager.swapSquadSlots(p.code, p.managerId, p.playerIdA, p.slotB);
    });

    socket.on(
      'lineup:train',
      (p: { code: string; managerId: string; type: TrainingType; targetPlayerId?: string }, ack?: (res: { error?: string }) => void) => {
        const res = roomManager.applyTraining(p.code, p.managerId, p.type, p.targetPlayerId);
        ack?.(res);
      }
    );

    socket.on('lineup:ready', (p: { code: string; managerId: string }) => {
      roomManager.readyLineupPhase(p.code, p.managerId);
    });

    socket.on('match:ready', (p: { code: string; managerId: string }) => {
      roomManager.readyForMatch(p.code, p.managerId);
    });

    socket.on('match:speed', (p: { code: string; speed: 1 | 2 | 4 }) => {
      roomManager.setMatchSpeed(p.code, p.speed);
    });

    socket.on('match:tactics', (p: { code: string; managerId: string; tactics: Partial<Tactics> }) => {
      roomManager.liveMatchTactics(p.code, p.managerId, p.tactics);
    });

    socket.on('match:sub', (p: { code: string; managerId: string; outPlayerId: string; inPlayerId: string }) => {
      roomManager.liveMatchSubstitution(p.code, p.managerId, p.outPlayerId, p.inPlayerId);
    });

    socket.on(
      'match:penalty',
      (p: { code: string; managerId: string; role: 'shooter' | 'keeper'; zone: PenaltyZone; timingScore?: number }) => {
        roomManager.submitPenaltyAction(p.code, p.managerId, p.role, p.zone, p.timingScore);
      }
    );

    socket.on('room:play_again', (p: { code: string; managerId: string }) => {
      roomManager.playAgain(p.code, p.managerId);
    });

    socket.on(
      'ranked:queue',
      async (
        p: { token?: string; name?: string; type: 'md1_1v1' | 'copa_4'; instantBotFallback?: boolean },
        ack?: (res: { matchedRoomCode?: string; managerId?: string; queued?: boolean }) => void
      ) => {
        try {
          const user = await authService.getUserByToken(p.token);
          const res = roomManager.joinRankedQueue({
            socketId: socket.id,
            userId: user?.id,
            name: user?.username || p.name || 'Desafiante',
            clubId: user?.clubId || 'br-fla',
            mmr: user?.ranked.mmr || 1000,
            type: p.type,
            instantBotFallback: p.instantBotFallback,
          });
          ack?.(res);
        } catch {
          ack?.({});
        }
      }
    );

    socket.on('ranked:leave', () => {
      roomManager.leaveRankedQueue(socket.id);
    });

    socket.on('disconnect', () => {
      roomManager.handleDisconnect(socket.id);
    });
  });

  // Serve built frontend in production
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  httpServer.listen(PORT, () => {
    console.log(`Rei do Leilão server running on http://localhost:${PORT} (db: ${db.dialect})`);
  });

  const shutdown = async () => {
    roomManager.shutdown();
    httpServer.close();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

bootstrap().catch((err) => {
  console.error('Failed to start Rei do Leilão server:', err);
  process.exit(1);
});
