import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGame } from '../lib/gameContext';
import {
  ArrowDownRight,
  ArrowRight,
  AudioLines,
  Coffee,
  Crown,
  Gamepad2,
  Headphones,
  Radio,
  Sparkles,
  Users,
  Coins,
  Spade,
  CircleDot,
  Layers3,
  Dices,
  Settings,
} from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { useLanguage } from '../lib/language';

const games = [
  {
    name: 'Chess',
    nameKey: 'chessName', detailKey:'chessDesc',
    localName: 'Chetranj',
    detail: 'Classic strategy, café style.',
    icon: <Crown size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#be7a3d]/25 to-[#5c3726]/10',
  },
  {
    name: 'Chkobba',
    nameKey: 'chkobbaName', detailKey:'chkobbaDesc',
    localName: 'Chkobba',
    detail: 'A quick round of Tunisian cards.',
    icon: <Spade size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#8c4c48]/25 to-[#4a2929]/10',
  },
  {
    name: 'Dama',
    nameKey: 'damaName', detailKey:'damaDesc',
    localName: 'Dama',
    detail: 'Line up your next capture.',
    icon: <CircleDot size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#68764e]/25 to-[#35432f]/10',
  },
  {
    name: 'Rami',
    nameKey: 'ramiName', detailKey:'ramiDesc',
    localName: 'Rami',
    detail: 'Build your hand, beat the table.',
    icon: <Layers3 size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#68618c]/25 to-[#39344e]/10',
  },
  {
    name: 'Ludo',
    nameKey: 'ludoName', detailKey:'ludoDesc',
    localName: 'Ludu · Tunisian café table',
    detail: 'Roll the die, race your pieces, and send rivals home.',
    icon: <Dices size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#9f7040]/25 to-[#425b43]/15',
  },
];

export const Landing: React.FC = () => {
  const { createRoom, joinRoom } = useGame();
  const { points, user, walletLoading } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [joinId, setJoinId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [busy, setBusy] = useState(false);
  const [chkobbaIntent, setChkobbaIntent] = useState<'room' | 'bot' | null>(null);

  const handleCreateGame = async (game: string) => {
    if (game === 'chkobba') { setChkobbaIntent('room'); return; }
    if (busy) return;
    setBusy(true);
    try {
      const id = await createRoom();
      navigate(game === 'chess' ? `/room/${id}/color` : `/room/${id}/${game}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSolo = (game: string) => {
    if (game === 'chkobba') { setChkobbaIntent('bot'); return; }
    navigate(`/solo/${game}?difficulty=${difficulty}`);
  };
  const startChkobba = async (target: 11 | 21) => {
    if (chkobbaIntent === 'bot') navigate(`/solo/chkobba?difficulty=${difficulty}&target=${target}`);
    else {
      setBusy(true);
      try { const id = await createRoom(); navigate(`/room/${id}/chkobba?target=${target}`); }
      finally { setBusy(false); }
    }
    setChkobbaIntent(null);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = joinId.trim();
    if (!id || busy) return;
    setBusy(true);
    try {
      await joinRoom(id);
      navigate(`/room/${id}/color`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl pb-24 text-[#f4ead8]">
      <header className="cafe-header flex items-center justify-between border-b border-[#e5c99c]/10 py-5">
        <a href="/" className="flex items-center gap-3" aria-label={t('homeAria')}>
          <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#e1b06b]/25 bg-[#3a261c] text-[#e1b06b] shadow-lg">
            <Coffee size={21} />
          </span>
          <span>
            <span className="block font-serif text-xl font-bold tracking-wide">torcheg</span>
            <span className="block text-[10px] uppercase tracking-[.25em] text-[#c39b6d]/75">{t('cafe')}</span>
          </span>
        </a>
      <nav className="flex items-center gap-2 sm:gap-4">
          <a href="#games" className="text-[10px] font-medium text-[#c8b49a] transition hover:text-[#f1c28d] sm:text-xs">{t('games')}</a>
          <Link to="/shop" className="text-[10px] font-medium text-[#c8b49a] transition hover:text-[#f1c28d] sm:text-xs">{t('shop')}</Link>
          {user && <Link to="/friends" className="text-[10px] font-medium text-[#c8b49a] transition hover:text-[#f1c28d] sm:text-xs">{t('friendsTitle')}</Link>}
          <Link to="/settings" aria-label={t('settings')} title={t('settings')} className="rounded-full border border-[#e5c99c]/10 p-2 text-[#c8b49a] hover:text-[#f1c28d]"><Settings size={15}/></Link>
          <Link to="/account" className="inline-flex items-center gap-2 rounded-full border border-[#e5c99c]/10 bg-[#211711]/70 px-3 py-2 text-xs text-[#e0ae74] hover:text-[#f1c28d]">
            <Coins size={14} /> {walletLoading ? '…' : points} <span className="hidden sm:inline">· {user ? t('account') : 'Sign in'}</span>
          </Link>
        </nav>
      </header>

      <section className="browse-hero relative isolate mb-10 overflow-hidden rounded-[2rem] border border-[#d3a66b]/20 px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        <div className="browse-watermark" aria-hidden="true">TORCHEG</div>
        <div className="relative z-10 max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d3a66b]/20 bg-[#4b3021]/40 px-3 py-1.5 text-xs text-[#dfba8c]"><Coffee size={14}/> {t('cafe')}</div>
          <h1 className="font-serif text-5xl font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">{t('browseLead')}</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#c5b29d] sm:text-lg">{t('browseDesc')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#games" className="inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-5 py-3.5 font-semibold text-[#24160f] shadow-[0_10px_30px_#9c572d33] transition hover:-translate-y-0.5 hover:bg-[#dfa064]">{t('browseGames')} <ArrowDownRight size={17}/></a>
            <Link to="/account" className="inline-flex items-center gap-2 rounded-xl border border-[#e5c99c]/15 bg-[#33241a]/50 px-5 py-3.5 font-medium text-[#ead8bf] transition hover:border-[#d3a66b]/40 hover:bg-[#3b291d]">{user ? t('account') : t('signIn')}</Link>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9f8c76]"><span className="inline-flex items-center gap-2"><Users size={15}/>{t('manyTables')}</span><span className="inline-flex items-center gap-2"><Sparkles size={14}/>{t('friendsAtTable')}</span></div>
        </div>
      </section>

      <section id="games" className="scroll-mt-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[.22em] text-[#b58a5d]">{t('chooseTable')}</div>
            <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">{t('menuTitle')}</h2>
          </div>
          <span className="hidden text-sm text-[#9f8c76] sm:block">{t('gamesSubtitle')}</span>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6aa76]/15 bg-[#211811]/75 px-4 py-3">
          <div><p className="text-sm font-semibold text-[#f4ead8]">{t('computer')}</p><p className="text-xs text-[#9f8c76]">{t('practice')} · Chess, Dama, Chkobba and Rami</p></div>
          <div className="flex items-center gap-2"><label htmlFor="bot-difficulty" className="text-xs text-[#c8b49a]">{t('difficultyLabel')}</label><select id="bot-difficulty" value={difficulty} onChange={(e)=>setDifficulty(e.target.value)} className="rounded-lg border border-[#d6aa76]/20 bg-[#17110d] px-3 py-2 text-sm text-[#f4ead8]"><option value="easy">{t('easy')}</option><option value="medium">{t('medium')}</option><option value="hard">{t('hard')}</option></select></div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {games.map((game) => (
            <article key={game.name} className={`game-menu-card group relative overflow-hidden rounded-2xl border border-[#e5c99c]/10 bg-gradient-to-br ${game.accent} p-5 transition ${game.live ? 'hover:-translate-y-1 hover:border-[#d3a66b]/35 hover:shadow-xl hover:shadow-black/20' : 'opacity-75'}`}>
              <div className="flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-xl border border-white/10 bg-[#17120e]/45 text-[#e0ae74]">{game.icon}</span>
                <span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold tracking-[.12em] ${game.live ? 'border-[#a7b27b]/25 bg-[#667248]/15 text-[#c1ce96]' : 'border-[#e5c99c]/10 bg-black/10 text-[#aa9985]'}`}>
                  {t('playNow')}
                </span>
              </div>
              <h3 className="mt-5 font-serif text-2xl font-semibold">{t(game.nameKey)}</h3>
              <p className="mt-1 text-xs uppercase tracking-[.15em] text-[#d2ad80]/70">{game.localName}</p>
              <p className="mt-3 min-h-10 text-sm leading-5 text-[#c5b29d]">{t(game.detailKey)}</p>
              {game.live ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><button onClick={() => handleCreateGame(game.name.toLowerCase())} disabled={busy} className="inline-flex items-center gap-2 text-sm font-semibold text-[#e0ae74] transition group-hover:gap-3 disabled:opacity-60">{t('openTable')} <ArrowRight size={15} /></button><button onClick={() => handleSolo(game.name.toLowerCase())} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d3a66b]/25 px-2.5 py-1.5 text-xs font-semibold text-[#e7c89f] hover:bg-[#3b291d]">{t('play')} vs bot</button></div>
              ) : (
                <span className="mt-4 inline-flex items-center gap-2 text-sm text-[#9f8c76]"><Gamepad2 size={15} /> {t('comingSoon')}</span>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-3 md:grid-cols-[1fr_1.2fr]">
        <div className="rounded-2xl border border-[#e5c99c]/10 bg-[#211811]/75 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4b3021] text-[#d5a367]"><Headphones size={19} /></span>
            <div>
              <div className="font-serif text-xl">{t('roomMusic')}</div>
              <div className="text-xs text-[#9f8c76]">{t('sharedSound')}</div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-[#d3a66b]/20 bg-black/10 px-3 py-3 text-xs text-[#aa9985]">
            <Radio size={15} className="text-[#d5a367]" /> {t('pasteYoutube')}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e5c99c]/10 bg-[#211811]/75 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4b3021] text-[#d5a367]"><Sparkles size={18} /></span>
              <div>
                <div className="font-serif text-xl">{t('cafeShopHeading')}</div>
                <div className="text-xs text-[#9f8c76]">{t('shopLine')}</div>
              </div>
            </div>
            <Link to="/shop" className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d3a66b]/25 px-3 py-2 text-xs font-semibold text-[#e0ae74] transition hover:bg-[#3b291d]">
              {t('visitShop')} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-[#e5c99c]/10 bg-[#17120e]/45 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div>
          <div className="font-serif text-xl">{t('joinFriends')}</div>
          <p className="mt-1 text-sm text-[#9f8c76]">{t('roomCodeHelp')}</p>
        </div>
        <form onSubmit={handleJoin} className="mt-4 flex w-full max-w-md gap-2 sm:mt-0">
          <input
            type="text"
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            placeholder={t('roomCode')}
            aria-label={t('roomCode')}
            className="min-w-0 flex-1 rounded-xl border border-[#e5c99c]/15 bg-[#0f0c09]/70 px-4 py-3 text-sm text-[#f4ead8] outline-none transition placeholder:text-[#756452] focus:border-[#d3a66b]/50"
          />
          <button type="submit" disabled={!joinId.trim() || busy} className="inline-flex items-center gap-2 rounded-xl border border-[#d3a66b]/20 bg-[#3d291b] px-4 py-3 text-sm font-semibold text-[#e7c89f] transition hover:bg-[#503522] disabled:cursor-not-allowed disabled:opacity-40">
            {t('join')} <ArrowRight size={16} />
          </button>
        </form>
      </section>

      <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#e5c99c]/10 pt-5 text-xs text-[#806d59] sm:flex-row">
        <span className="inline-flex items-center gap-2"><Coffee size={14} /> Torcheg · {t('cafeFooter')}</span>
        <span className="inline-flex items-center gap-2"><AudioLines size={14} /> {t('sitPlay')}</span>
      </footer>
      {chkobbaIntent && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-4" onClick={() => setChkobbaIntent(null)}><section role="dialog" aria-modal="true" aria-labelledby="chkobba-format-title" onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[#d6aa76]/30 bg-[#211811] p-6 shadow-2xl"><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">{t('chkobbaName')}</p><h2 id="chkobba-format-title" className="mt-2 font-serif text-3xl">{t('chooseMatchLength')}</h2><p className="mt-2 text-sm text-[#b8a48c]">{t('playToScore')}</p><div className="mt-5 grid grid-cols-2 gap-3"><button disabled={busy} onClick={() => void startChkobba(11)} className="rounded-xl bg-[#c78348] px-4 py-4 text-left font-semibold text-[#24160f] disabled:opacity-50"><span className="block text-2xl font-serif">11</span>{t('pointsToWin')}</button><button disabled={busy} onClick={() => void startChkobba(21)} className="rounded-xl border border-[#d6aa76]/30 bg-[#33241a] px-4 py-4 text-left font-semibold text-[#f4ead8] disabled:opacity-50"><span className="block text-2xl font-serif">21</span>{t('pointsToWin')}</button></div><button onClick={() => setChkobbaIntent(null)} className="mt-5 text-sm text-[#b8a48c]">{t('close')}</button></section></div>}
    </main>
  );
};
