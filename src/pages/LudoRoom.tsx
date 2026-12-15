import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Dices } from 'lucide-react';
import { useGame } from '../lib/gameContext';
import { useLanguage } from '../lib/language';
import { GameReactions } from '../components/GameReactions';
import { useAuth } from '../lib/authContext';
import { motion, useReducedMotion } from 'framer-motion';

type LudoState = { tokens:number[][]; turn:number; dice:number|null; winner:number|null; lastRoll:number|null; playerCount?:number; reaction?:{item:string;from:number;at:number} };
const colors=['red','blue','green','yellow'] as const;
// Clockwise track, with the familiar four 6×6 yards and a 3×3 centre.
const trackSegments=[
  [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8]],
  [[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14]],
  [[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6]],
  [[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]],
];
const track=trackSegments.flatMap(segment=>segment.slice(0,-1));
const starts=[26,13,39,0];
const homes:Record<(typeof colors)[number],number[][]>={
  red:[[7,14],[7,13],[7,12],[7,11],[7,10]],
  blue:[[0,7],[1,7],[2,7],[3,7],[4,7]],
  green:[[7,0],[7,1],[7,2],[7,3],[7,4]],
  yellow:[[14,7],[13,7],[12,7],[11,7],[10,7]],
};
const colorStarts:Record<(typeof colors)[number],number>={red:26,blue:13,green:39,yellow:0};
const baseAreas:Record<(typeof colors)[number],string>={yellow:'1 / 1 / 7 / 7',blue:'1 / 10 / 7 / 16',green:'10 / 1 / 16 / 7',red:'10 / 10 / 16 / 16'};
const names={red:{en:'Red',fr:'Rouge','ar-tn':'حمر'},blue:{en:'Blue',fr:'Bleu','ar-tn':'زرق'},green:{en:'Green',fr:'Vert','ar-tn':'خضر'},yellow:{en:'Yellow',fr:'Jaune','ar-tn':'صفر'}};
const initial=(playerCount=2):LudoState=>({tokens:colors.map(()=>[-1,-1,-1,-1]),turn:0,dice:null,winner:null,lastRoll:null,playerCount});
type Point={row:number;col:number};
type TokenFlight={color:number;index:number;path:Point[]};
const baseTokenCells:Record<(typeof colors)[number],Point[]>={
  yellow:[{row:1.5,col:1.5},{row:1.5,col:4.5},{row:4.5,col:1.5},{row:4.5,col:4.5}],
  blue:[{row:1.5,col:10.5},{row:1.5,col:13.5},{row:4.5,col:10.5},{row:4.5,col:13.5}],
  green:[{row:10.5,col:1.5},{row:10.5,col:4.5},{row:13.5,col:1.5},{row:13.5,col:4.5}],
  red:[{row:10.5,col:10.5},{row:10.5,col:13.5},{row:13.5,col:10.5},{row:13.5,col:13.5}],
};
function pointForToken(color:number,index:number,position:number):Point{
  if(position<0)return baseTokenCells[colors[color]][index];
  if(position<52){const [row,col]=track[(starts[color]+position)%52];return{row:row+.5,col:col+.5};}
  if(position<57){const [row,col]=homes[colors[color]][position-52];return{row:row+.5,col:col+.5};}
  return{row:7.5,col:7.5};
}
const LudoPawn:React.FC<{color:(typeof colors)[number];className?:string}>=({color,className=''})=><svg viewBox="0 0 100 100" aria-hidden="true" className={`ludo-pawn ludo-pawn-${color} ${className}`}>
  <ellipse cx="50" cy="88" rx="33" ry="8" className="ludo-pawn-shadow"/>
  <path d="M17 81 Q18 72 29 69 L38 65 Q31 59 30 50 L25 44 L32 40 Q26 33 26 24 A24 24 0 0 1 74 24 Q74 33 68 40 L75 44 L70 50 Q69 59 62 65 L71 69 Q82 72 83 81 L92 87 Q94 95 84 97 H16 Q6 95 8 87 Z" className="ludo-pawn-body"/>
  <path d="M32 44 Q50 51 68 44 M37 66 Q50 71 63 66" className="ludo-pawn-trim"/>
  <ellipse cx="42" cy="17" rx="7" ry="9" className="ludo-pawn-glint"/>
</svg>;

export const LudoRoom:React.FC=()=>{
  const {roomId}=useParams(); const location=useLocation(); const solo=location.pathname.startsWith('/solo/');
  const difficulty=new URLSearchParams(location.search).get('difficulty')||'medium';
  const {sharedState,setSharedState,joinRoom,canPickColor,multiplayerConfigured,roomPlayers,playerId}=useGame();
  const {language,t}=useLanguage(); const navigate=useNavigate();
  const {inventory,points}=useAuth();
  const reduceMotion=useReducedMotion();
  const [practice,setPractice]=useState<LudoState|null>(null);
  const [tokenFlight,setTokenFlight]=useState<TokenFlight|null>(null);
  const previousState=React.useRef<LudoState|null>(null);
  const state=(solo?practice:sharedState) as LudoState|null;
  const turn=state?.turn??0;
  const playerCount=solo?2:(state?.playerCount??2);
  const mySeat=solo?0:(roomPlayers.indexOf(playerId)<0&&canPickColor?0:roomPlayers.indexOf(playerId));
  const spectator=!solo&&multiplayerConfigured&&(mySeat<0||mySeat>=playerCount);
  const me=solo?0:Math.max(0,mySeat);
  const ownsTurn=solo?turn===0:!multiplayerConfigured||!spectator&&turn===mySeat;
  const nextSeat=(seat:number)=>solo?(seat===0?1:0):(seat+1)%playerCount;
  const cells=useMemo(()=>Array.from({length:225},(_,i)=>({row:Math.floor(i/15),col:i%15})),[]);
  useEffect(()=>{if(solo){if(!practice)setPractice(initial());return;} if(roomId)void joinRoom(roomId);},[solo,roomId]);
  useEffect(()=>{if(!solo&&!sharedState&&canPickColor)setSharedState(initial(2));},[solo,sharedState,canPickColor]);
  const update=(next:LudoState)=>{if(solo)setPractice(next);else setSharedState(next);};
  useEffect(()=>{
    if(!state)return;
    const previous=previousState.current;
    if(previous&&previous.tokens!==state.tokens){
      const movingColor=previous.turn;
      const movedIndex=state.tokens[movingColor].findIndex((position,index)=>position!==previous.tokens[movingColor][index]&&position>=0);
      if(movedIndex>=0){
        const from=previous.tokens[movingColor][movedIndex],to=state.tokens[movingColor][movedIndex];
        const path:Point[]=[pointForToken(movingColor,movedIndex,from)];
        if(from<0)path.push(pointForToken(movingColor,movedIndex,0));
        else for(let position=from+1;position<=to;position++)path.push(pointForToken(movingColor,movedIndex,position));
        setTokenFlight({color:movingColor,index:movedIndex,path});
      }
    }
    previousState.current=state;
  },[state?.tokens]);
  const roll=(force=false)=>{if(!state||(!ownsTurn&&!force)||state.winner!==null||state.dice!==null)return;const dice=1+Math.floor(Math.random()*6);update({...state,dice,lastRoll:dice});};
  const playToken=(color:number,index:number,force=false)=>{
    if(!state||(!ownsTurn&&!force)||color!==state.turn||state.dice===null)return;
    const position=state.tokens[color][index],steps=state.dice;
    if(position<0&&steps!==6)return;
    const nextPosition=position<0?0:position+steps;
    if(nextPosition>57)return;
    const tokens=state.tokens.map(team=>[...team]);tokens[color][index]=nextPosition;
    if(nextPosition<52){const square=(starts[color]+nextPosition)%52;for(let enemy=0;enemy<4;enemy++){if(enemy===color)continue;for(let i=0;i<4;i++){const enemyPos=tokens[enemy][i];if(enemyPos>=0&&enemyPos<52&&(starts[enemy]+enemyPos)%52===square&&square%13!==0)tokens[enemy][i]=-1;}}}
    const winner=tokens[color].every(pos=>pos>=57)?color:null;
    const turn=(steps===6||nextPosition===57)?state.turn:nextSeat(state.turn);
    update({...state,tokens,turn,dice:null,winner,lastRoll:steps});
  };
  useEffect(()=>{
    if(!solo||!state||state.winner!==null||turn===0)return;
    const timer=window.setTimeout(()=>{
      if(state.dice===null){roll(true);return;}
      const options=state.tokens[1].map((p,i)=>({p,i})).filter(({p})=>p<0?state.dice===6:p+state.dice!<=57);
      if(!options.length){update({...state,turn:0,dice:null});return;}
      if(difficulty==='easy'){playToken(turn,options[Math.floor(Math.random()*options.length)].i,true);return;}
      const ranked=options.map(({p,i})=>{
        const next=p<0?0:p+state.dice!;
        const square=(starts[1]+next)%52;
        const captures=p>=0&&next<52&&square%13!==0?state.tokens.flatMap((tokens,enemy)=>enemy===1?[]:tokens.map(enemyPos=>enemyPos>=0&&enemyPos<52&&(starts[enemy]+enemyPos)%52===square?1:0)).reduce<number>((sum,n)=>sum+n,0):0;
        const exposed=difficulty==='hard'&&next<52&&square%13!==0&&state.tokens.some((tokens,enemy)=>enemy!==1&&tokens.some(enemyPos=>enemyPos>=0&&enemyPos<52&&((starts[1]+next-(starts[enemy]+enemyPos)+52)%52)<=6));
        const score=(next===57?1000:0)+(p<0?14:next*0.45)+(captures*42)+(square%13===0?8:0)-(exposed?24:0)+Math.random()*(difficulty==='medium'?3:.2);
        return{i,score};
      }).sort((a,b)=>b.score-a.score);
      playToken(turn,ranked[0].i,true);
    },difficulty==='easy'?650:difficulty==='hard'?1050:850);
    return()=>window.clearTimeout(timer);
  },[solo,state,turn,difficulty]);
  if(!state)return <main className="mx-auto max-w-3xl p-10 text-center text-[#eddec8]">{t('waiting')}</main>;
  const currentColor=colors[turn];
  const trackIndex=new Map(track.map(([row,col],i)=>[`${row},${col}`,i]));
  const tokenPositions=(row:number,col:number)=>colors.flatMap((color,c)=>state.tokens[c].map((pos,i)=>{
    if(tokenFlight?.color===c&&tokenFlight.index===i)return null;
    const index=trackIndex.get(`${row},${col}`);
    const onTrack=index!==undefined&&pos>=0&&pos<52&&(starts[c]+pos)%52===index;
    const lane=homes[color].findIndex(([r,k])=>r===row&&k===col);
    return onTrack||lane>=0&&pos===52+lane?{color,c,index:i}:null;
  }).filter((token):token is {color:(typeof colors)[number];c:number;index:number}=>token!==null));
  const canMove=Boolean(state.dice!==null&&state.tokens[turn].some(pos=>pos<0?state.dice===6:pos+state.dice!<=57));
  const flightFrames=tokenFlight?.path.length?tokenFlight.path.flatMap((point,index,path)=>index===0?[point]:[{row:(path[index-1].row+point.row)/2,col:(path[index-1].col+point.col)/2},point]):[];
  const passTurn=()=>{if(!ownsTurn||!state.dice||canMove)return;update({...state,turn:nextSeat(state.turn),dice:null});};
  const hasStarted=state.lastRoll!==null||state.tokens.some(team=>team.some(pos=>pos>=0));
  const readyToPlay=!multiplayerConfigured||solo||roomPlayers.length>=playerCount;
  return <main className="mx-auto w-full max-w-5xl pb-6 text-[#f4ead8] sm:pb-24">
      <header className="game-room-header mb-6 flex items-center justify-between border-b border-[#e5c99c]/10 pb-4"><div className="flex items-center gap-3"><button onClick={()=>navigate('/')} aria-label={t('back')} className="rounded-lg border border-[#e5c99c]/10 p-2"><ArrowLeft size={18}/></button><div><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">Torcheg · {t('ludoLocal')}</p><h1 className="font-serif text-3xl">{t('ludoTitle')}</h1></div></div><span className="rounded-full border border-[#e5c99c]/10 px-3 py-1.5 text-xs text-[#b8a48c]">{solo?`${t('practice')} · ${t('cpu')} · ${t(difficulty)}`:multiplayerConfigured?`${roomPlayers.length}/${playerCount} ${t('players')}`:t('localTable')}</span></header>
    <div className="ludo-layout grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(250px,.7fr)]">
      <section className="ludo-board relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden border-[7px] border-[#9a6b3f] shadow-[inset_0_0_24px_#071c16,0_20px_50px_#0008]" role="grid" aria-label="Ludo board">
        {cells.map(({row,col})=>{
          const index=trackIndex.get(`${row},${col}`); const laneColor=colors.find(color=>homes[color].some(([r,c])=>r===row&&c===col));
          const tokens=tokenPositions(row,col); const startColor=colors.find(color=>colorStarts[color]===index);
          const baseColor=(row<6&&col<6)?'yellow':(row<6&&col>8)?'blue':(row>8&&col<6)?'green':(row>8&&col>8)?'red':null;
          return <div key={`${row}-${col}`} className={`ludo-cell ${baseColor?`ludo-cell-base ludo-cell-${baseColor}`:''} ${index!==undefined?'ludo-cell-track':''} ${laneColor?`ludo-cell-lane ludo-cell-${laneColor}`:''} ${startColor?'ludo-cell-start':''}`} style={{gridRow:row+1,gridColumn:col+1}}>
            {startColor&&<span className="ludo-star">★</span>}
            {tokens.map(({color,c,index:i})=><button key={`${c}-${i}`} disabled={!ownsTurn||turn!==c||state.dice===null||state.winner!==null} onClick={()=>playToken(c,i)} aria-label={`${names[color][language]} pawn ${i+1}`} className={`ludo-token ludo-token-${color}`}><LudoPawn color={color}/></button>)}
          </div>;
        })}
        {colors.map((color,c)=><div key={color} className={`ludo-yard ludo-yard-${color}`} style={{gridArea:baseAreas[color]}}><div className="ludo-yard-inner"><strong>{names[color][language]}</strong><div className="ludo-yard-tokens">{state.tokens[c].map((pos,i)=>pos<0&&!(tokenFlight?.color===c&&tokenFlight.index===i)?<button key={i} onClick={()=>playToken(c,i)} disabled={!ownsTurn||turn!==c||state.dice!==6||state.winner!==null} aria-label={`${names[color][language]} pawn ${i+1}`} className={`ludo-token ludo-token-${color}`}><LudoPawn color={color}/></button>:null)}</div></div></div>)}
        {tokenFlight&&<motion.div key={`${tokenFlight.color}-${tokenFlight.index}-${tokenFlight.path.length}-${state.turn}`} className={`ludo-flight ludo-token-${colors[tokenFlight.color]}`} initial={{left:`${(tokenFlight.path[0].col+.5)/15*100}%`,top:`${(tokenFlight.path[0].row+.5)/15*100}%`,y:0}} animate={{left:flightFrames.map(point=>`${(point.col+.5)/15*100}%`),top:flightFrames.map(point=>`${(point.row+.5)/15*100}%`),y:flightFrames.map((_,index)=>index===0?0:index%2?-8:0),scale:flightFrames.map((_,index)=>index%2?.94:1)}} transition={reduceMotion?{duration:0}:{duration:Math.min(.14*Math.max(flightFrames.length-1,1),1.2),ease:'easeInOut',times:flightFrames.map((_,index)=>flightFrames.length<2?1:index/(flightFrames.length-1))}} onAnimationComplete={()=>setTokenFlight(null)}><LudoPawn color={colors[tokenFlight.color]}/></motion.div>}
        <div className="ludo-centre" style={{gridArea:'7 / 7 / 10 / 10'}}><i className="ludo-triangle ludo-triangle-red"/><i className="ludo-triangle ludo-triangle-blue"/><i className="ludo-triangle ludo-triangle-yellow"/><i className="ludo-triangle ludo-triangle-green"/><b>✦</b>{state.tokens.map((team,c)=>team.filter(pos=>pos>=57).length>0&&<span key={c} className={`ludo-finished ludo-token-${colors[c]}`}>{team.filter(pos=>pos>=57).length}</span>)}</div>
      </section>
      <aside className="relative rounded-2xl border border-[#d6aa76]/20 bg-[#211811]/85 p-5 sm:p-6">
        <p className="text-xs uppercase tracking-[.18em] text-[#c3915e]">{solo?t('practiceNoPoints'):t('humanOnlyTable')}</p>
        {!solo&&canPickColor&&!hasStarted&&<label className="mt-4 block text-sm text-[#c8b49a]">{t('playerCount')}<select value={playerCount} onChange={(e)=>update({...state,playerCount:Number(e.target.value)})} className="ml-3 rounded-lg border border-[#d6aa76]/25 bg-[#17110d] px-3 py-2 text-sm text-[#f4ead8]">{[1,2,3,4].map(count=><option key={count} value={count}>{count}</option>)}</select></label>}
        <h2 className="mt-2 font-serif text-2xl">{state.winner!==null?`${names[colors[state.winner]][language]} ${t('wins')}`:spectator?t('spectating'):!readyToPlay?t('waitingForPlayers'):`${names[currentColor][language]} · ${ownsTurn?t('yourTurn'):solo?t('botTurn'):t('waiting')}`}</h2>
        <button onClick={()=>roll()} disabled={!ownsTurn||!readyToPlay||state.dice!==null||state.winner!==null} className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#c78348] px-5 py-4 font-semibold text-[#24160f] disabled:opacity-40"><Dices size={22}/>{state.dice===null?t('rollDice'):`${t('rollValue')}: ${state.dice}`}</button>
        {state.dice!==null&&!canMove&&ownsTurn&&<button onClick={passTurn} className="mt-2 w-full rounded-lg border border-white/10 px-3 py-2 text-sm text-[#d9c399]">{t('skipMove')}</button>}
        <p className="mt-3 text-sm text-[#b8a48c]">{state.lastRoll?`${t('rollValue')}: ${state.lastRoll} · `:''}{state.dice===6?t('sixRule'):ownsTurn?t('rollRule'):t('waitingRule')}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">{colors.map((color,c)=>(solo?c<2:c<playerCount)?<div key={color} className="rounded-lg border border-white/10 bg-black/15 p-3"><span className={`mr-2 inline-block h-3 w-3 rounded-full ludo-dot-${color}`}/><span className="text-sm">{solo&&c===1?t('cpu'):names[color][language]}</span><div className="mt-1 text-xs text-[#a28d72]">{state.tokens[c].filter(p=>p>=57).length}/4 {t('home')} · {state.tokens[c].filter(p=>p>=0&&p<57).length} {t('onTrack')}</div></div>:null)}</div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4"><GameReactions inventory={inventory} onReact={(item)=>update({...state,reaction:{item,from:turn%2,at:Date.now()}})} reaction={state.reaction} currentPlayer={me}/><span className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm">{points} {t('cafeCredits')}</span></div>
        <p className="mt-5 text-xs leading-5 text-[#88745e]">{t('ludoRules')}</p>
      </aside>
    </div>
  </main>;
};
