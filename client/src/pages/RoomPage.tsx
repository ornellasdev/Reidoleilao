import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { RoomState } from '@rei-do-leilao/shared';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Header } from '../components/layout/Header';
import { PhaseStepper } from '../components/layout/PhaseStepper';
import { AuctionHistoryDrawer } from '../components/layout/AuctionHistoryDrawer';
import { PlayersPoolModal } from '../components/layout/PlayersPoolModal';
import { ChatWidget } from '../components/layout/ChatWidget';
import { LobbyView } from './room/LobbyView';
import { AuctionView } from './room/AuctionView';
import { TradeView } from './room/TradeView';
import { MarketView } from './room/MarketView';
import { LineupView } from './room/LineupView';
import { ChampionshipView } from './room/ChampionshipView';
import { ResultsView } from './room/ResultsView';

export function RoomPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { user, guestName, socket, activeSession, setActiveSession } = useApp();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [myManagerId, setMyManagerId] = useState<string>('');
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showPool, setShowPool] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const upperCode = code.toUpperCase();

    async function init() {
      try {
        const storedId = activeSession?.code === upperCode ? activeSession.managerId : undefined;
        const joined = await api.joinRoom(upperCode, {
          name: user?.username || guestName || 'Visitante',
          clubId: user?.clubId,
          managerId: storedId,
        });
        if (cancelled) return;
        setRoom(joined.room);
        setMyManagerId(joined.managerId);
        setActiveSession({
          code: upperCode,
          managerId: joined.managerId,
          isSpectator: joined.isSpectator,
        });
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [code]);

  useEffect(() => {
    if (!socket || !code || !myManagerId) return;
    const upperCode = code.toUpperCase();

    const onState = (next: RoomState) => {
      if (next.code === upperCode) setRoom(next);
    };

    socket.on('room:state', onState);
    socket.emit('room:subscribe', { code: upperCode, managerId: myManagerId });

    return () => {
      socket.off('room:state', onState);
    };
  }, [socket, code, myManagerId]);

  const handleLeave = () => {
    setActiveSession(null);
    navigate('/');
  };

  if (error) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="font-display text-2xl font-black">Sala não disponível</h1>
          <p className="text-sm opacity-75">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] font-bold text-sm cursor-pointer"
          >
            Voltar para o início
          </button>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center text-sm font-bold opacity-70">
          Entrando na mesa do leilão...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-20">
      <Header
        room={room}
        onOpenHistory={room.auction ? () => setShowHistory(true) : undefined}
        onOpenPool={() => setShowPool(true)}
        onLeaveRoom={handleLeave}
      />
      <PhaseStepper phase={room.phase} settings={room.settings} />

      <main className="flex-1">
        {room.phase === 'lobby' && (
          <LobbyView
            room={room}
            myManagerId={myManagerId}
            onSelectClub={(clubId) =>
              socket?.emit('lobby:club', { code: room.code, managerId: myManagerId, clubId })
            }
            onToggleReady={() =>
              socket?.emit('lobby:ready', { code: room.code, managerId: myManagerId })
            }
            onAddBot={(personality) =>
              socket?.emit('lobby:add_bot', { code: room.code, managerId: myManagerId, personality })
            }
            onRemoveManager={(targetId) =>
              socket?.emit('lobby:remove_manager', { code: room.code, managerId: myManagerId, targetId })
            }
            onChangeFormation={(formationId) =>
              socket?.emit('room:formation', { code: room.code, managerId: myManagerId, formationId })
            }
            onStartAuction={() =>
              socket?.emit('lobby:start', { code: room.code, managerId: myManagerId })
            }
          />
        )}

        {room.phase === 'auction' && (
          <AuctionView
            room={room}
            myManagerId={myManagerId}
            onBid={(amount) =>
              socket?.emit('auction:bid', { code: room.code, managerId: myManagerId, amount })
            }
            onPass={() =>
              socket?.emit('auction:pass', { code: room.code, managerId: myManagerId })
            }
            onUsePower={(power) =>
              socket?.emit('auction:power', { code: room.code, managerId: myManagerId, power })
            }
            onAssignSlot={(playerId, slotIndex) =>
              socket?.emit('auction:assign_slot', {
                code: room.code,
                managerId: myManagerId,
                playerId,
                slotIndex,
              })
            }
            onChangeFormation={(formationId) =>
              socket?.emit('room:formation', { code: room.code, managerId: myManagerId, formationId })
            }
            onToggleHideBudget={() =>
              socket?.emit('room:hide_budget', { code: room.code, managerId: myManagerId })
            }
          />
        )}

        {room.phase === 'trade' && (
          <TradeView
            room={room}
            myManagerId={myManagerId}
            onSendOffer={(toManagerId, offeredPlayerIds, requestedPlayerIds, cashFromSender) =>
              socket?.emit('trade:offer', {
                code: room.code,
                managerId: myManagerId,
                toManagerId,
                offeredPlayerIds,
                requestedPlayerIds,
                cashFromSender,
              })
            }
            onRespondOffer={(offerId, accept) =>
              socket?.emit('trade:respond', {
                code: room.code,
                managerId: myManagerId,
                offerId,
                accept,
              })
            }
            onReady={() =>
              socket?.emit('trade:ready', { code: room.code, managerId: myManagerId })
            }
          />
        )}

        {room.phase === 'market' && (
          <MarketView
            room={room}
            myManagerId={myManagerId}
            onBidMarket={(lotSlotIndex, amount, dropPlayerId) =>
              socket?.emit('market:bid', {
                code: room.code,
                managerId: myManagerId,
                lotSlotIndex,
                amount,
                dropPlayerId,
              })
            }
            onPassMarket={(lotSlotIndex) =>
              socket?.emit('market:pass', {
                code: room.code,
                managerId: myManagerId,
                lotSlotIndex,
              })
            }
          />
        )}

        {room.phase === 'lineup' && (
          <LineupView
            room={room}
            myManagerId={myManagerId}
            onUpdateTactics={(tactics) =>
              socket?.emit('lineup:tactics', { code: room.code, managerId: myManagerId, tactics })
            }
            onSwapSlot={(playerIdA, slotB) =>
              socket?.emit('lineup:swap', {
                code: room.code,
                managerId: myManagerId,
                playerIdA,
                slotB,
              })
            }
            onApplyTraining={(type, targetPlayerId) =>
              socket?.emit('lineup:train', {
                code: room.code,
                managerId: myManagerId,
                type,
                targetPlayerId,
              })
            }
            onReady={() =>
              socket?.emit('lineup:ready', { code: room.code, managerId: myManagerId })
            }
          />
        )}

        {room.phase === 'championship' && (
          <ChampionshipView
            room={room}
            myManagerId={myManagerId}
            onReadyMatch={() =>
              socket?.emit('match:ready', { code: room.code, managerId: myManagerId })
            }
            onChangeSpeed={(speed) =>
              socket?.emit('match:speed', { code: room.code, speed })
            }
            onLiveTactics={(tactics) =>
              socket?.emit('match:tactics', { code: room.code, managerId: myManagerId, tactics })
            }
            onLiveSub={(outPlayerId, inPlayerId) =>
              socket?.emit('match:sub', {
                code: room.code,
                managerId: myManagerId,
                outPlayerId,
                inPlayerId,
              })
            }
            onSubmitPenalty={(role, zone, timingScore) =>
              socket?.emit('match:penalty', {
                code: room.code,
                managerId: myManagerId,
                role,
                zone,
                timingScore,
              })
            }
          />
        )}

        {room.phase === 'results' && (
          <ResultsView
            room={room}
            myManagerId={myManagerId}
            onPlayAgain={() =>
              socket?.emit('room:play_again', { code: room.code, managerId: myManagerId })
            }
          />
        )}
      </main>

      <ChatWidget
        messages={room.chat}
        onSend={(text) => socket?.emit('room:chat', { code: room.code, managerId: myManagerId, text })}
      />

      <AuctionHistoryDrawer
        open={showHistory}
        onClose={() => setShowHistory(false)}
        history={room.auction?.history || []}
      />

      <PlayersPoolModal
        open={showPool}
        onClose={() => setShowPool(false)}
        mode={room.settings.mode}
        hideOvr={room.settings.hideOvr}
      />
    </div>
  );
}
