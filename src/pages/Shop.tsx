import React, { useState } from 'react';
import { ArrowLeft, Check, Coffee, ExternalLink, Play, Sticker, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext';
import { useLanguage } from '../lib/language';
import { shopCatalog } from '../lib/shopCatalog';

export const Shop: React.FC = () => {
  const { t } = useLanguage();
  const { user, points, inventory, walletLoading, error, buyItem } = useAuth();
  const [busyItem, setBusyItem] = useState('');
  const [message, setMessage] = useState('');
  const [previewItem, setPreviewItem] = useState('');

  const buy = async (id: string) => {
    setBusyItem(id); setMessage('');
    try {
      await buyItem(id);
      setMessage(t('added'));
    } catch { setMessage(t('purchaseFailed')); }
    finally { setBusyItem(''); }
  };

  const preview = async (itemId: string, url?: string) => {
    if (!url) return;
    setPreviewItem(itemId);
    const audio = new Audio(url);
    audio.volume = 0.35;
    try { await audio.play(); } catch { setMessage(t('soundPreviewFailed')); setPreviewItem(''); }
    audio.addEventListener('ended', () => setPreviewItem(''), { once: true });
  };

  return (
    <main className="mx-auto w-full max-w-4xl pb-24 text-[#f4ead8]">
      <Link to="/" className="inline-flex items-center gap-2 py-5 text-sm text-[#c8b49a] hover:text-[#e3b577]"><ArrowLeft size={16} /> {t('back')}</Link>
      <section className="rounded-3xl border border-[#d6aa76]/20 bg-[radial-gradient(ellipse_at_90%_0%,#90583244,transparent_45%),#211811] p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[.22em] text-[#c3915e]">Torcheg café shop</p><h1 className="mt-2 font-serif text-4xl">{t('shopTitle')}</h1><p className="mt-3 max-w-xl text-sm leading-6 text-[#b8a48c]">{t('shopIntro')}</p></div>
          <div className="shrink-0 rounded-2xl border border-[#d6aa76]/20 bg-black/20 px-4 py-3 text-center"><div className="text-[10px] uppercase tracking-wider text-[#99836a]">{t('balance')}</div><div className="mt-1 font-serif text-2xl text-[#e2b474]">{user ? points : '—'} <span className="text-sm">{t('cafeCredits')}</span></div></div>
        </div>

        {!user || user.is_anonymous ? <div className="mt-7 rounded-2xl border border-white/10 bg-black/15 p-5"><p className="text-sm text-[#c8b49a]">{t('noWallet')}</p><Link to="/account" className="mt-4 inline-flex rounded-xl bg-[#c78348] px-4 py-3 text-sm font-semibold text-[#24160f]">{t('accountOptions')}</Link></div> : (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shopCatalog.map((item) => {
              const Icon = item.kind === 'sticker' ? Sticker : Volume2;
              const isOwned = inventory.includes(item.id);
              return <article key={item.id} className="rounded-2xl border border-white/10 bg-[#120e0b]/45 p-5">
                <div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#4b3021] text-[#e1b06b]"><Icon size={20} /></span><span className="rounded-full border border-[#e5c99c]/10 px-3 py-1 text-xs text-[#b8a48c]">{item.price} {t('cafeCredits')}</span></div>
                {item.image && <img src={item.image} alt={t(item.nameKey)} className="mt-4 h-36 w-full rounded-xl border border-white/10 bg-[#f2eadc] object-contain" />}
                <h2 className="mt-5 font-serif text-2xl">{t(item.nameKey)}</h2><p className="mt-2 min-h-10 text-sm leading-5 text-[#a28d72]">{t(item.detailKey)}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button onClick={() => void buy(item.id)} disabled={isOwned || points < item.price || walletLoading || Boolean(busyItem)} className="inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-4 py-3 text-sm font-semibold text-[#24160f] disabled:cursor-not-allowed disabled:opacity-40">{isOwned ? <><Check size={16} /> {t('owned')}</> : busyItem === item.id ? t('buying') : <><Coffee size={16} /> {t('getItem')}</>}</button>
                  {item.audio && <button onClick={() => void preview(item.id, item.audio)} className="inline-flex items-center gap-2 rounded-xl border border-[#d6aa76]/20 px-3 py-3 text-sm text-[#e4c69e]" aria-label={`${t('previewSound')}: ${t(item.nameKey)}`}><Play size={14}/>{previewItem === item.id ? t('previewing') : t('previewSound')}</button>}
                </div>
                {item.source && <a href={item.source} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-[#a28d72] underline underline-offset-2">{t('soundSource')} <ExternalLink size={12}/></a>}
              </article>;
            })}
          </div>
        )}
        <p className="mt-6 text-xs text-[#88745e]">{t('walletStored')}</p>
        {(message || error) && <p role="status" className="mt-3 text-sm text-[#c7d39c]">{message || error}</p>}
      </section>
    </main>
  );
};
