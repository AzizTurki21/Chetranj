import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Dices } from 'lucide-react';
import { useGame } from '../lib/gameContext';
import { useLanguage } from '../lib/language';
import { GameReactions } from '../components/GameReactions';
import { useAuth } from '../lib/authContext';

type LudoState = { tokens:number[][]; turn:number; dice:number|null; winner:number|null; lastRoll:number|null; reaction?:{item:string;from:number;at:number} };
const colors=['red','blue','green','yellow'] as const;
const starts=[0,13,26,39];
const names={red:{en:'Red',fr:'Rouge','ar-tn':'حمر'},blue:{en:'Blue',fr:'Bleu','ar-tn':'زرق'},green:{en:'Green',fr:'Vert','ar-tn':'خضر'},yellow:{en:'Yellow',fr:'Jaune','ar-tn':'صفر'}};
const initial=():LudoState=>({tokens:colors.map(()=>[-1,-1,-1,-1]),turn:0,dice:null,winner:null,lastRoll:null});

export const LudoRoom:React.FC=()=>{
  const {roomId}=useParams(); const location=useLocation(); const solo=location.pathname.startsWith('/solo/');
  const {sharedState,setSharedState,joinRoom,canPickColor,opponentConnected,multiplayerConfigured}=useGame();
  const {language,t}=useLanguage(); const navigate=useNavigate();
  const {inventory,points}=useAuth();
  const [practice,setPractice]=useState<LudoState|null>(null);
  const state=(solo?practice:sharedState) as LudoState|null;
  const me=canPickColor?0:1;
  const turn=state?.turn??0;
  const ownsTurn=solo?turn===0:turn%2===me;
  const locs=useMemo(()=>Array.from({length:52},(_,i)=>({x:50+39*Math.cos((i/52)*Math.PI*2-Math.PI/2),y:50+39*Math.sin((i/52)*Math.PI*2-Math.PI/2)})),[]);
  useEffect(()=>{if(solo){if(!practice)setPractice(initial());return;} if(roomId)void joinRoom(roomId);},[solo,roomId]);
  useEffect(()=>{if(!solo&&!sharedState&&canPickColor)setSharedState(initial());},[solo,sharedState,canPickColor]);
  const update=(next:LudoState)=>{if(solo)setPractice(next);else setSharedState(next);};
  const roll=(force=false)=>{if(!state||(!ownsTurn&&!force)||state.winner!==null||state.dice!==null)return;const dice=1+Math.floor(Math.random()*6);update({...state,dice,lastRoll:dice});};
  const playToken=(color:number,index:number,force=false)=>{
    if(!state||(!ownsTurn&&!force)||color!==state.turn||state.dice===null)return;
    const position=state.tokens[color][index],steps=state.dice;
    if(position<0&&steps!==6)return;
    const nextPosition=position<0?0:position+steps;
    if(nextPosition>57)return;
    const tokens=state.tokens.map(team=>[...team]);tokens[color][index]=nextPosition;
    if(nextPosition<51){const square=(starts[color]+nextPosition)%52;for(let enemy=0;enemy<4;enemy++){if(enemy===color)continue;for(let i=0;i<4;i++){const enemyPos=tokens[enemy][i];if(enemyPos>=0&&enemyPos<51&&(starts[enemy]+enemyPos)%52===square&&square%13!==0)tokens[enemy][i]=-1;}}}
    const winner=tokens[color].every(pos=>pos>=57)?color:null;
    const turn=(steps===6||nextPosition===57)?state.turn:(state.turn+1)%4;
    update({tokens,turn,dice:null,winner,lastRoll:steps});
  };
  useEffect(()=>{
    if(!solo||!state||state.winner!==null||turn===0)return;
    const timer=window.setTimeout(()=>{
      if(state.dice===null){roll(true);return;}
      const options=state.tokens[turn].map((p,i)=>({p,i})).filter(({p})=>p<0?state.dice===6:p+state.dice!<=57);
      if(!options.length){update({...state,turn:(state.turn+1)%4,dice:null});return;}
      const nextToFinish=options.find(({p})=>p>=0&&p+state.dice!>=57);
      const selected=nextToFinish||options[Math.floor(Math.random()*options.length)];playToken(turn,selected.i,true);
    },650);
    return()=>window.clearTimeout(timer);
  },[solo,state,turn]);
  if(!state)return <main className="mx-auto max-w-3xl p-10 text-center text-[#eddec8]">{t('waiting')}</main>;
  const currentColor=colors[turn];
  const tokenAt=(color:number,position:number)=>position>=0&&position<51?(starts[color]+position)%52:-1;
  const canMove=Boolean(state.dice!==null&&state.tokens[turn].some(pos=>pos<0?state.dice===6:pos+state.dice!<=57));
  const passTurn=()=>{if(!ownsTurn||!state.dice||canMove)return;update({...state,turn:(state.turn+1)%4,dice:null});};
  return <main className="mx-auto w-full max-w-5xl pb-24 text-[#f4ead8]">
      <header className="game-room-header mb-5 flex items-center justify-between border-b border-[#e5c99c]/10 pb-4"><div className="flex items-center gap-3"><button onClick={()=>navigate('/')} aria-label={t('back')} className="rounded-lg border border-[#e5c99c]/10 p-2"><ArrowLeft size={18}/></button><div><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">Torcheg · {t('ludoLocal')}</p><h1 className="font-serif text-3xl">{t('ludoTitle')}</h1></div></div><span className="rounded-full border border-[#e5c99c]/10 px-3 py-1.5 text-xs text-[#b8a48c]">{solo?`${t('practice')} · 3 ${t('computer')}`:opponentConnected?'Friend connected':multiplayerConfigured?t('waiting'):'Local table'}</span></header>
    <div className="ludo-layout grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(250px,.7fr)]">
      <section className="ludo-board relative mx-auto aspect-square w-full max-w-[620px] overflow-hidden rounded-full border-[10px] border-[#9a6b3f] bg-[#12553d] shadow-[inset_0_0_45px_#071c16,0_20px_50px_#0008]">
        <div className="absolute inset-[16%] rounded-full border border-[#d1aa69]/45 bg-[#1a6046]" />
        <div className="absolute left-1/2 top-1/2 z-10 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-[#c39a5a] bg-[#152d27] text-3xl text-[#f4d18c]">✦</div>
        {colors.map((color,c)=> <div key={color} className={`ludo-home ludo-home-${color}`}><strong>{names[color][language]}</strong><div className="grid grid-cols-2 gap-2">{state.tokens[c].map((pos,i)=>pos<0||pos>=51?<button key={i} onClick={()=>playToken(c,i)} disabled={!ownsTurn||turn!==c||state.dice===null||(pos<0&&state.dice!==6)||state.winner!==null} aria-label={`${names[color][language]} token ${i+1}`} title={pos>=51&&pos<57?`Home lane ${pos-50}`:undefined} className={`ludo-token ludo-token-${color} ${pos>=57?'ludo-token-home':''} ${pos>=51&&pos<57?'ludo-lane-token':''}`}>{pos>=57?'★':pos>=51?pos-50:'●'}</button>:null)}</div></div>)}
        {locs.map((point,square)=><div key={square} className="ludo-square" style={{left:`${point.x}%`,top:`${point.y}%`}}><span className={starts.includes(square)?`ludo-start ludo-token-${colors[starts.indexOf(square)]}`:''}>{starts.includes(square)?'✦':''}</span>{colors.map((color,c)=>state.tokens[c].map((pos,i)=>tokenAt(c,pos)===square?<button key={`${c}-${i}`} disabled={!ownsTurn||turn!==c||state.dice===null} onClick={()=>playToken(c,i)} aria-label={`${names[color][language]} token`} className={`ludo-track-token ludo-token-${color}`}>{i+1}</button>:null))}</div>)}
      </section>
      <aside className="relative rounded-2xl border border-[#d6aa76]/20 bg-[#211811]/85 p-5 sm:p-6">
        <p className="text-xs uppercase tracking-[.18em] text-[#c3915e]">{solo?'Practice · no points':'Torcheg table'}</p>
        <h2 className="mt-2 font-serif text-2xl">{state.winner!==null?`${names[colors[state.winner]][language]} ${t('wins')}`:`${names[currentColor][language]} · ${ownsTurn?t('yourTurn'):solo?t('botTurn'):t('waiting')}`}</h2>
        <button onClick={()=>roll()} disabled={!ownsTurn||state.dice!==null||state.winner!==null} className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#c78348] px-5 py-4 font-semibold text-[#24160f] disabled:opacity-40"><Dices size={22}/>{state.dice===null?t('rollDice'):`${t('rollValue')}: ${state.dice}`}</button>
        {state.dice!==null&&!canMove&&ownsTurn&&<button onClick={passTurn} className="mt-2 w-full rounded-lg border border-white/10 px-3 py-2 text-sm text-[#d9c399]">{t('skipMove')}</button>}
        <p className="mt-3 text-sm text-[#b8a48c]">{state.lastRoll?`${t('rollValue')}: ${state.lastRoll} · `:''}{state.dice===6?t('sixRule'):ownsTurn?t('rollRule'):t('waitingRule')}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">{colors.map((color,c)=><div key={color} className="rounded-lg border border-white/10 bg-black/15 p-3"><span className={`mr-2 inline-block h-3 w-3 rounded-full ludo-dot-${color}`}/><span className="text-sm">{names[color][language]}</span><div className="mt-1 text-xs text-[#a28d72]">{state.tokens[c].filter(p=>p>=57).length}/4 {t('home')} · {state.tokens[c].filter(p=>p>=0&&p<57).length} {t('onTrack')}</div></div>)}</div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4"><GameReactions inventory={inventory} onReact={(item)=>update({...state,reaction:{item,from:turn%2,at:Date.now()}})} reaction={state.reaction} currentPlayer={me}/><span className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm">{points} pts</span></div>
        <p className="mt-5 text-xs leading-5 text-[#88745e]">{t('ludoRules')}</p>
      </aside>
    </div>
  </main>;
};
