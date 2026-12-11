import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, Music2, Send, ShoppingBag, Volume2 } from 'lucide-react';
import { useGame } from '../lib/gameContext';

type Card = { id: string; rank: number; suit: string };
type State = Record<string, any>;
const SUITS = ['♠', '♥', '♦', '♣'];

function deck40(): Card[] {
  return SUITS.flatMap((suit) => Array.from({ length: 10 }, (_, i) => ({ id: `${suit}-${i + 1}`, rank: i + 1, suit })));
}
function shuffle<T,>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}
function makeInitial(game: string): State {
  if (game === 'dama') {
    const board = Array.from({ length: 8 }, () => Array(8).fill(0));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) board[r][c] = -1;
    for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) board[r][c] = 1;
    return { board, turn: 0, winner: null, moves: 0 };
  }
  const deck = shuffle(deck40());
  if (game === 'chkobba') return {
    deck: deck.slice(10), table: deck.slice(0, 4), hands: [deck.slice(4, 7), deck.slice(7, 10)],
    captures: [[], []], turn: 0, winner: null, played: null, scores: [0, 0],
  };
  return {
    deck: deck.slice(20), discard: [deck[19]], hands: [deck.slice(0, 10), deck.slice(10, 19)],
    melds: [[], []], turn: 0, phase: 'draw', winner: null, scores: [0, 0],
  };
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
  const sameRank = cards.every((c) => c.rank === cards[0].rank) && new Set(cards.map((c) => c.suit)).size === cards.length;
  const sorted = [...cards].sort((a, b) => a.rank - b.rank);
  const run = sorted.every((c) => c.suit === sorted[0].suit) && sorted.every((c, i) => i === 0 || c.rank === sorted[i - 1].rank + 1);
  return sameRank || run;
}
function cardName(card: Card) { return `${card.rank === 1 ? 'A' : card.rank === 10 ? '10' : card.rank} ${card.suit}`; }

export const GamesRoom: React.FC = () => {
  const { roomId, game: slug = 'chkobba' } = useParams();
  const game = slug === 'dama' || slug === 'rami' ? slug : 'chkobba';
  const title = game === 'dama' ? 'Dama' : game === 'rami' ? 'Rami' : 'Chkobba';
  const { canPickColor, opponentConnected, multiplayerConfigured, sharedState, setSharedState, musicTrack, setMusicTrack, joinRoom } = useGame();
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string[]>([]);
  const [chosenCard, setChosenCard] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [owned, setOwned] = useState<string[]>(() => JSON.parse(localStorage.getItem('torcheg_items') || '[]'));
  const [points, setPoints] = useState(() => Number(localStorage.getItem('torcheg_points') || '0'));
  const me = canPickColor ? 0 : 1;

  useEffect(() => {
    if (!roomId) return;
    const join = async () => {
      await joinRoom(roomId);
    };
    void join();
  }, [roomId]);

  useEffect(() => {
    if (!sharedState && canPickColor) setSharedState(makeInitial(game));
  }, [sharedState, canPickColor, game]);

  useEffect(() => {
    if (sharedState?.winner !== null && sharedState?.winner !== undefined && sharedState?.winner === me && !sharedState.rewarded) {
      const key = `torcheg_reward_${roomId}_${game}`;
      if (!localStorage.getItem(key)) {
        const next = points + 25;
        setPoints(next);
        localStorage.setItem('torcheg_points', String(next));
        localStorage.setItem(key, '1');
        setNotice('+25 café points — belle partie!');
        const timer = window.setTimeout(() => setNotice(''), 3500);
        setSharedState({ ...sharedState, rewarded: true });
        return () => window.clearTimeout(timer);
      }
    }
  }, [sharedState, me]);

  const update = (next: State) => {
    setSharedState({ ...next, updatedAt: Date.now() });
    setPicked([]);
    setChosenCard(null);
  };
  const turn = sharedState?.turn ?? 0;
  const myTurn = turn === me;
  const playerLabel = (index: number) => index === 0 ? 'You / White' : 'Friend / Black';
  const currentHand: Card[] = sharedState?.hands?.[me] || [];
  const locked = !sharedState || sharedState.winner !== null || !myTurn;

  function moveDama(fromRow: number, fromCol: number, toRow: number, toCol: number) {
    if (locked) return;
    const board = sharedState.board.map((row: number[]) => [...row]);
    const piece = board[fromRow][fromCol];
    if (!piece || Math.sign(piece) !== (me === 0 ? 1 : -1)) return;
    const dr = toRow - fromRow, dc = toCol - fromCol;
    const king = Math.abs(piece) === 2;
    const forward = me === 0 ? -1 : 1;
    if (Math.abs(dc) !== 1 && Math.abs(dc) !== 2) return;
    if (!king && Math.sign(dr) !== Math.sign(forward)) return;
    if (Math.abs(dr) !== Math.abs(dc) || Math.abs(dr) > 2 || (Math.abs(dr) === 2 && board[(fromRow + toRow) / 2][(fromCol + toCol) / 2] === 0)) return;
    if (board[toRow][toCol] !== 0) return;
    if (Math.abs(dr) === 2 && Math.sign(board[(fromRow + toRow) / 2][(fromCol + toCol) / 2]) === Math.sign(piece)) return;
    board[fromRow][fromCol] = 0;
    board[toRow][toCol] = !king && (toRow === 0 || toRow === 7) ? piece * 2 : piece;
    if (Math.abs(dr) === 2) board[(fromRow + toRow) / 2][(fromCol + toCol) / 2] = 0;
    const enemy = board.flat().filter((p: number) => p && Math.sign(p) !== Math.sign(piece)).length;
    update({ ...sharedState, board, turn: 1 - me, moves: sharedState.moves + 1, winner: enemy === 0 ? me : null });
  }

  function playChkobba() {
    if (locked || !chosenCard) return;
    const hand = [...currentHand];
    const card = hand.find((c) => c.id === chosenCard);
    if (!card) return;
    const selected = (sharedState.table as Card[]).filter((c: Card) => picked.includes(c.id));
    const validCapture = selected.length > 0 && selected.reduce((sum: number, c: Card) => sum + c.rank, 0) === card.rank;
    if (picked.length && !validCapture) { setNotice('Choose cards that add up to the card in your hand.'); return; }
    const table = [...sharedState.table] as Card[];
    const captures = sharedState.captures.map((list: Card[]) => [...list]);
    if (validCapture) {
      captures[me].push(card, ...selected);
      for (const take of selected) table.splice(table.findIndex((c) => c.id === take.id), 1);
    } else table.push(card);
    hand.splice(hand.findIndex((c) => c.id === card.id), 1);
    let deck = [...sharedState.deck] as Card[];
    const hands = sharedState.hands.map((h: Card[], i: number) => i === me ? hand : [...h]);
    let nextTurn = 1 - me;
    if (hands[0].length === 0 && hands[1].length === 0 && deck.length) {
      hands[0] = deck.splice(0, 3);
      hands[1] = deck.splice(0, 3);
      nextTurn = 0;
    }
    let winner: number | null = null;
    let scores = [...sharedState.scores] as number[];
    if (hands[0].length === 0 && hands[1].length === 0 && deck.length === 0) {
      const coinCount = captures.map((list: Card[]) => list.filter((c) => c.suit === '♦').length);
      scores = captures.map((list: Card[], i: number) => list.length + coinCount[i] * 2);
      winner = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1;
    }
    update({ ...sharedState, table, captures, hands, deck, turn: nextTurn, winner, scores });
  }

  function drawRami(fromDiscard: boolean) {
    if (locked || sharedState.phase !== 'draw') return;
    const hands = sharedState.hands.map((h: Card[]) => [...h]);
    const deck = [...sharedState.deck] as Card[];
    const discard = [...sharedState.discard] as Card[];
    const card = fromDiscard ? discard.pop() : deck.pop();
    if (!card) return;
    hands[me].push(card);
    update({ ...sharedState, hands, deck, discard, phase: 'discard' });
  }
  function finishRamiTurn(discardId: string, meldIds: string[]) {
    if (locked || sharedState.phase !== 'discard') return;
    const hands = sharedState.hands.map((h: Card[]) => [...h]);
    const melds = sharedState.melds.map((m: Card[][]) => [...m]);
    if (meldIds.length) {
      const selectedMeld = hands[me].filter((c: Card) => meldIds.includes(c.id));
      if (!isMeld(selectedMeld)) { setNotice('A meld needs three matching ranks or three cards in a same-suit run.'); return; }
      melds[me].push(selectedMeld);
      hands[me] = hands[me].filter((c: Card) => !meldIds.includes(c.id));
    }
    if (hands[me].length) {
      if (!discardId || !hands[me].some((c: Card) => c.id === discardId)) { setNotice('Optional meld: select 3+ cards above, then click the discard that ends your turn.'); return; }
      const card = hands[me].find((c: Card) => c.id === discardId);
      hands[me] = hands[me].filter((c: Card) => c.id !== discardId);
      const discard = [...sharedState.discard, card];
    }
    const winner = hands[me].length === 0 ? me : null;
    const discard = [...sharedState.discard];
    if (sharedState.phase === 'discard' && discardId && hands[me].some((c: Card) => c.id === discardId)) { /* discard handled below */ }
    update({ ...sharedState, hands, melds, discard: sharedState.discard, phase: 'draw', turn: 1 - me, winner });
  }

  function sendReaction(item: string) {
    if (!sharedState) return;
    update({ ...sharedState, reaction: { item, from: me, at: Date.now() } });
    if (item === 'sound') {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'triangle'; oscillator.frequency.value = 660;
      gain.gain.value = 0.08; oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(); oscillator.stop(audio.currentTime + 0.18);
      window.setTimeout(() => void audio.close(), 250);
    }
  }

  if (!sharedState) return (
    <main className="mx-auto max-w-3xl p-8 text-center text-[#eddec8]">
      <div className="font-serif text-3xl">{title} table</div>
      <p className="mt-3 text-[#aa9985]">{multiplayerConfigured ? 'Waiting for the host to open the game…' : 'Create the room on this browser first, then share its link.'}</p>
    </main>
  );

  const titleText = game === 'dama' ? 'Move diagonally. Jump an opponent to capture; crown a piece at the far edge.' :
    game === 'chkobba' ? 'Play a card, then capture table cards whose values add up to it. Clear the table for a chkobba!' :
      'Draw a card, lay a valid set or run, then discard. Empty your hand to win.';
  return (
    <main className="mx-auto w-full max-w-5xl pb-28 text-[#f4ead8]">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e5c99c]/10 pb-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="rounded-lg border border-[#e5c99c]/10 p-2 text-[#c8b49a] hover:bg-white/5" aria-label="Back to café"><ArrowLeft size={18} /></button>
          <div><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">Torcheg table · {roomId}</p><h1 className="font-serif text-3xl">{title}</h1></div>
        </div>
        <span className="rounded-full border border-[#e5c99c]/10 px-3 py-1.5 text-xs text-[#b8a48c]">{!multiplayerConfigured ? 'Local play' : opponentConnected ? 'Friend connected' : 'Waiting for friend'}</span>
      </header>
      <p className="mb-5 text-sm text-[#aa9985]">{titleText}</p>

      {game === 'dama' && (
        <section className="mx-auto w-full max-w-[560px] rounded-2xl border border-[#d6aa76]/20 bg-[#1f1712] p-3 shadow-2xl sm:p-5">
          <div className="mb-3 flex justify-between text-xs text-[#b8a48c]"><span>White · {sharedState.turn === 0 ? 'your move' : 'waiting'}</span><span>Black · {sharedState.turn === 1 ? 'your move' : 'waiting'}</span></div>
          <div className="grid aspect-square grid-cols-8 overflow-hidden rounded-lg border border-[#8a6547]/40">
            {sharedState.board.flatMap((row: number[], r: number) => row.map((piece: number, c: number) => {
              const dark = (r + c) % 2 === 1;
              const selectedSquare = chosenCard === `${r},${c}`;
              return <button key={`${r}-${c}`} onClick={() => {
                if (chosenCard) {
                  const [fromRow, fromCol] = chosenCard.split(',').map(Number);
                  moveDama(fromRow, fromCol, r, c);
                  setChosenCard(null);
                } else if (piece && Math.sign(piece) === (me === 0 ? 1 : -1)) setChosenCard(`${r},${c}`);
              }} className={`grid place-items-center ${dark ? 'bg-[#72503b]' : 'bg-[#d5b68f]'} ${selectedSquare ? 'ring-4 ring-inset ring-[#e8bf7c]' : ''}`} aria-label={`Square ${r + 1}, ${c + 1}`}>
                {piece !== 0 && <span className={`grid h-[72%] w-[72%] place-items-center rounded-full border-[3px] text-xl shadow-lg sm:text-3xl ${piece > 0 ? 'border-[#f2dfbd] bg-[#f7eddc] text-[#4c3525]' : 'border-[#5a4030] bg-[#261b15] text-[#e8d2b3]'}`}>{Math.abs(piece) === 2 ? '♛' : ''}</span>}
              </button>;
            }))}
          </div>
          <p className="mt-3 text-center text-xs text-[#99836a]">Click a piece, then its destination.</p>
        </section>
      )}

      {game === 'chkobba' && (
        <section className="rounded-2xl border border-[#d6aa76]/20 bg-[#1f1712] p-5 shadow-xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm"><span>Table cards</span><span className="text-[#d6aa76]">Your captures: {sharedState.captures[me].length}</span></div>
          <div className="flex min-h-24 flex-wrap items-center justify-center gap-2 rounded-xl bg-[#243427] p-4">
            {sharedState.table.map((card: Card) => <button key={card.id} onClick={() => setPicked(picked.includes(card.id) ? picked.filter((id) => id !== card.id) : [...picked, card.id])} className={`rounded-lg border px-3 py-4 font-semibold ${picked.includes(card.id) ? 'border-[#e8bf7c] bg-[#64472d] -translate-y-1' : 'border-white/10 bg-[#f4ead8] text-[#3d2c20]'}`}>{cardName(card)}</button>)}
            {!sharedState.table.length && <span className="text-sm text-[#a2b18a]">The table is clear</span>}
          </div>
          <div className="mt-6"><div className="mb-2 text-sm">Your hand</div><div className="flex flex-wrap gap-2">
            {currentHand.map((card) => <button key={card.id} onClick={() => setChosenCard(card.id)} className={`rounded-lg border px-4 py-3 font-semibold ${chosenCard === card.id ? 'border-[#e8bf7c] bg-[#64472d]' : 'border-white/10 bg-[#f4ead8] text-[#3d2c20]'}`}>{cardName(card)}</button>)}
          </div></div>
          <button disabled={locked || !chosenCard} onClick={playChkobba} className="mt-5 rounded-xl bg-[#c78348] px-5 py-3 font-semibold text-[#24160f] disabled:opacity-40">Play selected card {picked.length ? 'and capture' : 'to table'}</button>
          <p className="mt-3 text-xs text-[#99836a]">Cards captured: {sharedState.captures[0].length} — {sharedState.captures[1].length} · Coins count double in this café version.</p>
        </section>
      )}

      {game === 'rami' && (
        <section className="rounded-2xl border border-[#d6aa76]/20 bg-[#1f1712] p-5 shadow-xl">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button disabled={locked || sharedState.phase !== 'draw'} onClick={() => drawRami(false)} className="rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-3 text-sm disabled:opacity-40">Draw from deck ({sharedState.deck.length})</button>
            <button disabled={locked || sharedState.phase !== 'draw' || !sharedState.discard.length} onClick={() => drawRami(true)} className="rounded-xl border border-[#e5c99c]/15 bg-[#33241a] px-4 py-3 text-sm disabled:opacity-40">Take discard {sharedState.discard.length ? cardName(sharedState.discard[sharedState.discard.length - 1]) : ''}</button>
            <span className="text-xs text-[#b8a48c]">{sharedState.phase === 'draw' ? 'Draw to begin your turn' : 'Select cards for a meld, then choose a discard'}</span>
          </div>
          <div className="mb-5 flex flex-wrap gap-2">
            {currentHand.map((card) => <button key={card.id} onClick={() => setPicked(picked.includes(card.id) ? picked.filter((id) => id !== card.id) : [...picked, card.id])} className={`rounded-lg border px-3 py-3 font-semibold ${picked.includes(card.id) ? 'border-[#e8bf7c] bg-[#64472d] text-white' : 'border-white/10 bg-[#f4ead8] text-[#3d2c20]'}`}>{cardName(card)}</button>)}
          </div>
          <button disabled={locked || sharedState.phase !== 'discard'} onClick={() => finishRamiTurn('', picked)} className="mr-2 rounded-xl border border-[#d3a66b]/25 px-4 py-3 text-sm text-[#e0ae74] disabled:opacity-40">Lay selected meld</button>
          <div className="mt-5 border-t border-white/10 pt-4"><div className="mb-2 text-xs text-[#a28d72]">Choose one card to discard</div><div className="flex flex-wrap gap-2">{currentHand.map((card) => <button key={card.id} disabled={locked || sharedState.phase !== 'discard'} onClick={() => finishRamiTurn(card.id, picked.filter((id) => id !== card.id))} className="rounded-lg border border-white/10 bg-[#f4ead8] px-3 py-2 text-sm font-semibold text-[#3d2c20] disabled:opacity-40">{cardName(card)}</button>)}</div></div>
          <div className="mt-5 text-xs text-[#99836a]">Top discard: {sharedState.discard.length ? cardName(sharedState.discard[sharedState.discard.length - 1]) : 'empty'} · Melds: {sharedState.melds.map((group: Card[][], i: number) => `${i === 0 ? 'You' : 'Friend'} ${group.length}`).join(' · ')}</div>
        </section>
      )}

      {sharedState.winner !== null && <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#e5c99c]/10 bg-[#33241a] p-4 font-serif text-xl">{sharedState.winner === -1 ? 'Draw round' : sharedState.winner === me ? <><Crown /> You won! +25 points</> : 'Your friend won this round'}</div>}
      {notice && <p className="mt-3 text-center text-sm text-[#ecc083]">{notice}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5c99c]/10 bg-[#211811]/75 p-4">
        <span className="text-sm text-[#c8b49a]">{playerLabel(me)} · {myTurn ? 'Your turn' : 'Waiting for opponent'}</span>
        <div className="flex items-center gap-2">
          {owned.includes('sticker') && <button onClick={() => sendReaction('sticker')} className="rounded-lg border border-white/10 px-3 py-2 text-sm">☕ sticker</button>}
          {owned.includes('sound') && <button onClick={() => sendReaction('sound')} className="rounded-lg border border-white/10 px-3 py-2 text-sm"><Volume2 size={15} className="inline" /> soundboard</button>}
          <button onClick={() => setShopOpen(!shopOpen)} className="rounded-lg border border-[#e5c99c]/10 px-3 py-2 text-sm"><ShoppingBag size={15} className="mr-1 inline" />{points} pts</button>
        </div>
      </div>
      {sharedState.reaction && Date.now() - sharedState.reaction.at < 2800 && <div className={`fixed top-24 z-30 rounded-2xl bg-[#d49a5d] px-5 py-4 text-3xl text-[#25170e] shadow-2xl ${sharedState.reaction.from === me ? 'right-8' : 'left-8'}`}>{sharedState.reaction.item === 'sticker' ? '☕✨' : '🔊🎺'}</div>}

      <div className="fixed bottom-20 right-4 z-40 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-[#d6aa76]/20 bg-[#1b1410]/95 p-4 shadow-2xl backdrop-blur">
        <label className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wider text-[#d3a66b]"><Music2 size={15} /> Room soundtrack</label>
        <div className="flex gap-2"><input value={musicTrack} onChange={(e) => setMusicTrack(e.target.value)} placeholder="Paste YouTube or Spotify URL" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none focus:border-[#d3a66b]" /><button onClick={() => { setNotice('Soundtrack link shared with this room.'); window.setTimeout(() => setNotice(''), 2500); }} className="rounded-lg bg-[#c78348] px-3 text-xs text-black"><Send size={14} /></button></div>
        <p className="mt-2 text-[10px] text-[#99836a]">Each player starts playback locally. Spotify may ask you to sign in; YouTube allows audio/video embeds.</p>
        {musicTrack && <iframe title="Room soundtrack" src={musicTrack.includes('spotify') ? musicTrack.replace('open.spotify.com/', 'open.spotify.com/embed/') : musicTrack.includes('youtube.com') ? musicTrack.replace('watch?v=', 'embed/') : musicTrack.replace('youtu.be/', 'www.youtube.com/embed/')} className="mt-3 h-20 w-full rounded-lg border-0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />}
      </div>

      {shopOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setShopOpen(false)}><div className="w-full max-w-md rounded-2xl border border-[#d6aa76]/20 bg-[#211811] p-6" onClick={(e) => e.stopPropagation()}><div className="mb-1 font-serif text-2xl">Torcheg shop</div><div className="mb-5 text-sm text-[#a28d72]">Your balance: {points} café points · earned on this device</div>{[{ id: 'sticker', name: 'Coffee sticker pack', price: 20 }, { id: 'sound', name: 'Tiny soundboard', price: 35 }].map((item) => <div key={item.id} className="mb-3 flex items-center justify-between rounded-xl border border-white/10 p-4"><div><div>{item.name}</div><div className="text-xs text-[#a28d72]">{item.price} points</div></div><button disabled={owned.includes(item.id) || points < item.price} onClick={() => { const next = [...owned, item.id]; setOwned(next); localStorage.setItem('torcheg_items', JSON.stringify(next)); const balance = points - item.price; setPoints(balance); localStorage.setItem('torcheg_points', String(balance)); }} className="rounded-lg bg-[#c78348] px-3 py-2 text-xs font-semibold text-black disabled:opacity-40">{owned.includes(item.id) ? 'Owned' : 'Buy'}</button></div>)}<button onClick={() => setShopOpen(false)} className="mt-3 text-sm text-[#d3a66b]">Close</button></div></div>}
    </main>
  );
};
