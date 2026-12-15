import React, { useState } from 'react';
import { ArrowLeft, LogIn, LogOut, UserRound, Settings as SettingsIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext';
import { useLanguage } from '../lib/language';

export const Account: React.FC = () => {
  const { t } = useLanguage();
  const { user, loading, points, signInWithGoogle, createEmailAccount, updateUsername, signInWithEmail, signOut, error, clearError, isPasswordRecovery, requestPasswordReset, changePassword } = useAuth();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'create' | 'signin'>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [notice, setNotice] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const continueWithGoogle = async () => {
    if (user?.is_anonymous) await signOut();
    await signInWithGoogle();
  };
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); clearError(); setNotice('');
    try { const result = await action(); if (typeof result === 'string') setNotice(result); } catch { /* The auth provider exposes the message. */ }
    finally { setBusy(false); }
  };
  const submitEmail = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      if (user?.is_anonymous) await signOut();
      return mode === 'signin' ? signInWithEmail(email, password) : createEmailAccount(email, password, username);
    });
  };

  return (
    <main className="mx-auto w-full max-w-2xl pb-24 text-[#f4ead8]">
      <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16} /> {t('back')}</Link>
      <section className="rounded-3xl border border-[#d6aa76]/20 bg-[#211811] p-6 sm:p-9">
        <p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">{t('authPage')}</p>
        <h1 className="mt-2 font-serif text-4xl">{t('pointsTitle')}</h1>
        <p className="mt-3 text-sm leading-6 text-[#b8a48c]">{t('accountIntro')}</p>
        {isPasswordRecovery ? (
          <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await changePassword(newPassword); setNewPassword(''); setNotice('Password updated. You can now use your new password to sign in.'); }); }} className="mt-7 grid gap-3 rounded-2xl border border-white/10 bg-black/15 p-5">
            <h2 className="font-serif text-2xl">Set a new password</h2>
            <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (at least 8 characters)" className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm" />
            <button disabled={busy} className="rounded-xl bg-[#c78348] px-4 py-3 font-semibold text-[#24160f] disabled:opacity-50">Update password</button>
          </form>
        ) : loading ? <p className="mt-7 text-sm text-[#a28d72]">{t('checkSession')}</p> : user && !user.is_anonymous ? (
          <div className="mt-7 rounded-2xl border border-white/10 bg-black/15 p-5">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4b3021] text-[#e1b06b]"><UserRound size={19} /></span><div><div className="font-medium">{user.user_metadata?.username || user.user_metadata?.full_name || user.email || 'Torcheg player'}</div><div className="text-xs text-[#a28d72]">{t('savedWallet')}</div></div></div>
            {!user.user_metadata?.username && <form onSubmit={(e) => { e.preventDefault(); void run(() => updateUsername(username)); }} className="mt-4 flex gap-2"><input required minLength={3} maxLength={24} value={username} onChange={(e)=>setUsername(e.target.value)} placeholder={t('createUsername')} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm"/><button className="rounded-lg bg-[#c78348] px-3 py-2 text-sm font-semibold text-[#24160f]">{t('save')}</button></form>}
            <div className="mt-5 flex flex-wrap items-center gap-3"><span className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm text-[#e2b474]">{points} {t('cafeCredits')}</span>
              <Link to="/settings" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-[#c8b49a]"><SettingsIcon size={15}/>{t('settings')}</Link>
              <button disabled={busy} onClick={() => void run(signOut)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-[#c8b49a] disabled:opacity-50"><LogOut size={15} /> {t('signOut')}</button>
            </div>
          </div>
        ) : (
          <div className="mt-7">
            <div className="grid gap-3">
              {user?.is_anonymous && <p className="sm:col-span-2 rounded-xl border border-[#d6aa76]/20 bg-black/15 p-3 text-sm text-[#d9c399]">{t('guestNotice')}</p>}
              <button disabled={busy} onClick={() => void run(continueWithGoogle)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c78348] px-4 py-4 font-semibold text-[#24160f] disabled:opacity-50"><LogIn size={17} /> {t('google')}</button>
            </div>
            <div className="mt-6 flex items-center justify-between"><span className="font-serif text-xl">{mode === 'create' ? t('emailAccount') : t('emailLogin')}</span><button onClick={() => { setMode(mode === 'create' ? 'signin' : 'create'); setNotice(''); clearError(); }} className="text-xs text-[#e0ae74]">{mode === 'create' ? t('alreadyAccount') : t('makeAccount')}</button></div>
            <form onSubmit={submitEmail} className="mt-3 grid gap-2">
              {mode === 'create' && <input type="text" required minLength={3} maxLength={24} value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t('createUsername')} className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#d3a66b]/60" />}
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('email')} className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#d3a66b]/60" />
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('password')} className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-[#d3a66b]/60" />
              <button disabled={busy} className="rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-3 font-semibold text-[#ead8bf] disabled:opacity-50">{mode === 'create' ? t('createAccount') : t('signIn')}</button>
            </form>
          </div>
        )}
        {mode === 'signin' && <button type="button" disabled={busy || !email.trim()} onClick={() => void run(() => requestPasswordReset(email))} className="justify-self-start text-sm text-[#e0ae74] underline underline-offset-4 disabled:opacity-40">Forgot password?</button>}\n        {notice && <p role="status" className="mt-5 rounded-xl border border-[#a7b27b]/20 bg-[#4c5a31]/20 p-3 text-sm text-[#d4e0ac]">{notice}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-[#b45d4c]/30 bg-[#5b2b24]/30 p-3 text-sm text-[#f0b5a4]">{error}</p>}
        <p className="mt-6 text-xs leading-5 text-[#88745e]">{t('googleSetup')}</p>
      </section>
    </main>
  );
};
