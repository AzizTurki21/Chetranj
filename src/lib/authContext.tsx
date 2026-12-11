import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  walletLoading: boolean;
  points: number;
  inventory: string[];
  error: string;
  clearError: () => void;
  signInAsGuest: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  awardWin: (roomId: string, game: string) => Promise<boolean>;
  buyItem: (itemId: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [walletLoading, setWalletLoading] = useState(false);
  const [points, setPoints] = useState(0);
  const [inventory, setInventory] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
      setError('');
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const refreshWallet = useCallback(async () => {
    if (!user || !isSupabaseConfigured()) { setPoints(0); setInventory([]); return; }
    setPoints(0);
    setInventory([]);
    setWalletLoading(true);
    const [walletResult, itemsResult] = await Promise.all([
      supabase.from('torcheg_wallets').select('points').eq('user_id', user.id).maybeSingle(),
      supabase.from('torcheg_wallet_items').select('item_id').eq('user_id', user.id),
    ]);
    if (walletResult.error || itemsResult.error) {
      setError('Wallet setup is incomplete. Run the Torcheg wallet migration in Supabase.');
    } else {
      setPoints(walletResult.data?.points ?? 0);
      setInventory((itemsResult.data ?? []).map((item) => item.item_id));
    }
    setWalletLoading(false);
  }, [user]);

  useEffect(() => {
    if (!user) { setPoints(0); setInventory([]); return; }
    void refreshWallet();
  }, [user, refreshWallet]);

  const signInAsGuest = useCallback(async () => {
    setError('');
    const { error: authError } = await supabase.auth.signInAnonymously();
    if (authError) { setError(authError.message); throw authError; }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError('');
    if (!isSupabaseConfigured()) { const message = 'Supabase is not configured.'; setError(message); throw new Error(message); }
    const redirectTo = `${window.location.origin}/account`;
    if (user?.is_anonymous) {
      const { data, error: linkError } = await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo } });
      if (linkError) { setError(linkError.message); throw linkError; }
      if (data.url) window.location.assign(data.url);
      return;
    }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (oauthError) { setError(oauthError.message); throw oauthError; }
  }, [user]);

  const signOut = useCallback(async () => {
    const { error: authError } = await supabase.auth.signOut();
    if (authError) { setError(authError.message); throw authError; }
    setPoints(0);
    setInventory([]);
  }, []);

  const awardWin = useCallback(async (roomId: string, game: string) => {
    if (!user) throw new Error('Sign in before earning points.');
    const { data, error: rpcError } = await supabase.rpc('torcheg_award_win', { p_room_id: roomId, p_game: game });
    if (rpcError) { setError(rpcError.message); throw rpcError; }
    await refreshWallet();
    const row = Array.isArray(data) ? data[0] : data;
    return Boolean(row?.awarded);
  }, [user, refreshWallet]);

  const buyItem = useCallback(async (itemId: string) => {
    if (!user) throw new Error('Sign in to use the shop.');
    const { error: rpcError } = await supabase.rpc('torcheg_buy_item', { p_item_id: itemId });
    if (rpcError) { setError(rpcError.message); throw rpcError; }
    await refreshWallet();
  }, [user, refreshWallet]);

  const value = useMemo(() => ({
    user, loading, walletLoading, points, inventory, error,
    clearError: () => setError(''),
    signInAsGuest, signInWithGoogle, signOut, refreshWallet, awardWin, buyItem,
  }), [user, loading, walletLoading, points, inventory, error, signInAsGuest, signInWithGoogle, signOut, refreshWallet, awardWin, buyItem]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
};
