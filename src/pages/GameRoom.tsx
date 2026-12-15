import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../lib/gameContext';
import { useAuth } from '../lib/authContext';
import { Chessboard as ChessboardComponent } from 'react-chessboard';
import { useLanguage } from '../lib/language';
import { GameReactions } from '../components/GameReactions';

const Chessboard = ChessboardComponent as any;

export const GameRoom: React.FC = () => {
  const { roomId } = useParams();
  const { game, color, turn, makeMove, status, winner, opponentConnected, multiplayerConfigured, joinRoom, roomId: activeRoomId, resetGame, sharedState, setSharedState } = useGame();
  const { awardWin, inventory, points } = useAuth();
  const [moveFrom, setMoveFrom] = useState<string | null>(null);
  const [optionSquares, setOptionSquares] = useState<Record<string, any>>({});
  const [copied, setCopied] = useState(false);
  const [rewardNotice, setRewardNotice] = useState('');
  const rewardAttempted = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const solo = location.pathname.startsWith('/solo/');
  const difficulty = new URLSearchParams(location.search).get('difficulty') || 'medium';
  const { t } = useLanguage();

  useEffect(() => {
    if (solo) { resetGame(); return; }
    if (roomId) {
      joinRoom(roomId);
    }
  }, [roomId, solo]);

  useEffect(() => {
    if (!solo || turn !== 'b' || game.isGameOver()) return;
    const timer = window.setTimeout(() => {
      const legal = game.moves({ verbose: true });
      if (!legal.length) return;
      const pieceValues: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
      const material = (position: any) => position.board().flat().reduce((sum: number, piece: any) => sum + (piece ? (piece.color === 'b' ? 1 : -1) * (pieceValues[piece.type] || 0) : 0), 0);
      const scored = legal.map((move: any) => {
        const next = new (game.constructor as any)(game.fen()); next.move(move);
        let score = material(next) + (move.captured ? 35 : 0) + (next.isCheck() ? 18 : 0);
        if (difficulty === 'hard' && !next.isGameOver()) {
          const replies = next.moves({ verbose: true });
          if (replies.length) {
            const worst = Math.min(...replies.map((reply: any) => { const after = new (game.constructor as any)(next.fen()); after.move(reply); return material(after); }));
            score = worst;
          }
        }
        return { move, score };
      });
      if (difficulty === 'easy') { const move = legal[Math.floor(Math.random()*legal.length)]; makeMove(move.from, move.to); }
      else { scored.sort((a: any,b: any)=>b.score-a.score); makeMove(scored[0].move.from,scored[0].move.to); }
    }, difficulty === 'easy' ? 600 : 900);
    return () => window.clearTimeout(timer);
  }, [solo, turn, game, difficulty, makeMove]);

  useEffect(() => {
    if (!solo && color === null && roomId && opponentConnected) {
      navigate(`/room/${roomId}/color`);
    }
  }, [color, roomId, navigate, opponentConnected, solo]);

  function getMoveOptions(square: string) {
    console.log('=== GET MOVE OPTIONS ===');
    console.log('Square:', square);
    console.log('Player color:', color);
    console.log('Game turn:', game.turn());
    console.log('FEN:', game.fen());
    console.log('Piece at square:', game.get(square as any));

    const moves = game.moves({
      square: square as any,
      verbose: true,
    });

    console.log('Valid moves found:', moves.length);
    console.log('Moves:', moves.map(m => `${m.from}→${m.to}`));

    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }

    const newSquares: Record<string, any> = {};
    moves.forEach((move) => {
      newSquares[move.to] = {
        background: "radial-gradient(circle, rgba(0,0,0,.2) 20%, transparent 20%)",
        borderRadius: "50%",
      };
    });

    newSquares[square] = { background: "rgba(255, 255, 0, 0.4)" };
    setOptionSquares(newSquares);
    return true;
  }

  function onSquareClick(square: string) {
    if (solo && turn !== 'w') return;
    console.log('=== ON SQUARE CLICK ===');
    console.log('Clicked square:', square);
    console.log('Player color:', color);
    console.log('Game turn:', turn);
    console.log('Opponent connected:', opponentConnected);
    console.log('Status:', status);
    console.log('Is game over:', game.isGameOver());
    console.log('moveFrom:', moveFrom);

    if (!opponentConnected) {
      if (status === 'finished' || game.isGameOver()) {
        console.log('BLOCKED: game over (solo mode)');
        return;
      }
    } else {
      if (!color) {
        console.log('BLOCKED: no color selected');
        return;
      }
      if (turn !== color) {
        console.log('BLOCKED: not your turn');
        return;
      }
      if (status === 'finished' || game.isGameOver()) {
        console.log('BLOCKED: game over');
        return;
      }
    }

    if (!moveFrom) {
      console.log('Selecting piece...');
      const hasOptions = getMoveOptions(square);
      console.log('Has options:', hasOptions);
      if (hasOptions) setMoveFrom(square);
      return;
    }

    console.log('Attempting move from', moveFrom, 'to', square);
    const moveSuccess = makeMove(moveFrom, square);
    console.log('Move success:', moveSuccess);

    if (moveSuccess) {
      setMoveFrom(null);
      setOptionSquares({});
    } else {
      const hasOptions = getMoveOptions(square);
      if (hasOptions) {
        setMoveFrom(square);
      } else {
        setMoveFrom(null);
        setOptionSquares({});
      }
    }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sendReaction=(item:string)=>setSharedState({...sharedState,reaction:{item,from:color==='b'?1:0,at:Date.now()}});

  const isGameOver = game.isGameOver();

  useEffect(() => {
    if (rewardAttempted.current || !winner || !color || winner === 'draw' || winner !== color || !activeRoomId) return;
    rewardAttempted.current = true;
    awardWin(activeRoomId, 'chess').then((awarded) => {
      if (awarded) setRewardNotice(t('rewardedPoints'));
    }).catch(() => setRewardNotice('Wallet unavailable. Check your account and Supabase setup.'));
  }, [winner, color, activeRoomId, awardWin]);

  return (
    <main className="chess-room mx-auto flex w-full max-w-5xl flex-col items-center px-2 pb-6 pt-5 text-[#f4ead8] sm:px-5 sm:pb-20 sm:pt-8">
      <header className="chess-topbar mb-5 flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d6aa76]/20 bg-[#211811]/85 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#d6aa76]/20 bg-[#372518] font-serif text-xl text-[#e2b474]">♜</span>
          <div><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">{t('tableLabel')}</p><span className="font-mono text-xs text-[#b8a48c]">{solo ? `${t('localPractice')} · ${t(difficulty)}` : roomId}</span></div>
          <button onClick={() => navigate('/')} className="rounded-lg border border-[#e5c99c]/15 px-3 py-2 text-xs text-[#e0ae74] transition hover:bg-white/5">
            <ArrowLeft size={14} className="mr-1 inline" /> {t('back')}
          </button>
          <button
            onClick={copyLink}
            className="rounded-lg border border-[#e5c99c]/15 px-3 py-2 text-xs text-[#e0ae74] transition hover:bg-white/5"
          >
            {copied ? t('copied') : t('copy')}
          </button>
        </div>
        <div className={`inline-flex items-center gap-2 text-xs ${opponentConnected ? 'text-[#c1ce96]' : 'text-[#e2b474]'}`}>
          <span className={`h-2 w-2 rounded-full ${opponentConnected ? 'bg-[#a7b27b]' : 'bg-[#c3915e]'}`} />
          {solo ? `${t('cpu')} · ${t(difficulty)}` : !multiplayerConfigured
            ? t('multiplayerMissing')
            : opponentConnected
              ? t('opponentOnline')
              : t('waitingOpponent')}
        </div>
      </header>

      <section className="chess-status mb-5 w-full max-w-[540px] rounded-xl border border-[#d6aa76]/15 bg-[#211811]/75 px-4 py-3 text-center">
        {isGameOver ? (
          <div>
            <h2 className="text-2xl font-bold text-red-400">{t('gameOver')}</h2>
            <p className="text-lg">
              {winner === 'draw' ? t('drawResult') : t(winner === 'w' ? 'whiteWins' : 'blackWins')}
            </p>
            {rewardNotice && <p className="mt-2 text-sm text-amber-300">{rewardNotice}</p>}
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-semibold">
              {solo ? (turn === 'w' ? t('yourTurn') : t('botTurn')) : t(turn === 'w' ? 'whiteTurn' : 'blackTurn')}
            </h2>
            {game.inCheck() && (
              <p className="text-red-400 font-bold animate-pulse">{t('check')}</p>
            )}
          </div>
        )}
      </section>

      <div className="chess-board-frame w-full max-w-[540px] rounded-[1.4rem] border border-[#d6aa76]/35 bg-[#372619] p-2.5 shadow-[0_24px_70px_rgba(0,0,0,.4)] sm:p-3">
      <div className="w-full aspect-square overflow-hidden rounded-lg">
        <Chessboard
          options={{
            id: 'chetranj-board',
            position: game.fen(),
            onSquareClick: ({ square }: { square: string }) => onSquareClick(square),
            onPieceDrop: ({
              sourceSquare,
              targetSquare,
            }: { sourceSquare: string; targetSquare: string | null }) => {
              if (!targetSquare || isGameOver || (solo && turn !== 'w')) return false;
              if (opponentConnected && (!color || turn !== color)) return false;
              return makeMove(sourceSquare, targetSquare);
            },
            boardOrientation: color === 'b' ? 'black' : 'white',
            darkSquareStyle: { backgroundColor: '#779556' },
            lightSquareStyle: { backgroundColor: '#ebecd0' },
            squareStyles: optionSquares,
            allowDragging: true,
            animationDurationInMs: 300,
          }}
        />
      </div>
      </div>

      <div className="chess-player-card relative mt-4 flex w-full max-w-[540px] flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6aa76]/15 bg-[#211811]/75 px-4 py-3">
        <p className="text-sm text-[#aa9985]">
          {solo ? `${t('yourTurn')} · ${t('cpu')}: ${t(difficulty)}` : <>{t('seat')} <span className="ml-2 font-semibold text-[#f4ead8]">{color === 'w' ? t('white') : color === 'b' ? t('black') : t('chooseSideShort')}</span></>}
        </p>
        <div className="flex items-center gap-2"><span className="text-xs text-[#d3a66b]">{solo ? (turn === 'w' ? t('yourTurn') : t('cpu')) : turn === color ? t('yourTurn') : t('friendTurn')}</span><GameReactions inventory={inventory} onReact={sendReaction} reaction={sharedState?.reaction} currentPlayer={color==='b'?1:0}/><span className="rounded-lg border border-[#d6aa76]/20 px-3 py-2 text-sm">{points} {t('cafeCredits')}</span></div>
      </div>
    </main>
  );
};
