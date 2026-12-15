import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, requireSupabase, supabaseConfigError } from './supabase';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  walletLoading: boolean;
  points: number;
  inventory: string[];
  error: string;
  isPasswordRecovery: boolean;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  createEmailAccount: (email: string, password: string, username: string) => Promise<string>;
  updateUsername: (username: string) => Promise<void>;
  changePassword: (password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  awardWin: (roomId: string, game: string) => Promise<boolean>;
  buyItem: (itemId: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const authErrorMessage = (message: string) => message.toLowerCase().includes('unsupported provider')
  ? 'Google sign-in is disabled in this Supabase project. Enable the Google provider and add its OAuth client ID and secret in Supabase Authentication settings.'
  : message;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [walletLoading, setWalletLoading] = useState(false);
  const [points, setPoints] = useState(0);
  const [inventory, setInventory] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) {
      setError(supabaseConfigError);
      setLoading(false);
      return () => { active = false; };
    }
    const client = requireSupabase();
    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true);
      setUser(session?.user ?? null);
      setLoading(false);
      setError('');
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const refreshWallet = useCallback(async () => {
    if (!user || !isSupabaseConfigured) { setPoints(0); setInventory([]); return; }
    setPoints(0);
    setInventory([]);
    setWalletLoading(true);
    const client = requireSupabase();
    const [walletResult, itemsResult] = await Promise.all([
      client.from('torcheg_wallets').select('points').eq('user_id', user.id).maybeSingle(),
      client.from('torcheg_wallet_items').select('item_id').eq('user_id', user.id),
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

  
  // Keep the searchable profile table in sync for every permanent account,
  // including users who sign up with email or Google and never visit Friends.
  useEffect(() => {
    if (!user || user.is_anonymous || !isSupabaseConfigured) return;
    const metadataName = String(user.user_metadata?.username || user.user_metadata?.full_name || user.email?.split('@')[0] || '').trim();
    const candidate = metadataName.slice(0, 24);
    const primary = candidate.length >= 3 ? candidate : `player_${user.id.slice(0, 8)}`;
    const fallback = `player_${user.id.slice(0, 8)}`;
    const client = requireSupabase();
    void (async () => {
      const first = await client.from('torcheg_profiles').upsert({ user_id: user.id, username: primary, username_lower: primary.toLowerCase() }, { onConflict: 'user_id' });
      if (first.error?.code === '23505' && primary !== fallback) {
        const second = await client.from('torcheg_profiles').upsert({ user_id: user.id, username: fallback, username_lower: fallback.toLowerCase() }, { onConflict: 'user_id' });
        if (second.error) setError(`Could not create your searchable profile: ${second.error.message}`);
      } else if (first.error) setError(`Could not create your searchable profile: ${first.error.message}`);
    })();
  }, [user?.id, user?.is_anonymous, user?.user_metadata?.username, user?.user_metadata?.full_name, user?.email]);

const signInWithGoogle = useCallback(async () => {
    setError('');
    if (!isSupabaseConfigured) { setError(supabaseConfigError); throw new Error(supabaseConfigError); }
    // Supabase returns a successful OAuth start even when Google is disabled; the
    // browser then lands on a raw 400 response. Detect that setup issue here.
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
      const response = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } });
      const settings = await response.json();
      if (settings?.external?.google !== true && !settings?.external?.providers?.includes?.('google')) {
        const message = 'Google sign-in is disabled in this Supabase project. In Supabase, open Authentication → Sign In / Providers → Google, enable it, and add your Google OAuth client ID and secret.';
        setError(message);
        throw new Error(message);
      }
    } catch (preflightError) {
      if (preflightError instanceof Error && preflightError.message.startsWith('Google sign-in is disabled')) throw preflightError;
      // If the public settings endpoint is unavailable, let Supabase report the actual result.
    }
    const redirectTo = `${window.location.origin}/account`;
    const { error: oauthError } = await requireSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (oauthError) { setError(authErrorMessage(oauthError.message)); throw oauthError; }
  }, []);

  const createEmailAccount = useCallback(async (email: string, password: string, username: string) => {
    setError('');
    if (!isSupabaseConfigured) { setError(supabaseConfigError); throw new Error(supabaseConfigError); }
    const { data, error: signUpError } = await requireSupabase().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/account`, data: { username: username.trim(), full_name: username.trim() } },
    });
    if (signUpError) { setError(signUpError.message); throw signUpError; }
    return data.session ? 'Account created. Your wallet is ready.' : 'If this is a new account, check your inbox for a confirmation link. If you already have an account, switch to Sign in or use Forgot password.';
  }, []);

  const updateUsername = useCallback(async (username: string) => {
    const clean = username.trim();
    if (!user || clean.length < 3 || clean.length > 24) throw new Error('Username must be 3–24 characters.');
    const client = requireSupabase();
    const { data: taken, error: lookupError } = await client.from('torcheg_profiles').select('user_id').eq('username_lower', clean.toLowerCase()).neq('user_id', user.id).maybeSingle();
    if (lookupError) { setError(lookupError.message); throw lookupError; }
    if (taken) throw new Error('That username is already in use.');
    const { data, error: updateError } = await client.auth.updateUser({ data: { username: clean, full_name: clean } });
    if (updateError) { setError(updateError.message); throw updateError; }
    const { error: profileError } = await client.from('torcheg_profiles').upsert({ user_id: user.id, username: clean, username_lower: clean.toLowerCase() }, { onConflict: 'user_id' });
    if (profileError) { setError(profileError.message); throw profileError; }
    setUser(data.user);
  }, [user]);

  const changePassword = useCallback(async (password: string) => {
    if (password.length < 8) throw new Error('Password must be at least 8 characters.');
    const { error: updateError } = await requireSupabase().auth.updateUser({ password });
    if (updateError) { setError(updateError.message); throw updateError; }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    setError('');
    if (!isSupabaseConfigured) { setError(supabaseConfigError); throw new Error(supabaseConfigError); }
    const { error: resetError } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/account` });
    if (resetError) { setError(resetError.message); throw resetError; }
    return 'If an account exists for that email, a password-reset link has been sent. Check your inbox and spam folder.';
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setError('');
    if (!isSupabaseConfigured) { setError(supabaseConfigError); throw new Error(supabaseConfigError); }
    const { error: signInError } = await requireSupabase().auth.signInWithPassword({ email, password });
    if (signInError) { setError(signInError.message); throw signInError; }
  }, []);

  const signOut = useCallback(async () => {
    const { error: authError } = await requireSupabase().auth.signOut();
    if (authError) { setError(authError.message); throw authError; }
    setPoints(0);
    setInventory([]);
  }, []);

  const awardWin = useCallback(async (roomId: string, game: string) => {
    if (!isSupabaseConfigured) { setError(supabaseConfigError); throw new Error(supabaseConfigError); }
    if (!user) throw new Error('Sign in before earning points.');
    const { data, error: rpcError } = await requireSupabase().rpc('torcheg_award_win', { p_room_id: roomId, p_game: game });
    if (rpcError) { setError(rpcError.message); throw rpcError; }
    await refreshWallet();
    const row = Array.isArray(data) ? data[0] : data;
    return Boolean(row?.awarded);
  }, [user, refreshWallet]);

  const buyItem = useCallback(async (itemId: string) => {
    if (!isSupabaseConfigured) { setError(supabaseConfigError); throw new Error(supabaseConfigError); }
    if (!user) throw new Error('Sign in to use the shop.');
    const { error: rpcError } = await requireSupabase().rpc('torcheg_buy_item', { p_item_id: itemId });
    if (rpcError) { setError(rpcError.message); throw rpcError; }
    await refreshWallet();
  }, [user, refreshWallet]);

  const value = useMemo(() => ({
    user, loading, walletLoading, points, inventory, error, isPasswordRecovery,
    clearError: () => setError(''),
    signInWithGoogle, createEmailAccount, updateUsername, changePassword, requestPasswordReset, signInWithEmail, signOut, refreshWallet, awardWin, buyItem,
  }), [user, loading, walletLoading, points, inventory, error, isPasswordRecovery, signInWithGoogle, createEmailAccount, updateUsername, changePassword, requestPasswordReset, signInWithEmail, signOut, refreshWallet, awardWin, buyItem]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
};
