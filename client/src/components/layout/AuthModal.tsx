import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api, setStoredToken } from '../../services/api';

export function AuthModal() {
  const { showAuthModal, setShowAuthModal, setUser } = useApp();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!showAuthModal) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        tab === 'login'
          ? await api.login(username, password)
          : await api.register(username, email, password);
      setStoredToken(res.token);
      setUser(res.user);
      setShowAuthModal(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-[#0F211C] border border-[#0B3B2E]/15 dark:border-white/15 rounded-2xl max-w-md w-full shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-black">Conta do Técnico</h2>
          <button
            onClick={() => setShowAuthModal(false)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/10 mb-4">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`py-2 rounded-lg text-sm font-bold cursor-pointer ${
              tab === 'login' ? 'bg-white dark:bg-[#0B3B2E] shadow-sm' : 'opacity-70'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`py-2 rounded-lg text-sm font-bold cursor-pointer ${
              tab === 'register' ? 'bg-white dark:bg-[#0B3B2E] shadow-sm' : 'opacity-70'
            }`}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">
              {tab === 'login' ? 'Usuário ou E-mail' : 'Nome do Técnico'}
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={tab === 'login' ? 'Seu apelido ou e-mail' : 'Ex: MestreDoLance'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B3B2E]/20 dark:border-white/20 bg-transparent text-sm"
            />
          </div>

          {tab === 'register' && (
            <div>
              <label className="block text-xs font-bold mb-1">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B3B2E]/20 dark:border-white/20 bg-transparent text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">Senha</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B3B2E]/20 dark:border-white/20 bg-transparent text-sm"
            />
          </div>

          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-bold text-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Carregando...' : tab === 'login' ? 'Entrar na Arena' : 'Criar Conta Grátis'}
          </button>
        </form>
      </div>
    </div>
  );
}
