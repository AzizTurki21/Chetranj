import React from 'react';

type CardValue = { id: string; rank: number; suit: string };
const rankLabel = (rank: number) => rank === 1 ? 'A' : rank === 10 ? 'K' : rank === 9 ? 'Q' : rank === 8 ? 'J' : String(rank);

export const PlayingCard: React.FC<{ card: CardValue; selected?: boolean; onClick?: () => void; disabled?: boolean; small?: boolean; variant?: 'chkobba' | 'rami' }> = ({ card, selected, onClick, disabled, small, variant = 'rami' }) => {
  const red = card.suit === '♥' || card.suit === '♦';
  const face = card.rank >= 8;
  const suppliedArt = variant === 'chkobba' && card.suit === '♦' && (card.rank === 9 ? '/cards/chkobba-queen-diamonds.png' : card.rank === 6 ? '/cards/chkobba-six-diamonds.png' : null);
  return <button type="button" disabled={disabled} onClick={onClick} aria-label={`${rankLabel(card.rank)} ${card.suit}`} className={`playing-card ${variant === 'chkobba' ? 'playing-card-chkobba' : ''} ${small ? 'playing-card-small' : ''} ${red ? 'card-red' : 'card-black'} ${selected ? 'playing-card-selected' : ''}`}>
    <span className="card-corner"><b>{rankLabel(card.rank)}</b><span>{card.suit}</span></span>
    {suppliedArt ? <img src={suppliedArt} alt="" className="card-supplied-art" /> : <span className={`card-art ${face ? 'card-face-art' : ''} ${!face ? `card-pips-${card.rank}` : ''}`} aria-hidden="true">{face ? <><i>{card.suit}</i><b>{card.rank === 10 ? '♔' : card.rank === 9 ? '♕' : '♙'}</b><i>{card.suit}</i></> : Array.from({length:card.rank},(_,i)=><b key={i}>{card.suit}</b>)}</span>}
    <span className="card-corner card-corner-bottom"><b>{rankLabel(card.rank)}</b><span>{card.suit}</span></span>
  </button>;
};

export const CardBack: React.FC<{ small?: boolean }> = ({ small }) => <div className={`playing-card card-back ${small ? 'playing-card-small' : ''}`} aria-label="Card back"><span className="card-back-diamond">✦</span></div>;
