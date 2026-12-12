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
  Plus,
  Radio,
  Sparkles,
  Users,
  Coins,
  Spade,
  CircleDot,
  Layers3,
} from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { useLanguage } from '../lib/language';

const games = [
  {
    name: 'Chess',
    localName: 'Chetranj',
    detail: 'Classic strategy, café style.',
    icon: <Crown size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#be7a3d]/25 to-[#5c3726]/10',
  },
  {
    name: 'Chkobba',
    localName: 'Chkobba',
    detail: 'A quick round of Tunisian cards.',
    icon: <Spade size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#8c4c48]/25 to-[#4a2929]/10',
  },
  {
    name: 'Dama',
    localName: 'Dama',
    detail: 'Line up your next capture.',
    icon: <CircleDot size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#68764e]/25 to-[#35432f]/10',
  },
  {
    name: 'Rami',
    localName: 'Rami',
    detail: 'Build your hand, beat the table.',
    icon: <Layers3 size={24} strokeWidth={1.6} />,
    status: 'PLAY NOW',
    live: true,
    accent: 'from-[#68618c]/25 to-[#39344e]/10',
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

  const handleCreate = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const id = await createRoom();
      navigate(`/room/${id}/color`);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGame = async (game: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const id = await createRoom();
      navigate(game === 'chess' ? `/room/${id}/color` : `/room/${id}/${game}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSolo = (game: string) => navigate(`/solo/${game}?difficulty=${difficulty}`);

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
        <a href="/" className="flex items-center gap-3" aria-label="Torcheg home">
          <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#e1b06b]/25 bg-[#3a261c] text-[#e1b06b] shadow-lg">
            <Coffee size={21} />
          </span>
          <span>
            <span className="block font-serif text-xl font-bold tracking-wide">torcheg</span>
            <span className="block text-[10px] uppercase tracking-[.25em] text-[#c39b6d]/75">the tunisian games café</span>
          </span>
        </a>
        <nav className="flex items-center gap-2 sm:gap-4">
          <a href="#games" className="text-[10px] font-medium text-[#c8b49a] transition hover:text-[#f1c28d] sm:text-xs">{t('games')}</a>
          <Link to="/shop" className="text-[10px] font-medium text-[#c8b49a] transition hover:text-[#f1c28d] sm:text-xs">{t('shop')}</Link>
          <Link to="/account" className="inline-flex items-center gap-2 rounded-full border border-[#e5c99c]/10 bg-[#211711]/70 px-3 py-2 text-xs text-[#e0ae74] hover:text-[#f1c28d]">
            <Coins size={14} /> {walletLoading ? '…' : points} <span className="hidden sm:inline">· {user ? t('account') : 'Sign in'}</span>
          </Link>
        </nav>
      </header>

      <section className="grid gap-8 pb-12 pt-12 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:pb-16 lg:pt-16">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d3a66b]/20 bg-[#4b3021]/40 px-3 py-1.5 text-xs text-[#dfba8c]">
            <Sparkles size={14} /> A little friendly competition
          </div>
          <h1 className="max-w-2xl font-serif text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Good games.<br />
            <span className="text-[#d6a467]">Better company.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#c5b29d] sm:text-lg">
            Welcome to Torcheg — your Tunisian café table for chess, cards, and the friends who make every rematch personal.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={handleCreate}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-5 py-3.5 font-semibold text-[#24160f] shadow-[0_10px_30px_#9c572d33] transition hover:-translate-y-0.5 hover:bg-[#dfa064] disabled:cursor-wait disabled:opacity-70"
            >
              <Plus size={18} /> {busy ? 'Opening table…' : 'Start a chess table'}
            </button>
            <a href="#games" className="inline-flex items-center gap-2 rounded-xl border border-[#e5c99c]/15 bg-[#33241a]/50 px-5 py-3.5 font-medium text-[#ead8bf] transition hover:border-[#d3a66b]/40 hover:bg-[#3b291d]">
              Browse the games <ArrowDownRight size={17} />
            </a>
          </div>
          <div className="mt-7 flex items-center gap-2 text-xs text-[#9f8c76]">
            <Users size={15} /> Invite a friend with a room link
            <span className="mx-1 text-[#6d5744]">·</span>
            <Crown size={14} /> Friendly matches
          </div>
        </div>

        <div className="cafe-arch relative min-h-[270px] overflow-hidden rounded-[2rem] border border-[#d3a66b]/15 bg-[radial-gradient(ellipse_at_80%_10%,#90583255,transparent_45%),linear-gradient(145deg,#39271b,#201811_70%)] p-6 shadow-2xl sm:p-8">
          <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full border border-[#e2b474]/10" />
          <div className="absolute -right-1 -top-5 h-40 w-40 rounded-full border border-[#e2b474]/10" />
          <div className="relative flex h-full min-h-[220px] flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs uppercase tracking-[.22em] text-[#d3a66b]">At the table</span>
                <h2 className="mt-2 font-serif text-3xl">The next move is yours.</h2>
              </div>
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#e1b06b]/20 bg-[#1f1712]/60 text-[#e1b06b]">
                <Crown size={24} />
              </span>
            </div>
            <div className="mt-8 flex items-end justify-between gap-5">
              <p className="max-w-xs text-sm leading-6 text-[#c5b29d]">Chess is ready to play. Pick a side, send your room link, and settle it over a virtual coffee.</p>
              <button onClick={() => handleCreateGame('chess')} disabled={busy} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#d49a5d] text-[#24160f] transition hover:scale-105 hover:bg-[#e2ae74] disabled:opacity-60" aria-label="Create chess table">
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="games" className="scroll-mt-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[.22em] text-[#b58a5d]">Choose your table</div>
            <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Games on the menu</h2>
          </div>
          <span className="hidden text-sm text-[#9f8c76] sm:block">More tables are being prepared</span>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6aa76]/15 bg-[#211811]/75 px-4 py-3">
          <div><p className="text-sm font-semibold text-[#f4ead8]">{t('computer')}</p><p className="text-xs text-[#9f8c76]">{t('practice')} · Chess, Dama, Chkobba and Rami</p></div>
          <div className="flex items-center gap-2"><label htmlFor="bot-difficulty" className="text-xs text-[#c8b49a]">Difficulty</label><select id="bot-difficulty" value={difficulty} onChange={(e)=>setDifficulty(e.target.value)} className="rounded-lg border border-[#d6aa76]/20 bg-[#17110d] px-3 py-2 text-sm text-[#f4ead8]"><option value="easy">{t('easy')}</option><option value="medium">{t('medium')}</option><option value="hard">{t('hard')}</option></select></div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {games.map((game) => (
            <article key={game.name} className={`game-menu-card group relative overflow-hidden rounded-2xl border border-[#e5c99c]/10 bg-gradient-to-br ${game.accent} p-5 transition ${game.live ? 'hover:-translate-y-1 hover:border-[#d3a66b]/35 hover:shadow-xl hover:shadow-black/20' : 'opacity-75'}`}>
              <div className="flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-xl border border-white/10 bg-[#17120e]/45 text-[#e0ae74]">{game.icon}</span>
                <span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold tracking-[.12em] ${game.live ? 'border-[#a7b27b]/25 bg-[#667248]/15 text-[#c1ce96]' : 'border-[#e5c99c]/10 bg-black/10 text-[#aa9985]'}`}>
                  {game.status}
                </span>
              </div>
              <h3 className="mt-5 font-serif text-2xl font-semibold">{game.name}</h3>
              <p className="mt-1 text-xs uppercase tracking-[.15em] text-[#d2ad80]/70">{game.localName}</p>
              <p className="mt-3 min-h-10 text-sm leading-5 text-[#c5b29d]">{game.detail}</p>
              {game.live ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><button onClick={() => handleCreateGame(game.name.toLowerCase())} disabled={busy} className="inline-flex items-center gap-2 text-sm font-semibold text-[#e0ae74] transition group-hover:gap-3 disabled:opacity-60">Open a table <ArrowRight size={15} /></button><button onClick={() => handleSolo(game.name.toLowerCase())} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d3a66b]/25 px-2.5 py-1.5 text-xs font-semibold text-[#e7c89f] hover:bg-[#3b291d]">{t('play')} vs bot</button></div>
              ) : (
                <span className="mt-4 inline-flex items-center gap-2 text-sm text-[#9f8c76]"><Gamepad2 size={15} /> On the way</span>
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
              <div className="font-serif text-xl">Room radio</div>
              <div className="text-xs text-[#9f8c76]">A shared soundtrack for the table</div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-[#d3a66b]/20 bg-black/10 px-3 py-3 text-xs text-[#aa9985]">
            <Radio size={15} className="text-[#d5a367]" /> Paste a YouTube link after you open a room
          </div>
        </div>

        <div className="rounded-2xl border border-[#e5c99c]/10 bg-[#211811]/75 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4b3021] text-[#d5a367]"><Sparkles size={18} /></span>
              <div>
                <div className="font-serif text-xl">The café shop</div>
                <div className="text-xs text-[#9f8c76]">Earn points, collect stickers, make some noise</div>
              </div>
            </div>
            <Link to="/shop" className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d3a66b]/25 px-3 py-2 text-xs font-semibold text-[#e0ae74] transition hover:bg-[#3b291d]">
              Visit the shop <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-[#e5c99c]/10 bg-[#17120e]/45 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div>
          <div className="font-serif text-xl">Joining friends?</div>
          <p className="mt-1 text-sm text-[#9f8c76]">Enter the code from their room link. This quick join opens chess; game links open their own table.</p>
        </div>
        <form onSubmit={handleJoin} className="mt-4 flex w-full max-w-md gap-2 sm:mt-0">
          <input
            type="text"
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            placeholder="Room code"
            aria-label="Room code"
            className="min-w-0 flex-1 rounded-xl border border-[#e5c99c]/15 bg-[#0f0c09]/70 px-4 py-3 text-sm text-[#f4ead8] outline-none transition placeholder:text-[#756452] focus:border-[#d3a66b]/50"
          />
          <button type="submit" disabled={!joinId.trim() || busy} className="inline-flex items-center gap-2 rounded-xl border border-[#d3a66b]/20 bg-[#3d291b] px-4 py-3 text-sm font-semibold text-[#e7c89f] transition hover:bg-[#503522] disabled:cursor-not-allowed disabled:opacity-40">
            Join <ArrowRight size={16} />
          </button>
        </form>
      </section>

      <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#e5c99c]/10 pt-5 text-xs text-[#806d59] sm:flex-row">
        <span className="inline-flex items-center gap-2"><Coffee size={14} /> Torcheg · made for long café nights</span>
        <span className="inline-flex items-center gap-2"><AudioLines size={14} /> Sit back, play a round</span>
      </footer>
    </main>
  );
};
