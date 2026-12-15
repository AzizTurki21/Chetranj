import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, ShoppingBag } from 'lucide-react';
import { useGame } from '../lib/gameContext';
import { useAuth } from '../lib/authContext';
import { PlayingCard } from '../components/PlayingCard';
import { useLanguage } from '../lib/language';
import { GameReactions } from '../components/GameReactions';
import { shopCatalog } from '../lib/shopCatalog';

type Card = { id: string; rank: number; suit: string };
type State = Record<string, any>;
const SUITS = ['♠', '♥', '♦', '♣'];

function deck40(): Card[] {
  return SUITS.flatMap((suit) => Array.from({ length: 10 }, (_, i) => ({ id: `${suit}-${i + 1}`, rank: i + 1, suit })));
}
function deck54(): Card[] {
  return SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ id: `rami-${suit}-${i + 1}`, rank: i + 1, suit })))
    .concat([{id:'rami-red-joker',rank:0,suit:'Red Joker'},{id:'rami-black-joker',rank:0,suit:'Black Joker'}]);
}
function shuffle<T,>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}
function makeInitial(game: string, targetScore = 11, previous?: State): State {
  if (game === 'dama') {
    const board = Array.from({ length: 8 }, () => Array(8).fill(0));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) board[r][c] = -1;
    for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) board[r][c] = 1;
    return { board, turn: 0, winner: null, moves: 0, gameKey: game, chainFrom: null };
  }
  const deck = shuffle(game === 'rami' ? deck54() : deck40());
  if (game === 'chkobba') return {
    deck: deck.slice(10), table: deck.slice(0, 4), hands: [deck.slice(4, 7), deck.slice(7, 10)],
    captures: [[], []], turn: 0, winner: null, played: null, scores: [0, 0], gameKey: game,
    targetScore: previous?.targetScore || targetScore, matchScores: previous?.matchScores || [0, 0], round: previous?.round || 1,
    roundSummary: previous?.roundSummary || null, roundSummaryRound: previous?.roundSummaryRound || 0,
    chkobbaCount: [0, 0], lastCaptor: null,
  };
  return {
    deck: deck.slice(21), discard: [deck[20]], hands: [deck.slice(0, 10), deck.slice(10, 20)],
    melds: [[], []], turn: 0, phase: 'draw', winner: null, scores: [0, 0], gameKey: game,
  };
}
function scoreChkobbaRound(captures: Card[][], chkobbaCount: number[]) {
  const breakdown = captures.map((cards, player) => ({
    karta: 0, bermila: 0, dinari: 0, hayya: cards.some(c => c.rank === 7 && c.suit === '♦') ? 1 : 0,
    chkobba: chkobbaCount[player] || 0, total: 0,
  }));
  const tieAware = (values: number[], award: (player: number) => void) => {
    if (values[0] !== values[1]) award(values[0] > values[1] ? 0 : 1);
  };
  tieAware(captures.map(cards => cards.length), p => { breakdown[p].karta = 1; });
  tieAware(captures.map(cards => cards.filter(c => c.suit === '♦').length), p => { breakdown[p].dinari = 1; });
  const sevens = captures.map(cards => cards.filter(c => c.rank === 7).length);
  const sixes = captures.map(cards => cards.filter(c => c.rank === 6).length);
  if (sevens[0] !== sevens[1]) breakdown[sevens[0] > sevens[1] ? 0 : 1].bermila = 1;
  else tieAware(sixes, p => { breakdown[p].bermila = 1; });
  breakdown.forEach(row => { row.total = row.karta + row.bermila + row.dinari + row.hayya + row.chkobba; });
  return breakdown;
}
function combinations(cards: Card[], target: number): Card[][] {
  const found: Card[][] = [];
  const walk = (i: number, sum: number, picked: Card[]) => {
    if (sum === target && picked.length) { found.push(picked); return; }
    if (sum > target || i >= cards.length) return;
    walk(i + 1, sum + cards[i].rank, [...picked, cards[i]]);
    walk(i + 1, sum, picked);
  };
  walk(0, 0, []);
  return found;
}
function isMeld(cards: Card[]) {
  if (cards.length < 3) return false;
  const jokers=cards.filter(c=>c.rank===0), natural=cards.filter(c=>c.rank!==0);
  if(!natural.length)return false;
  const sameRank=natural.every(c=>c.rank===natural[0].rank)&&new Set(natural.map(c=>c.suit)).size===natural.length&&cards.length<=4;
  if(sameRank)return true;
  if(!natural.every(c=>c.suit===natural[0].suit)||new Set(natural.map(c=>c.rank)).size!==natural.length)return false;
  const alternatives=[natural.map(c=>c.rank),natural.map(c=>c.rank===1?14:c.rank)];
  return alternatives.some(ranks=>{
    const min=Math.min(...ranks),max=Math.max(...ranks),length=cards.length;
    for(let start=Math.max(1,max-length+1);start<=Math.min(min,14-length+1);start++){
      const end=start+length-1;
      if(ranks.every(rank=>rank>=start&&rank<=end)&&end<=14&&end-start+1-natural.length===jokers.length)return true;
    }
    return false;
  });
}
function bestMeld(cards: Card[]): Card[] {
  let best: Card[] = [];
  const visit = (index: number, picked: Card[]) => {
    if (picked.length >= 3 && isMeld(picked) && picked.length > best.length) best = picked;
    if (index >= cards.length || picked.length + cards.length - index <= best.length) return;
    visit(index + 1, [...picked, cards[index]]); visit(index + 1, picked);
  };
  visit(0, []); return best;
}
function cardName(card: Card) { return card.rank===0?card.suit:`${card.rank===1?'A':card.rank===11?'J':card.rank===12?'Q':card.rank===13?'K':card.rank} ${card.suit}`; }

export const GamesRoom: React.FC = () => {
  const { roomId, game: slug = 'chkobba' } = useParams();
  const game = slug === 'dama' || slug === 'rami' ? slug : 'chkobba';
  const { canPickColor, opponentConnected, multiplayerConfigured, sharedState, setSharedState, joinRoom, clearRoomExperience, roomPlayerNames } = useGame();
  const { user, points, inventory, walletLoading, awardWin, buyItem, error: walletError } = useAuth();
  const navigate = useNavigate();
  const solo = useLocation().pathname.startsWith('/solo/');
  const difficulty = new URLSearchParams(useLocation().search).get('difficulty') || 'medium';
  const targetScore = new URLSearchParams(useLocation().search).get('target') === '21' ? 21 : 11;
  const { t } = useLanguage();
  const title = t(`${game}Name`);
  const [soloState, setSoloState] = useState<State | null>(null);
  const state = solo ? soloState : sharedState;
  const [picked, setPicked] = useState<string[]>([]);
  const [chosenCard, setChosenCard] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  useEffect(() => {
    if (shopOpen) window.dispatchEvent(new Event('torcheg:pause-soundboard'));
  }, [shopOpen]);
  const [notice, setNotice] = useState('');
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const [celebrationPhrase, setCelebrationPhrase] = useState('');
  const rewardAttempted = useRef(false);
  const lastCelebration = useRef(0);
  const me = solo ? 0 : canPickColor ? 0 : 1;

  useEffect(() => {
    if (!roomId || solo) return;
    const join = async () => {
      await joinRoom(roomId);
    };
    void join();
  }, [roomId, solo]);

  useEffect(() => {
    if (solo && soloState?.gameKey !== game) setSoloState(makeInitial(game, targetScore));
    else if (!solo && !sharedState && canPickColor) setSharedState(makeInitial(game, targetScore));
  }, [sharedState, soloState, solo, canPickColor, game, targetScore]);

  useEffect(() => {
    if (solo || rewardAttempted.current || sharedState?.winner === null || sharedState?.winner === undefined || sharedState.winner !== me || sharedState.rewarded || !roomId) return;
    rewardAttempted.current = true;
    awardWin(roomId, game).then((awarded) => {
      setNotice(awarded ? t('rewardedPoints') : t('pointsOnlyReal'));
      setSharedState({ ...sharedState, rewarded: true });
      window.setTimeout(() => setNotice(''), 3500);
    }).catch((awardError) => setNotice(awardError instanceof Error ? awardError.message : 'The match result could not be verified for rewards.'));
  }, [sharedState, me, awardWin, roomId, game, setSharedState, solo]);

  const update = (next: State) => {
    if (solo) setSoloState({ ...next, updatedAt: Date.now() });
    else setSharedState({ ...next, updatedAt: Date.now() });
    setPicked([]);
    setChosenCard(null);
  };
  const turn = state?.turn ?? 0;
  const myTurn = turn === me;
  const ownUsername = String(user?.user_metadata?.username || user?.user_metadata?.full_name || user?.email?.split('@')[0] || t('you'));
  const playerLabel = (index: number) => solo ? (index === 0 ? ownUsername : t('cpu')) : roomPlayerNames[index] || (index === me ? ownUsername : t('friend'));
  const currentHand: Card[] = state?.hands?.[me] || [];
  const locked = !state || state.winner !== null || !myTurn;

  useEffect(() => {
    const celebration = state?.celebration;
    if (!celebration?.at || celebration.at <= lastCelebration.current) return;
    lastCelebration.current = celebration.at;
    const phrase = celebration.kind === 'both' ? t('chkobbaHayyaCall') : celebration.kind === 'chkobba' ? t('chkobbaCall') : t('hayyaCall');
    setNotice('');
    setCelebrationPhrase(phrase);
    setCelebrationVisible(true);
    const timer = window.setTimeout(() => setCelebrationVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [state?.celebration?.at]);

  useEffect(() => {
    if (game !== 'chkobba' || state?.winner === null || state?.winner === undefined) return;
    const timer = window.setTimeout(clearRoomExperience, 7000);
    return () => window.clearTimeout(timer);
  }, [game, state?.winner, clearRoomExperience]);

  function moveDama(fromRow: number, fromCol: number, toRow: number, toCol: number) {
    if (locked) return;
    if (state.chainFrom && (state.chainFrom.row !== fromRow || state.chainFrom.col !== fromCol)) return;
    const board = state.board.map((row: number[]) => [...row]);
    const piece = board[fromRow][fromCol];
    if (!piece || Math.sign(piece) !== (me === 0 ? 1 : -1)) return;
    const dr = toRow - fromRow, dc = toCol - fromCol;
    const king = Math.abs(piece) === 2;
    const forward = me === 0 ? -1 : 1;
    if (Math.abs(dc) !== 1 && Math.abs(dc) !== 2) return;
    if (!king && Math.sign(dr) !== Math.sign(forward)) return;
    if (Math.abs(dr) !== Math.abs(dc) || Math.abs(dr) > 2) return;
    if (board[toRow][toCol] !== 0) return;
    const jumpedPiece = Math.abs(dr) === 2 ? board[(fromRow + toRow) / 2][(fromCol + toCol) / 2] : 0;
    if (Math.abs(dr) === 2 && (!jumpedPiece || Math.sign(jumpedPiece) === Math.sign(piece))) return;
    const playerSign = Math.sign(piece);
    const playerCanCapture = board.some((line: number[], r: number) => line.some((candidate: number, c: number) => {
      if (!candidate || Math.sign(candidate) !== playerSign) return false;
      const dirs = Math.abs(candidate) === 2 ? [-1, 1] : [playerSign === 1 ? -1 : 1];
      return dirs.some((rr) => [-1, 1].some((cc) => board[r + rr]?.[c + cc] && Math.sign(board[r + rr][c + cc]) !== playerSign && board[r + rr * 2]?.[c + cc * 2] === 0));
    }));
    if (playerCanCapture && Math.abs(dr) !== 2) { setNotice(t('damaMustCapture')); return; }
    board[fromRow][fromCol] = 0;
    board[toRow][toCol] = !king && (toRow === 0 || toRow === 7) ? piece * 2 : piece;
    if (Math.abs(dr) === 2) board[(fromRow + toRow) / 2][(fromCol + toCol) / 2] = 0;
    const enemy = board.flat().filter((p: number) => p && Math.sign(p) !== Math.sign(piece)).length;
    const landedPiece = board[toRow][toCol];
    const directions = Math.abs(landedPiece) === 2 ? [-1, 1] : [playerSign === 1 ? -1 : 1];
    const canContinue = Math.abs(dr) === 2 && directions.some((rr) => [-1, 1].some((cc) => board[toRow + rr]?.[toCol + cc] && Math.sign(board[toRow + rr][toCol + cc]) !== playerSign && board[toRow + rr * 2]?.[toCol + cc * 2] === 0));
    update({ ...state, board, turn: canContinue ? me : 1 - me, chainFrom: canContinue ? { row: toRow, col: toCol } : null, moves: state.moves + 1, winner: enemy === 0 ? me : null });
  }

  function playChkobba() {
    if (locked || !chosenCard) return;
    const hand = [...currentHand];
    const card = hand.find((c) => c.id === chosenCard);
    if (!card) return;
    const tableCards = state.table as Card[];
    const selected = tableCards.filter((c: Card) => picked.includes(c.id));
    const matchingCards = tableCards.filter((c: Card) => c.rank === card.rank);
    const captureOptions = matchingCards.length ? matchingCards.map((c: Card) => [c]) : combinations(tableCards, card.rank);
    const validCapture = selected.length > 0 && (matchingCards.length
      ? selected.length === 1 && selected[0].rank === card.rank
      : selected.reduce((sum: number, c: Card) => sum + c.rank, 0) === card.rank);
    if (picked.length && !validCapture) { setNotice(t('invalidSum')); return; }
    if (!validCapture && captureOptions.length) { setNotice(t('forcedCapture')); return; }
    const table = [...state.table] as Card[];
    const captures = state.captures.map((list: Card[]) => [...list]);
    const chkobbaCount = [...(state.chkobbaCount || [0, 0])];
    let lastCaptor: number | null = state.lastCaptor ?? null;
    if (validCapture) {
      captures[me].push(card, ...selected);
      lastCaptor = me;
      for (const take of selected) table.splice(table.findIndex((c) => c.id === take.id), 1);
    } else table.push(card);
    hand.splice(hand.findIndex((c) => c.id === card.id), 1);
    let deck = [...state.deck] as Card[];
    const hands = state.hands.map((h: Card[], i: number) => i === me ? hand : [...h]);
    let nextTurn = 1 - me;
    if (hands[0].length === 0 && hands[1].length === 0 && deck.length) {
      hands[0] = deck.splice(0, 3);
      hands[1] = deck.splice(0, 3);
      nextTurn = 0;
    }
    const lastPlay = hands[0].length === 0 && hands[1].length === 0 && deck.length === 0;
    if (lastPlay && table.length) { const collector = lastCaptor ?? me; captures[collector].push(...table); table.length = 0; }
    const clearedTable = validCapture && table.length === 0 && !lastPlay;
    if (clearedTable) chkobbaCount[me] += 1;
    const wonHayya = validCapture && (card.rank === 7 && card.suit === '♦' || selected.some((c) => c.rank === 7 && c.suit === '♦'));
    const celebrationKind = clearedTable && wonHayya ? 'both' : clearedTable ? 'chkobba' : wonHayya ? 'hayya' : null;
    const celebration = celebrationKind ? { kind: celebrationKind, player: me, at: Date.now() } : state.celebration;
    let winner: number | null = null;
    let scores = [...state.scores] as number[];
    let matchScores = [...(state.matchScores || [0, 0])];
    let roundSummary = state.roundSummary;
    let roundSummaryRound = state.roundSummaryRound || 0;
    let roundOver = false;
    if (hands[0].length === 0 && hands[1].length === 0 && deck.length === 0) {
      roundSummary = scoreChkobbaRound(captures, chkobbaCount);
      roundSummaryRound = state.round || 1;
      scores = roundSummary.map((row: any) => row.total);
      matchScores = matchScores.map((score, i) => score + scores[i]);
      winner = matchScores[0] >= state.targetScore || matchScores[1] >= state.targetScore
        ? matchScores[0] === matchScores[1] ? -1 : matchScores[0] > matchScores[1] ? 0 : 1 : null;
      roundOver = winner === null;
    }
    update({ ...state, table, captures, hands, deck, turn: nextTurn, winner, scores, matchScores, roundSummary, roundSummaryRound, roundOver, chkobbaCount, lastCaptor, celebration });
  }

  function startNextChkobbaRound() {
    if (!state || game !== 'chkobba' || (!solo && !canPickColor) || !state.roundOver || state.winner !== null) return;
    update(makeInitial('chkobba', state.targetScore, {
      targetScore: state.targetScore, matchScores: state.matchScores, round: state.round + 1, roundSummary: state.roundSummary,
      roundSummaryRound: state.roundSummaryRound,
    }));
  }

  function drawRami(fromDiscard: boolean) {
    if (locked || state.phase !== 'draw') return;
    const hands = state.hands.map((h: Card[]) => [...h]);
    const deck = [...state.deck] as Card[];
    const discard = [...state.discard] as Card[];
    // Recycle the discard pile when the stock runs out, preserving its top card.
    if (!fromDiscard && deck.length === 0 && discard.length > 1) {
      const topDiscard = discard.pop()!;
      deck.push(...shuffle(discard));
      discard.splice(0, discard.length, topDiscard);
    }
    const card = fromDiscard ? discard.pop() : deck.pop();
    if (!card) {
      update({ ...state, winner: -1 });
      return;
    }
    hands[me].push(card);
    update({ ...state, hands, deck, discard, phase: 'discard' });
  }

  function finishRamiTurn(discardId: string, meldIds: string[]) {
    if (locked || state.phase !== 'discard') return;
    const hands = state.hands.map((h: Card[]) => [...h]);
    const melds = state.melds.map((m: Card[][]) => [...m]);
    const discard = [...state.discard];
    if (meldIds.length) {
      const selectedMeld = hands[me].filter((c: Card) => meldIds.includes(c.id));
      if (!isMeld(selectedMeld)) { setNotice(t('captureRule')); return; }
      melds[me].push(selectedMeld);
      hands[me] = hands[me].filter((c: Card) => !meldIds.includes(c.id));
    }
    if (hands[me].length) {
      if (!discardId || !hands[me].some((c: Card) => c.id === discardId)) { setNotice(t('chooseDiscard')); return; }
      const card = hands[me].find((c: Card) => c.id === discardId)!;
      hands[me] = hands[me].filter((c: Card) => c.id !== discardId);
      discard.push(card);
    }
    const winner = hands[me].length === 0 ? me : null;
    update({ ...state, hands, melds, discard, phase: 'draw', turn: 1 - me, winner });
  }

  function sendReaction(item: string) {
    if (!state) return;
    update({ ...state, reaction: { item, from: me, at: Date.now() } });
  }

  useEffect(() => {
    if (!solo || !state || state.winner !== null || state.turn !== 1) return;
    const timer = window.setTimeout(() => {
      if (game === 'dama') {
        const moves: Array<[number, number, number, number]> = [];
        state.board.forEach((row: number[], r: number) => row.forEach((piece: number, c: number) => {
          if (piece >= 0) return;
          if (state.chainFrom && (state.chainFrom.row !== r || state.chainFrom.col !== c)) return;
          const king = Math.abs(piece) === 2;
          for (const dr of (king ? [-1, 1] : [1])) for (const dc of [-1, 1]) {
            for (const step of [1, 2]) {
              const nr = r + dr * step, nc = c + dc * step;
              if (nr < 0 || nr > 7 || nc < 0 || nc > 7 || state.board[nr][nc] !== 0) continue;
              if (step === 2 && (!state.board[r + dr][c + dc] || state.board[r + dr][c + dc] < 0)) continue;
              moves.push([r,c,nr,nc]);
            }
          }
        }));
        if (!moves.length) { update({ ...state, winner: 0 }); return; }
        const forced = moves.filter(([r, , nr]) => Math.abs(nr - r) === 2);
        const legalMoves = forced.length ? forced : moves;
        const scoredMoves = legalMoves.map((move) => {
          const [r,c,nr,nc] = move; const capture = Math.abs(nr-r)===2;
          const crown = Math.abs(state.board[r][c])===1 && nr===7;
          const progress = nr-r;
          const threatPenalty = state.board.some((line:number[],er:number)=>line.some((p:number,ec:number)=>p>0 && Math.abs(er-nr)===1 && Math.abs(ec-nc)===1));
          return {move,score:(capture?8:0)+(crown?5:0)+(difficulty==='hard'?progress*.4-(threatPenalty?2:0):0)+Math.random()*(difficulty==='easy'?8: difficulty==='medium'?2:.15)};
        }).sort((a,b)=>b.score-a.score);
        const selected = difficulty==='easy' ? legalMoves[Math.floor(Math.random()*legalMoves.length)] : scoredMoves[0].move;
        const [fr,fc,tr,tc] = selected; const board = state.board.map((row: number[]) => [...row]); const captured = Math.abs(tr-fr) === 2;
        const piece = board[fr][fc]; board[fr][fc]=0; board[tr][tc] = piece === -1 && tr===7 ? -2 : piece;
        if(captured) board[(fr+tr)/2][(fc+tc)/2]=0;
        const landed=board[tr][tc]; const directions=Math.abs(landed)===2?[-1,1]:[1];
        const canContinue=captured&&directions.some((dr)=>[-1,1].some((dc)=>board[tr+dr]?.[tc+dc]>0&&board[tr+dr*2]?.[tc+dc*2]===0));
        update({ ...state, board, turn: canContinue?1:0, chainFrom:canContinue?{row:tr,col:tc}:null, moves: state.moves+1, winner: board.flat().filter((p:number)=>p>0).length===0 ? 1 : null });
      } else if (game === 'chkobba') {
        const hand: Card[] = state.hands[1]; const table: Card[] = state.table;
        if (!hand.length) return;
        const options = hand.flatMap((card) => {
          const matchingCards = table.filter((c: Card) => c.rank === card.rank);
          const captures = matchingCards.length ? matchingCards.map((c: Card) => [c]) : combinations(table, card.rank);
          return captures.map((capture) => ({ card, capture }));
        });
        let pickedMove = options.length ? options[Math.floor(Math.random()*options.length)] : { card: hand[0], capture: [] as Card[] };
        if (difficulty !== 'easy' && options.length) pickedMove = options.sort((a,b) => b.capture.length-a.capture.length || Number(b.capture.some(c=>c.suit==='♦'))-Number(a.capture.some(c=>c.suit==='♦')))[0];
        const captures = state.captures.map((list:Card[], i:number) => i===1 ? [...list,pickedMove.card,...pickedMove.capture] : list);
        let lastCaptor: number | null = pickedMove.capture.length ? 1 : (state.lastCaptor ?? null);
        const nextTable = pickedMove.capture.length ? table.filter((c:Card)=>!pickedMove.capture.some(x=>x.id===c.id)) : [...table,pickedMove.card];
        const hands = state.hands.map((h:Card[],i:number)=>i===1?h.filter(c=>c.id!==pickedMove.card.id):[...h]); let deck=[...state.deck]; let turn=0;
        if(!hands[0].length&&!hands[1].length&&deck.length){hands[0]=deck.splice(0,3);hands[1]=deck.splice(0,3);turn=0;}
        const lastPlay=hands[0].length===0&&hands[1].length===0&&deck.length===0;
        if(lastPlay&&nextTable.length){const collector=lastCaptor??1;captures[collector].push(...nextTable);nextTable.length=0;}
        const clearedTable=pickedMove.capture.length>0&&nextTable.length===0&&!lastPlay;
        const chkobbaCount=[...(state.chkobbaCount||[0,0])]; if(clearedTable) chkobbaCount[1] += 1;
        const wonHayya=pickedMove.capture.length>0&&(pickedMove.card.rank===7&&pickedMove.card.suit==='♦'||pickedMove.capture.some((c:Card)=>c.rank===7&&c.suit==='♦'));
        const celebrationKind=clearedTable&&wonHayya?'both':clearedTable?'chkobba':wonHayya?'hayya':null;
        const celebration=celebrationKind?{kind:celebrationKind,player:1,at:Date.now()}:state.celebration;
        let winner=null; let scores=state.scores; let matchScores=[...(state.matchScores||[0,0])]; let roundSummary=state.roundSummary; let roundSummaryRound=state.roundSummaryRound||0; let roundOver=false;
        if(!hands[0].length&&!hands[1].length&&!deck.length){roundSummary=scoreChkobbaRound(captures,chkobbaCount);roundSummaryRound=state.round||1;scores=roundSummary.map((row:any)=>row.total);matchScores=matchScores.map((score,i)=>score+scores[i]);winner=matchScores[0]>=state.targetScore||matchScores[1]>=state.targetScore?(matchScores[0]===matchScores[1]?-1:matchScores[0]>matchScores[1]?0:1):null;roundOver=winner===null;}
        update({...state,table:nextTable,captures,hands,deck,turn,winner,scores,matchScores,roundSummary,roundSummaryRound,roundOver,chkobbaCount,lastCaptor,celebration});
      } else if (game === 'rami') {
        if (state.phase === 'draw') {
          const discardTop = state.discard[state.discard.length-1];
          const hand:Card[] = state.hands[1];
          const drawDiscard = Boolean(discardTop && hand.some(c=>c.rank===discardTop.rank || c.suit===discardTop.suit && Math.abs(c.rank-discardTop.rank)<=2));
          const deck=[...state.deck] as Card[];
          const discard=[...state.discard] as Card[];
          if (!drawDiscard && deck.length===0 && discard.length>1) {
            const top=discard.pop()!;
            deck.push(...shuffle(discard));
            discard.splice(0,discard.length,top);
          }
          const drawn=drawDiscard?discard.pop():deck.pop();
          if (!drawn) { update({...state,winner:-1,turn:0,phase:'draw'}); return; }
          const hands=state.hands.map((h:Card[],i:number)=>i===1?[...h,drawn]:[...h]);
          update({...state,hands,deck,discard,phase:'discard'});
        } else {
          const hand:Card[] = state.hands[1];
          if (!hand.length) { update({...state,winner:1,turn:0,phase:'draw'}); return; }
          const meld = difficulty==='easy' ? [] : bestMeld(hand);
          if (meld.length && meld.length===hand.length) { update({...state,hands:state.hands.map((h:Card[],i:number)=>i===1?[]:[...h]),melds:state.melds.map((list:Card[][],i:number)=>i===1?[...list,meld]:list),winner:1,turn:0,phase:'draw'}); return; }
          const discardable=hand.filter(c=>!meld.includes(c));
          const potential=(card:Card)=> hand.filter(other=>other.id!==card.id && (other.rank===card.rank || other.suit===card.suit && Math.abs(other.rank-card.rank)<=2)).length;
          const discardCard = difficulty==='easy' ? discardable[Math.floor(Math.random()*Math.max(1,discardable.length))] : [...(discardable.length?discardable:hand)].sort((a,b)=>difficulty==='hard' ? potential(a)-potential(b) || b.rank-a.rank : a.rank-b.rank)[0];
          const kept=hand.filter(c=>c.id!==discardCard.id && !meld.some(m=>m.id===c.id)); const melds=state.melds.map((list:Card[][],i:number)=>i===1&&meld.length?[...list,meld]:list);
          update({...state,hands:state.hands.map((h:Card[],i:number)=>i===1?kept:[...h]),melds,discard:[...state.discard,discardCard],phase:'draw',turn:0,winner:kept.length===0?1:null});
        }
      }
    }, difficulty === 'easy' ? 700 : difficulty === 'hard' ? 1100 : 900);
    return () => window.clearTimeout(timer);
  }, [solo, state, game, difficulty]);

  if (!state) return (
    <main className="mx-auto max-w-3xl p-8 text-center text-[#eddec8]">
      <div className="font-serif text-3xl">{title}</div>
      <p className="mt-3 text-[#aa9985]">{multiplayerConfigured ? t('waiting') : t('localTableHint')}</p>
    </main>
  );

  const titleText = t(game === 'dama' ? 'damaRules' : game === 'chkobba' ? 'chkobbaRules' : 'ramiRules');
  return (
      <main className="mx-auto w-full max-w-5xl pb-6 text-[#f4ead8] sm:pb-28">
      <header className="game-room-header mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e5c99c]/10 pb-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="rounded-lg border border-[#e5c99c]/10 p-2 text-[#c8b49a] hover:bg-white/5" aria-label={t('backAria')}><ArrowLeft size={18} /></button>
          <div><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">{t('tableLabel')} · {solo ? t('practiceLabel') : roomId}</p><h1 className="font-serif text-3xl">{title}</h1></div>
        </div>
        <span className="rounded-full border border-[#e5c99c]/10 px-3 py-1.5 text-xs text-[#b8a48c]">{solo ? `${t('practice')} · ${t(difficulty)}` : !multiplayerConfigured ? 'Local play' : opponentConnected ? 'Friend connected' : t('waiting')}</span>
      </header>
      <p className="mb-5 text-sm text-[#aa9985]">{titleText}</p>

      {game === 'dama' && (
        <section className="game-surface dama-surface mx-auto w-full max-w-[680px] rounded-2xl border border-[#d6aa76]/20 bg-[#1f1712] p-3 shadow-2xl sm:p-5">
          <div className="mb-3 flex justify-between text-xs text-[#b8a48c]"><span>{t('white')} · {state.turn === 0 ? t('youTurn') : t('waiting')}</span><span>{t('black')} · {state.turn === 1 ? t('youTurn') : t('waiting')}</span></div>
          <div className="grid aspect-square grid-cols-8 overflow-hidden rounded-lg border border-[#8a6547]/40">
            {state.board.flatMap((row: number[], r: number) => row.map((piece: number, c: number) => {
              const dark = (r + c) % 2 === 1;
              const selectedSquare = chosenCard === `${r},${c}`;
              return <button key={`${r}-${c}`} onClick={() => {
                if (chosenCard) {
                  const [fromRow, fromCol] = chosenCard.split(',').map(Number);
                  moveDama(fromRow, fromCol, r, c);
                  setChosenCard(null);
                } else if (piece && Math.sign(piece) === (me === 0 ? 1 : -1) && (!state.chainFrom || state.chainFrom.row === r && state.chainFrom.col === c)) setChosenCard(`${r},${c}`);
              }} className={`grid place-items-center ${dark ? 'bg-[#72503b]' : 'bg-[#d5b68f]'} ${selectedSquare ? 'ring-4 ring-inset ring-[#e8bf7c]' : ''}`} aria-label={`Square ${r + 1}, ${c + 1}`}>
                {piece !== 0 && <span className={`dama-piece grid h-[72%] w-[72%] place-items-center rounded-full border-[3px] text-xl shadow-lg sm:text-3xl ${piece > 0 ? 'border-[#f2dfbd] bg-[#f7eddc] text-[#4c3525]' : 'border-[#5a4030] bg-[#261b15] text-[#e8d2b3]'}`}>{Math.abs(piece) === 2 && <Crown size={18} strokeWidth={2.8} aria-label="King" />}</span>}
              </button>;
            }))}
          </div>
          <p className="mt-3 text-center text-xs text-[#99836a]">{t('damaHelp')}</p>
        </section>
      )}

      {game === 'chkobba' && <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d6aa76]/15 bg-[#211811]/75 px-4 py-2 text-sm"><span>{t('roundLabel')} {state.round || 1} · {t('matchTo')} {state.targetScore || targetScore} <span className="ml-1 text-xs text-[#a99276]">({t('gamePointsNotCredits')})</span></span><span className="font-semibold text-[#e2b77f]">{state.matchScores?.[0] || 0} — {state.matchScores?.[1] || 0}</span></div>}
      {game === 'chkobba' && (
        <section className="game-surface card-table relative mx-auto w-full max-w-[680px] rounded-2xl border border-[#d6aa76]/20 bg-[#1f1712] p-4 shadow-xl sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm"><span>{t('tableCardsLabel')}</span><span className="text-[#d6aa76]">{t('captures')}: {state.captures[me].length}</span></div>
          <div className="felt-table chkobba-real-table relative mx-auto grid min-h-[17rem] w-full grid-cols-2 content-center justify-items-center gap-1 rounded-xl p-5 sm:min-h-[20rem]">
            <div className="chkobba-deck-stack" aria-label={`${state.deck.length} cards in deck`}><span>✦</span><small>{state.deck.length}</small></div>
            <div className="chkobba-table-cards col-span-2">
              {state.table.map((card: Card) => <PlayingCard key={card.id} card={card} variant="chkobba" selected={picked.includes(card.id)} onClick={() => setPicked(picked.includes(card.id) ? picked.filter((id) => id !== card.id) : [...picked, card.id])} />)}
              {!state.table.length && <span className="col-span-2 text-sm text-[#d8d0b1]">{t('clearTable')}</span>}
            </div>
          </div>
          {celebrationVisible && <div role="status" aria-live="assertive" className="chkobba-callout-overlay"><span>{celebrationPhrase}</span></div>}
          <div className="mt-6"><div className="mb-2 text-sm">{t('yourHandLabel')}</div><div className="chkobba-hand flex min-h-[8.5rem] items-end justify-center px-6">
            {currentHand.map((card) => <PlayingCard key={card.id} card={card} variant="chkobba" selected={chosenCard===card.id} onClick={() => setChosenCard(card.id)} />)}
          </div></div>
          <button disabled={locked || !chosenCard} onClick={playChkobba} className="mt-5 rounded-xl bg-[#c78348] px-5 py-3 font-semibold text-[#24160f] disabled:opacity-40">{t('playSelected')} {picked.length ? t('playCapture') : t('playToTable')}</button>
          <p className="mt-3 text-xs text-[#99836a]">{t('capturedTotal')}: {state.captures[0].length} — {state.captures[1].length}</p>
          <a className="mt-3 inline-block text-[10px] text-[#90795f] underline decoration-[#90795f]/40 underline-offset-2" href="https://commons.wikimedia.org/wiki/Category:Chkobba" target="_blank" rel="noreferrer">{t('cardArtCredit')} · CC BY-SA 4.0 / CC0</a>
        </section>
      )}

      {game === 'chkobba' && state.roundSummary && <section aria-live="polite" className="mt-4 rounded-2xl border border-[#d6aa76]/20 bg-[#211811]/90 p-4 sm:p-5"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-serif text-xl">{t('roundSummaryTitle')} · {t('roundLabel')} {state.roundSummaryRound}</h2><span className="text-xs text-[#c8b49a]">{t('matchTo')} {state.targetScore} · {t('matchScore')}</span></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead className="text-xs text-[#b8a48c]"><tr><th className="py-2">{t('category')}</th><th>{playerLabel(0)}</th><th>{playerLabel(1)}</th></tr></thead><tbody>{([{key:'karta',label:'kartaShort'},{key:'hayya',label:'hayyaShort'},{key:'dinari',label:'dinariShort'},{key:'bermila',label:'bermilaShort'},{key:'chkobba',label:'chkobbaShort'}] as const).map(({key,label}) => <tr key={key} className="border-t border-white/5"><th className="py-2 font-medium">{t(label)}</th><td>{state.roundSummary[0][key]}</td><td>{state.roundSummary[1][key]}</td></tr>)}<tr className="border-t border-[#d6aa76]/20 font-semibold text-[#e7c89f]"><th className="py-2">{t('roundPoints')}</th><td>{state.roundSummary[0].total}</td><td>{state.roundSummary[1].total}</td></tr><tr className="border-t border-white/5 text-[#b8a48c]"><th className="py-2">{t('matchScore')}</th><td>{state.matchScores[0]}</td><td>{state.matchScores[1]}</td></tr></tbody></table></div>{state.roundOver && <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[#c8b49a]">{t('roundComplete')}</p>{(solo || canPickColor) && <button onClick={startNextChkobbaRound} className="rounded-lg bg-[#c78348] px-4 py-2 text-sm font-semibold text-[#24160f]">{t('nextRound')}</button>}</div>}</section>}

      {game === 'rami' && (
        <section className="game-surface card-table rami-table mx-auto w-full max-w-[680px] rounded-2xl border border-[#d6aa76]/20 bg-[#1f1712] p-4 shadow-xl sm:p-6">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button disabled={locked || state.phase !== 'draw'} onClick={() => drawRami(false)} className="rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-3 text-sm disabled:opacity-40">{t('draw')} ({state.deck.length})</button>
            <button disabled={locked || state.phase !== 'draw' || !state.discard.length} onClick={() => drawRami(true)} className="rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-3 text-sm disabled:opacity-40">{t('discard')} {state.discard.length ? cardName(state.discard[state.discard.length - 1]) : ''}</button>
            <span className="text-xs text-[#b8a48c]">{state.phase === 'draw' ? t('drawRami') : t('meldRami')}</span>
          </div>
          <div className="rami-hand mb-5">
            {currentHand.map((card) => <PlayingCard key={card.id} card={card} selected={picked.includes(card.id)} onClick={() => setPicked(picked.includes(card.id) ? picked.filter((id) => id !== card.id) : [...picked, card.id])} />)}
          </div>
<div className="mt-5 border-t border-white/10 pt-4"><div className="mb-2 text-xs text-[#a28d72]">{t('chooseDiscard')}</div><div className="flex flex-wrap items-end gap-2">{currentHand.map((card) => <PlayingCard key={card.id} card={card} small disabled={locked || state.phase !== 'discard'} onClick={() => finishRamiTurn(card.id, picked.filter((id) => id !== card.id))} />)}</div></div>
          <div className="mt-5 text-xs text-[#99836a]">{t('topDiscard')}: {state.discard.length ? cardName(state.discard[state.discard.length - 1]) : 'empty'} · {t('melds')}: {state.melds.map((group: Card[][], i: number) => `${i === 0 ? t('youWhite') : playerLabel(i)} ${group.length}`).join(' · ')}</div>
          <a className="mt-3 inline-block text-[10px] text-[#90795f] underline decoration-[#90795f]/40 underline-offset-2" href="https://commons.wikimedia.org/wiki/Category:Public_domain_playing_cards" target="_blank" rel="noreferrer">{t('ramiCardCredit')}</a>
        </section>
      )}

      {state.winner !== null && <div className="game-result mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#e5c99c]/10 bg-[#33241a] p-4 font-serif text-xl">{state.winner === -1 ? t('drawRound') : state.winner === me ? <><Crown /> {t('youWon')}</> : solo ? t('botWon') : t('friendWon')}</div>}
      {notice && <p role="status" aria-live="polite" className="mt-4 text-center text-sm text-[#ecc083]">{notice}</p>}
      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5c99c]/10 bg-[#211811]/75 p-4">
        <span className="text-sm text-[#c8b49a]">{playerLabel(me)} · {myTurn ? t('yourTurn') : solo ? t('botTurn') : t('waiting')}</span>
        <div className="flex items-center gap-2">
          <GameReactions inventory={inventory} onReact={sendReaction} reaction={state.reaction} currentPlayer={me} />
          <button onClick={() => setShopOpen(!shopOpen)} className="rounded-lg border border-[#e5c99c]/10 px-3 py-2 text-sm"><ShoppingBag size={15} className="mr-1 inline" />{points} {t('cafeCredits')}</button>
        </div>
      </div>

      {shopOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setShopOpen(false)}><div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d6aa76]/20 bg-[#211811] p-6" onClick={(e) => e.stopPropagation()}><div className="mb-1 font-serif text-2xl">{t('cafeShop')}</div><div className="mb-5 text-sm text-[#a28d72]">{t('balance')}: {points} {t('cafeCredits')}</div><div className="grid gap-2 sm:grid-cols-2">{shopCatalog.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 p-3"><div className="flex min-w-0 items-center gap-3">{item.image && <img src={item.image} alt="" className="h-10 w-10 rounded-md object-cover"/>}<div className="min-w-0"><div className="truncate text-sm">{t(item.nameKey)}</div><div className="text-xs text-[#a28d72]">{item.price} {t('cafeCredits')}</div></div></div><button disabled={inventory.includes(item.id) || points < item.price || walletLoading} onClick={() => { void buyItem(item.id).catch(() => undefined); }} className="shrink-0 rounded-lg bg-[#c78348] px-3 py-2 text-xs font-semibold text-black disabled:opacity-40">{inventory.includes(item.id) ? t('owned') : t('buy')}</button></div>)}</div>{walletError && <p className="mt-3 text-xs text-[#f0b5a4]">{walletError}</p>}<button onClick={() => setShopOpen(false)} className="mt-4 text-sm text-[#d3a66b]">{t('close')}</button></div></div>}
    </main>
  );
};
