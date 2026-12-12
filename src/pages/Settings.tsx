import React, { useEffect, useState } from 'react';
import { ArrowLeft, LogOut, Save, Settings as SettingsIcon, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext';
import { useLanguage } from '../lib/language';
import { useTheme, type ThemePreference } from '../lib/theme';

export const Settings: React.FC = () => {
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { user, loading, updateUsername, changePassword, signOut } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setUsername(String(user?.user_metadata?.username || user?.user_metadata?.full_name || '')), [user]);
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setNotice(''); setError('');
    try { await action(); setNotice(t('settingsSaved')); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save your settings.'); }
    finally { setBusy(false); }
  };

  return <main className="mx-auto w-full max-w-2xl pb-24 text-[#f4ead8]">
    <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16}/>{t('back')}</Link>
    <section className="settings-panel rounded-3xl border border-[#d6aa76]/20 bg-[#211811] p-6 sm:p-9">
      <p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">Torcheg</p>
      <h1 className="mt-2 flex items-center gap-3 font-serif text-4xl"><SettingsIcon size={28}/>{t('settings')}</h1>

      <div className="mt-8 border-t border-white/10 pt-6">
        <h2 className="font-serif text-2xl">{t('theme')}</h2>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label={t('theme')}>
          {(['dark','light','system'] as ThemePreference[]).map((value) => <button key={value} onClick={() => setTheme(value)} aria-pressed={theme === value} className={`rounded-xl border px-3 py-3 text-sm transition ${theme === value ? 'border-[#d3a66b] bg-[#593a24] text-[#ffe0ac]' : 'border-white/10 bg-black/10 text-[#c8b49a]'}`}>{t(value === 'dark' ? 'themeDark' : value === 'light' ? 'themeLight' : 'themeSystem')}</button>)}
        </div>
      </div>

      {loading ? <p className="mt-7">…</p> : user && !user.is_anonymous ? <>
        <div className="mt-8 border-t border-white/10 pt-6">
          <h2 className="flex items-center gap-2 font-serif text-2xl"><UserRound size={20}/>{t('username')}</h2>
          <p className="mt-1 text-sm text-[#b8a48c]">{t('usernameHelp')}</p>
          <form onSubmit={(e) => { e.preventDefault(); void run(() => updateUsername(username)); }} className="mt-4 flex flex-wrap gap-2">
            <input required minLength={3} maxLength={24} value={username} onChange={(e) => setUsername(e.target.value)} aria-label={t('username')} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-[#d3a66b]" />
            <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-4 py-3 font-semibold text-[#24160f] disabled:opacity-50"><Save size={16}/>{t('save')}</button>
          </form>
        </div>
        <div className="mt-8 border-t border-white/10 pt-6">
          <h2 className="font-serif text-2xl">{t('changePassword')}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await changePassword(password); setPassword(''); }); }} className="mt-4 flex flex-wrap gap-2">
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('newPassword')} aria-label={t('newPassword')} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-[#d3a66b]" />
            <button disabled={busy} className="rounded-xl border border-white/10 px-4 py-3 text-sm text-[#ead8bf] disabled:opacity-50">{t('save')}</button>
          </form>
        </div>
        <button disabled={busy} onClick={() => void run(signOut)} className="mt-8 inline-flex items-center gap-2 rounded-xl border border-[#b45d4c]/30 px-4 py-3 text-sm text-[#f0b5a4]"><LogOut size={16}/>{t('signOut')}</button>
      </> : <div className="mt-8 rounded-xl border border-white/10 p-4 text-sm text-[#c8b49a]">{t('authHelp')} <Link className="ml-1 text-[#e0ae74]" to="/account">{t('accountOptions')}</Link></div>}
      {notice && <p role="status" className="mt-5 text-sm text-[#d4e0ac]">{notice}</p>}
      {error && <p role="alert" className="mt-5 text-sm text-[#f0b5a4]">{error}</p>}
    </section>
  </main>;
};
