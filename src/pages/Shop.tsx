import React, { useState } from 'react';
import { ArrowLeft, Check, Coffee, Sticker, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const items = [
  { id: 'sticker', name: 'Coffee sticker pack', detail: 'Drop a tiny café sticker in your game room.', price: 20, icon: Sticker },
  { id: 'sound', name: 'Pocket soundboard', detail: 'Add a short celebratory sound to your room reactions.', price: 35, icon: Volume2 },
];

export const Shop: React.FC = () => {
  const [points, setPoints] = useState(() => Number(localStorage.getItem('torcheg_points') || '0'));
  const [owned, setOwned] = useState<string[]>(() => JSON.parse(localStorage.getItem('torcheg_items') || '[]'));
  const [message, setMessage] = useState('');

  const buy = (id: string, price: number) => {
    if (owned.includes(id) || points < price) return;
    const nextOwned = [...owned, id];
    const balance = points - price;
    setOwned(nextOwned);
    setPoints(balance);
    localStorage.setItem('torcheg_items', JSON.stringify(nextOwned));
    localStorage.setItem('torcheg_points', String(balance));
    setMessage('Added to your café kit. Use it from any game room.');
    window.setTimeout(() => setMessage(''), 3000);
  };

  return (
    <main className="mx-auto w-full max-w-4xl pb-24 text-[#f4ead8]">
      <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16} /> Back to café</Link>
      <section className="rounded-3xl border border-[#d6aa76]/20 bg-[radial-gradient(ellipse_at_90%_0%,#90583244,transparent_45%),#211811] p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">Torcheg café shop</p><h1 className="mt-2 font-serif text-4xl">Little extras for the table</h1><p className="mt-3 max-w-xl text-sm leading-6 text-[#b8a48c]">Win a game to earn café points, then pick up a sticker or a sound for your next rematch.</p></div>
          <div className="shrink-0 rounded-2xl border border-[#d6aa76]/20 bg-black/20 px-4 py-3 text-center"><div className="text-[10px] uppercase tracking-wider text-[#99836a]">Balance</div><div className="mt-1 font-serif text-2xl text-[#e2b474]">{points} <span className="text-sm">pts</span></div></div>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {items.map((item) => {
            const Icon = item.icon;
            const isOwned = owned.includes(item.id);
            return <article key={item.id} className="rounded-2xl border border-white/10 bg-[#120e0b]/45 p-5">
              <div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#4b3021] text-[#e1b06b]"><Icon size={20} /></span><span className="rounded-full border border-[#e5c99c]/10 px-3 py-1 text-xs text-[#b8a48c]">{item.price} pts</span></div>
              <h2 className="mt-5 font-serif text-2xl">{item.name}</h2><p className="mt-2 min-h-10 text-sm leading-5 text-[#a28d72]">{item.detail}</p>
              <button onClick={() => buy(item.id, item.price)} disabled={isOwned || points < item.price} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-4 py-3 text-sm font-semibold text-[#24160f] disabled:cursor-not-allowed disabled:opacity-40">{isOwned ? <><Check size={16} /> Owned</> : <><Coffee size={16} /> Get item</>}</button>
            </article>;
          })}
        </div>
        <p className="mt-6 text-xs text-[#88745e]">Your points and items are saved in this browser on this device.</p>
        {message && <p role="status" className="mt-3 text-sm text-[#c7d39c]">{message}</p>}
      </section>
    </main>
  );
};
