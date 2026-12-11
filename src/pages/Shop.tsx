import React, { useState } from 'react';
import { ArrowLeft, Check, Coffee, Sticker, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext';

const items = [
  { id: 'sticker', name: 'Coffee sticker pack', detail: 'Drop a tiny café sticker in your game room.', price: 20, icon: Sticker },
  { id: 'sound', name: 'Pocket soundboard', detail: 'Add a celebratory sound to your room reactions.', price: 35, icon: Volume2 },
];

export const Shop: React.FC = () => {
  const { user, points, inventory, walletLoading, error, buyItem } = useAuth();
  const [busyItem, setBusyItem] = useState('');
  const [message, setMessage] = useState('');

  const buy = async (id: string) => {
    setBusyItem(id); setMessage('');
    try {
      await buyItem(id);
      setMessage('Added to your Torcheg account. It is ready in your game rooms.');
    } catch { setMessage('Purchase could not be completed. Check your points and account setup.'); }
    finally { setBusyItem(''); }
  };

  return (
    <main className="mx-auto w-full max-w-4xl pb-24 text-[#f4ead8]">
      <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16} /> Back to café</Link>
      <section className="rounded-3xl border border-[#d6aa76]/20 bg-[radial-gradient(ellipse_at_90%_0%,#90583244,transparent_45%),#211811] p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">Torcheg café shop</p><h1 className="mt-2 font-serif text-4xl">Little extras for the table</h1><p className="mt-3 max-w-xl text-sm leading-6 text-[#b8a48c]">Win a game to earn café points, then pick up a sticker or a sound for your next rematch.</p></div>
          <div className="shrink-0 rounded-2xl border border-[#d6aa76]/20 bg-black/20 px-4 py-3 text-center"><div className="text-[10px] uppercase tracking-wider text-[#99836a]">Balance</div><div className="mt-1 font-serif text-2xl text-[#e2b474]">{user ? points : '—'} <span className="text-sm">pts</span></div></div>
        </div>

        {!user || user.is_anonymous ? <div className="mt-7 rounded-2xl border border-white/10 bg-black/15 p-5"><p className="text-sm text-[#c8b49a]">Create an account or sign in to save your wallet and shop items.</p><Link to="/account" className="mt-4 inline-flex rounded-xl bg-[#c78348] px-4 py-3 text-sm font-semibold text-[#24160f]">Open account options</Link></div> : (
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {items.map((item) => {
              const Icon = item.icon;
              const isOwned = inventory.includes(item.id);
              return <article key={item.id} className="rounded-2xl border border-white/10 bg-[#120e0b]/45 p-5">
                <div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#4b3021] text-[#e1b06b]"><Icon size={20} /></span><span className="rounded-full border border-[#e5c99c]/10 px-3 py-1 text-xs text-[#b8a48c]">{item.price} pts</span></div>
                <h2 className="mt-5 font-serif text-2xl">{item.name}</h2><p className="mt-2 min-h-10 text-sm leading-5 text-[#a28d72]">{item.detail}</p>
                <button onClick={() => void buy(item.id)} disabled={isOwned || points < item.price || walletLoading || Boolean(busyItem)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-4 py-3 text-sm font-semibold text-[#24160f] disabled:cursor-not-allowed disabled:opacity-40">{isOwned ? <><Check size={16} /> Owned</> : busyItem === item.id ? 'Buying…' : <><Coffee size={16} /> Get item</>}</button>
              </article>;
            })}
          </div>
        )}
        <p className="mt-6 text-xs text-[#88745e]">Points and shop inventory are stored in your Supabase account. Guest wallets can be linked to Google from your account page.</p>
        {(message || error) && <p role="status" className="mt-3 text-sm text-[#c7d39c]">{message || error}</p>}
      </section>
    </main>
  );
};
