import React, { useEffect, useState } from 'react';
import { Sticker, Volume2 } from 'lucide-react';
import { useLanguage } from '../lib/language';

type Reaction={item:string;from:number;at:number};
export const GameReactions:React.FC<{inventory:string[];onReact:(item:string)=>void;reaction?:Reaction;currentPlayer:number}> = ({inventory,onReact,reaction,currentPlayer})=>{
  const {t}=useLanguage(); const [menu,setMenu]=useState<'sticker'|'sound'|null>(null); const [visible,setVisible]=useState(false);
  useEffect(()=>{if(!reaction)return;setVisible(true);const timer=window.setTimeout(()=>setVisible(false),2800);return()=>window.clearTimeout(timer);},[reaction?.at]);
  useEffect(()=>{
    if(!reaction?.item.startsWith('sound:')||Date.now()-reaction.at>5000)return;
    const name=reaction.item.split(':')[1];
    const context=new AudioContext(),oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type=name==='bell'?'sine':'triangle';oscillator.frequency.value=name==='bell'?880:name==='darbuka'?145:510;
    gain.gain.value=.08;oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+(name==='darbuka'?.32:.18));
    window.setTimeout(()=>void context.close(),400);
  },[reaction?.at]);
  const react=(kind:'sticker'|'sound',name:string)=>{
    onReact(`${kind}:${name}`);setMenu(null);
  };
  return <>
    {inventory.includes('sticker')&&<button onClick={()=>setMenu(menu==='sticker'?null:'sticker')} className="rounded-lg border border-white/10 px-3 py-2 text-sm"><Sticker size={15} className="mr-1 inline"/>{t('chooseSticker')}</button>}
    {inventory.includes('sound')&&<button onClick={()=>setMenu(menu==='sound'?null:'sound')} className="rounded-lg border border-white/10 px-3 py-2 text-sm"><Volume2 size={15} className="mr-1 inline"/>{t('chooseSound')}</button>}
    {menu&&<div className="absolute bottom-full right-0 z-30 mb-2 min-w-64 rounded-xl border border-white/10 bg-[#120e0b] p-3 shadow-xl"><p className="mb-2 text-xs text-[#b8a48c]">{t(menu==='sticker'?'chooseSticker':'chooseSound')} · {t(menu==='sticker'?'stickerShop':'soundShop')}</p><div className="flex flex-wrap gap-2">{(menu==='sticker'?[['coffee','☕'],['star','✦'],['olive','❋']]:[['bell','♬'],['darbuka','◉'],['teapot','♨']]).map(([name,symbol])=><button key={name} onClick={()=>react(menu,name)} className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm" aria-label={t(`${menu==='sticker'?'sticker':'sound'}${name[0].toUpperCase()+name.slice(1)}`)}><span className="mr-1">{symbol}</span>{name==='coffee'||name==='star'||name==='olive'?t(`sticker${name[0].toUpperCase()+name.slice(1)}`):t(`sound${name[0].toUpperCase()+name.slice(1)}`)}</button>)}</div></div>}
    {visible&&reaction&&Date.now()-reaction.at<2800&&<div className={`fixed top-24 z-40 rounded-2xl bg-[#d49a5d] px-5 py-4 text-3xl text-[#25170e] shadow-2xl ${reaction.from===currentPlayer?'right-8':'left-8'}`}>{reaction.item.startsWith('sticker:')?({coffee:'☕',star:'✦',olive:'❋'} as Record<string,string>)[reaction.item.split(':')[1]]:'🔊🎺'}</div>}
  </>;
};
