import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, LogIn, LogOut, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext';

export const Account: React.FC = () => {
  const { user, loading, points, signInAsGuest, signInWithGoogle, createEmailAccount, signInWithEmail, signOut, error, clearError } = useAuth();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'create' | 'signin'>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); clearError(); setNotice('');
    try { const result = await action(); if (typeof result === 'string') setNotice(result); } catch { /* The auth provider exposes the message. */ }
    finally { setBusy(false); }
  };
  const submitEmail = (event: React.FormEvent) => {
    event.preventDefault();
    void run(() => mode === 'signin' && !user ? signInWithEmail(email, password) : createEmailAccount(email, password));
  };

  return (
    <main className="mx-auto w-full max-w-2xl pb-24 text-[#f4ead8]">
      <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16} /> Back to café</Link>
      <section className="rounded-3xl border border-[#d6aa76]/20 bg-[#211811] p-6 sm:p-9">
        <p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">Torcheg account</p>
        <h1 className="mt-2 font-serif text-4xl">Keep your café points</h1>
        <p className="mt-3 text-sm leading-6 text-[#b8a48c]">Play as a guest, create an account with email, or sign in with Google. Your wallet and shop items follow the Supabase account.</p>
        {loading ? <p className="mt-7 text-sm text-[#a28d72]">Checking your session…</p> : user ? (
          <div className="mt-7 rounded-2xl border border-white/10 bg-black/15 p-5">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4b3021] text-[#e1b06b]"><UserRound size={19} /></span><div><div className="font-medium">{user.user_metadata?.full_name || user.email || (user.is_anonymous ? 'Guest player' : 'Torcheg player')}</div><div className="text-xs text-[#a28d72]">{user.is_anonymous ? 'Guest account · saved in this browser' : 'Signed in · wallet saved to your account'}</div></div></div>
            <div className="mt-5 flex flex-wrap items-center gap-3"><span className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm text-[#e2b474]">{points} café points</span>
              {user.is_anonymous ? <button disabled={busy} onClick={() => void run(signInWithGoogle)} className="rounded-xl bg-[#c78348] px-4 py-2.5 text-sm font-semibold text-[#24160f] disabled:opacity-50">Link Google and save progress</button> : <button disabled={busy} onClick={() => void run(signOut)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-[#c8b49a] disabled:opacity-50"><LogOut size={15} /> Sign out</button>}
            </div>
            {user.is_anonymous && <form onSubmit={submitEmail} className="mt-5 grid gap-2 rounded-xl border border-white/10 p-4">
              <p className="mb-1 text-sm text-[#d9c399]">Or link an email and password to this guest wallet.</p>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-[#d3a66b]/60" />
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-[#d3a66b]/60" />
              <button disabled={busy} className="rounded-lg bg-[#4b3021] px-3 py-2 text-sm font-semibold text-[#e8d2b3] disabled:opacity-50">Link email to guest account</button>
            </form>}
          </div>
        ) : (
          <div className="mt-7">
            <div className="grid gap-3 sm:grid-cols-2">
              <button disabled={busy} onClick={() => void run(signInAsGuest)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-4 font-semibold text-[#ead8bf] disabled:opacity-50"><UserRound size={17} /> Continue as guest</button>
              <button disabled={busy} onClick={() => void run(signInWithGoogle)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c78348] px-4 py-4 font-semibold text-[#24160f] disabled:opacity-50"><LogIn size={17} /> Continue with Google</button>
            </div>
            <div className="mt-6 flex items-center justify-between"><span className="font-serif text-xl">{mode === 'create' ? 'Email account' : 'Sign in with email'}</span><button onClick={() => { setMode(mode === 'create' ? 'signin' : 'create'); setNotice(''); clearError(); }} className="text-xs text-[#e0ae74]">{mode === 'create' ? 'Already have an account?' : 'Create one'}</button></div>
            <form onSubmit={submitEmail} className="mt-3 grid gap-2">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#d3a66b]/60" />
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#d3a66b]/60" />
              <button disabled={busy} className="rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-3 font-semibold text-[#ead8bf] disabled:opacity-50">{mode === 'create' ? 'Create account' : 'Sign in'}</button>
            </form>
          </div>
        )}
        {user?.is_anonymous && <p className="mt-4 flex items-center gap-2 text-xs text-[#d9c399]"><CheckCircle2 size={15} /> Link Google or email before signing out, clearing browser data, or switching devices to keep this guest wallet.</p>}
        {notice && <p role="status" className="mt-5 rounded-xl border border-[#a7b27b]/20 bg-[#4c5a31]/20 p-3 text-sm text-[#d4e0ac]">{notice}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-[#b45d4c]/30 bg-[#5b2b24]/30 p-3 text-sm text-[#f0b5a4]">{error}</p>}
        <p className="mt-6 text-xs leading-5 text-[#88745e]">Guest and email accounts require Supabase Auth. Google login requires its OAuth provider, redirect URL, and identity-linking option to be enabled in your Supabase settings.</p>
      </section>
    </main>
  );
};
