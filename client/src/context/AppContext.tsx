import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { UserPublic } from '@rei-do-leilao/shared';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { soundEngine } from '../audio/soundEngine';

interface ActiveRoomSession {
  code: string;
  managerId: string;
  isSpectator?: boolean;
}

interface AppContextValue {
  user: UserPublic | null;
  setUser: (u: UserPublic | null) => void;
  guestName: string;
  setGuestName: (n: string) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  muted: boolean;
  toggleMute: () => void;
  streamMode: boolean;
  toggleStreamMode: () => void;
  activeSession: ActiveRoomSession | null;
  setActiveSession: (s: ActiveRoomSession | null) => void;
  socket: Socket | null;
  showHowToPlay: boolean;
  setShowHowToPlay: (v: boolean) => void;
  showChangelog: boolean;
  setShowChangelog: (v: boolean) => void;
  showAuthModal: boolean;
  setShowAuthModal: (v: boolean) => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [guestName, setGuestNameState] = useState<string>(
    () => localStorage.getItem('rei_guest_name') || 'Olheiro'
  );
  const [darkMode, setDarkMode] = useState<boolean>(
    () => localStorage.getItem('rei_dark_mode') === '1'
  );
  const [muted, setMuted] = useState<boolean>(false);
  const [streamMode, setStreamMode] = useState<boolean>(false);
  const [activeSession, setActiveSessionState] = useState<ActiveRoomSession | null>(() => {
    try {
      const raw = localStorage.getItem('rei_active_room');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [socket, setSocket] = useState<Socket | null>(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('rei_dark_mode', darkMode ? '1' : '0');
  }, [darkMode]);

  useEffect(() => {
    if (getStoredToken()) {
      api
        .me()
        .then((res) => setUser(res.user))
        .catch(() => setStoredToken(null));
    }
  }, []);

  useEffect(() => {
    const s = io({ transports: ['websocket', 'polling'] });
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, []);

  const setGuestName = (n: string) => {
    setGuestNameState(n);
    localStorage.setItem('rei_guest_name', n);
  };

  const setActiveSession = (s: ActiveRoomSession | null) => {
    setActiveSessionState(s);
    if (s) localStorage.setItem('rei_active_room', JSON.stringify(s));
    else localStorage.removeItem('rei_active_room');
  };

  const toggleDarkMode = () => setDarkMode((v) => !v);
  const toggleMute = () => {
    setMuted((v) => {
      soundEngine.muted = !v;
      return !v;
    });
  };
  const toggleStreamMode = () => setStreamMode((v) => !v);

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        guestName,
        setGuestName,
        darkMode,
        toggleDarkMode,
        muted,
        toggleMute,
        streamMode,
        toggleStreamMode,
        activeSession,
        setActiveSession,
        socket,
        showHowToPlay,
        setShowHowToPlay,
        showChangelog,
        setShowChangelog,
        showAuthModal,
        setShowAuthModal,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
