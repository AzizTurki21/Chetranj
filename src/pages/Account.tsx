import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, LogIn, LogOut, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext';

export const Account: React.FC = () => {
  const { user, loading, points, signInAsGuest, signInWithGoogle, signOut, error, clearError } = useAuth();
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true); clearError();
    try { await action(); } catch { /* The auth provider exposes the message. */ }
    finally { setBusy(false); }
  };

  return (
    <main className="mx-auto w-full max-w-2xl pb-24 text-[#f4ead8]">
      <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16} /> Back to café</Link>
      <section className="rounded-3xl border border-[#d6aa76]/20 bg-[#211811] p-6 sm:p-9">
        <p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">Torcheg account</p>
        <h1 className="mt-2 font-serif text-4xl">Keep your café points</h1>
        <p className="mt-3 text-sm leading-6 text-[#b8a48c]">Play as a guest or connect Google. Your wallet and shop items follow the Supabase account you use.</p>
        {loading ? <p className="mt-7 text-sm text-[#a28d72]">Checking your session…</p> : user ? (
          <div className="mt-7 rounded-2xl border border-white/10 bg-black/15 p-5">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4b3021] text-[#e1b06b]"><UserRound size={19} /></span><div><div className="font-medium">{user.user_metadata?.full_name || user.email || (user.is_anonymous ? 'Guest player' : 'Torcheg player')}</div><div className="text-xs text-[#a28d72]">{user.is_anonymous ? 'Guest account · saved in this browser' : 'Signed in · wallet saved to your account'}</div></div></div>
            <div className="mt-5 flex flex-wrap items-center gap-3"><span className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm text-[#e2b474]">{points} café points</span>
              {user.is_anonymous ? <button disabled={busy} onClick={() => void run(signInWithGoogle)} className="rounded-xl bg-[#c78348] px-4 py-2.5 text-sm font-semibold text-[#24160f] disabled:opacity-50">Link Google and save progress</button> : <button disabled={busy} onClick={() => void run(signOut)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-[#c8b49a] disabled:opacity-50"><LogOut size={15} /> Sign out</button>}
            </div>
          </div>
        ) : (
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <button disabled={busy} onClick={() => void run(signInAsGuest)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-4 font-semibold text-[#ead8bf] disabled:opacity-50"><UserRound size={17} /> Continue as guest</button>
            <button disabled={busy} onClick={() => void run(signInWithGoogle)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c78348] px-4 py-4 font-semibold text-[#24160f] disabled:opacity-50"><LogIn size={17} /> Continue with Google</button>
          </div>
        )}
        {user?.is_anonymous && <p className="mt-4 flex items-center gap-2 text-xs text-[#d9c399]"><CheckCircle2 size={15} /> Link Google before signing out, clearing browser data, or switching devices to keep this guest wallet.</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-[#b45d4c]/30 bg-[#5b2b24]/30 p-3 text-sm text-[#f0b5a4]">{error}</p>}
        <p className="mt-6 text-xs leading-5 text-[#88745e]">Google sign-in requires the Google provider and redirect URL to be enabled in your Supabase Auth settings. Guest sign-in requires anonymous sign-ins to be enabled.</p>
      </section>
    </main>
  );
};
