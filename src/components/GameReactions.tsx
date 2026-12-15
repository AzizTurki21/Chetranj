import React, { useEffect, useMemo, useState } from 'react';
import { Sticker, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/language';
import { getShopItem, shopCatalog } from '../lib/shopCatalog';

type Reaction = { item: string; from: number; at: number };

export const GameReactions: React.FC<{ inventory: string[]; onReact: (item: string) => void; reaction?: Reaction; currentPlayer: number }> = ({ inventory, onReact, reaction, currentPlayer }) => {
  const { t } = useLanguage();
  const [menu, setMenu] = useState<'sticker' | 'sound' | null>(null);
  const [visible, setVisible] = useState(false);
  const ownedStickers = useMemo(() => shopCatalog.filter(item => item.kind === 'sticker' && inventory.includes(item.id)), [inventory]);
  const ownedSounds = useMemo(() => shopCatalog.filter(item => item.kind === 'sound' && inventory.includes(item.id)), [inventory]);
  const activeSticker = reaction?.item.startsWith('sticker:') ? getShopItem(reaction.item.slice('sticker:'.length)) : undefined;

  useEffect(() => {
    if (!reaction) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 2800);
    return () => window.clearTimeout(timer);
  }, [reaction?.at]);

  useEffect(() => {
    if (!reaction?.item.startsWith('sound:') || Date.now() - reaction.at > 5000) return;
    const item = getShopItem(reaction.item.slice('sound:'.length));
    if (!item?.audio) return;
    const audio = new Audio(item.audio);
    audio.volume = 0.35;
    const pauseForShop = () => { audio.pause(); audio.currentTime = 0; };
    window.addEventListener('torcheg:pause-soundboard', pauseForShop);
    void audio.play().catch(() => undefined);
    return () => {
      window.removeEventListener('torcheg:pause-soundboard', pauseForShop);
      audio.pause();
      audio.currentTime = 0;
    };
  }, [reaction?.at, reaction?.item]);

  const choose = (kind: 'sticker' | 'sound', id: string) => {
    onReact(`${kind}:${id}`);
    setMenu(null);
  };

  return <>
    <div className="relative flex items-center gap-1.5">
      <button onClick={() => setMenu(menu === 'sticker' ? null : 'sticker')} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-2 text-xs" aria-expanded={menu === 'sticker'}><Sticker size={15}/>{t('chooseSticker')} <span className="text-[#d6aa76]">{ownedStickers.length}</span></button>
      <button onClick={() => setMenu(menu === 'sound' ? null : 'sound')} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-2 text-xs" aria-expanded={menu === 'sound'}><Volume2 size={15}/>{t('chooseSound')} <span className="text-[#d6aa76]">{ownedSounds.length}</span></button>
      {menu && <div className="absolute bottom-full right-0 z-30 mb-2 min-w-56 rounded-xl border border-white/10 bg-[#120e0b] p-3 shadow-xl">
        <p className="mb-2 text-xs text-[#b8a48c]">{t(menu === 'sticker' ? 'chooseSticker' : 'chooseSound')}</p>
        {!(menu === 'sticker' ? ownedStickers : ownedSounds).length ? <div className="text-xs text-[#b8a48c]"><p>{t('noChatItems')}</p><Link to="/shop" onClick={() => setMenu(null)} className="mt-2 inline-flex text-[#e2b474] underline underline-offset-2">{t('visitShop')}</Link></div> : <div className="flex flex-wrap gap-2">{(menu === 'sticker' ? ownedStickers : ownedSounds).map(item => <button key={item.id} onClick={() => choose(menu, item.id)} className="inline-flex items-center gap-2 rounded-lg border border-[#d6aa76]/20 px-2.5 py-2 text-xs hover:bg-white/5" aria-label={`${t(menu === 'sticker' ? 'chooseSticker' : 'chooseSound')}: ${t(item.nameKey)}`}>
          {item.image ? <img src={item.image} alt="" className="h-8 w-8 rounded-md object-cover"/> : <Volume2 size={16} className="text-[#d6aa76]"/>}{t(item.nameKey)}
        </button>)}</div>}
      </div>}
    </div>
    {visible && reaction && Date.now() - reaction.at < 2800 && <div className={`fixed top-24 z-40 grid h-28 w-28 place-items-center overflow-hidden rounded-2xl border-2 border-[#f5ddb1] bg-[#d49a5d] p-2 text-3xl text-[#25170e] shadow-2xl ${reaction.from === currentPlayer ? 'right-8' : 'left-8'}`} aria-live="polite" aria-label={activeSticker ? t(activeSticker.nameKey) : t('soundPlayed')}>
      {activeSticker?.image ? <img src={activeSticker.image} alt={t(activeSticker.nameKey)} className="h-full w-full rounded-xl object-contain"/> : <Volume2 size={36}/>}
    </div>}
  </>;
};
