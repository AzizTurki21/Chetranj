import React from 'react';

type CardValue = { id: string; rank: number; suit: string };
const rankLabel = (rank: number) => rank === 1 ? 'A' : rank === 10 ? 'K' : rank === 9 ? 'Q' : rank === 8 ? 'J' : String(rank);

export const PlayingCard: React.FC<{ card: CardValue; selected?: boolean; onClick?: () => void; disabled?: boolean; small?: boolean }> = ({ card, selected, onClick, disabled, small }) => {
  const red = card.suit === '♥' || card.suit === '♦';
  const face = card.rank >= 8;
  return <button type="button" disabled={disabled} onClick={onClick} aria-label={`${rankLabel(card.rank)} ${card.suit}`} className={`playing-card ${small ? 'playing-card-small' : ''} ${red ? 'card-red' : 'card-black'} ${selected ? 'playing-card-selected' : ''}`}>
    <span className="card-corner"><b>{rankLabel(card.rank)}</b><span>{card.suit}</span></span>
    <span className={`card-art ${face ? 'card-face-art' : ''}`} aria-hidden="true">{face ? <><i>{card.suit}</i><b>{card.rank === 10 ? '♔' : card.rank === 9 ? '♕' : '♙'}</b><i>{card.suit}</i></> : <><b>{card.suit}</b>{card.rank > 1 && <b>{card.suit}</b>}{card.rank > 3 && <b>{card.suit}</b>}{card.rank > 5 && <b>{card.suit}</b>}</>}</span>
    <span className="card-corner card-corner-bottom"><b>{rankLabel(card.rank)}</b><span>{card.suit}</span></span>
  </button>;
};

export const CardBack: React.FC<{ small?: boolean }> = ({ small }) => <div className={`playing-card card-back ${small ? 'playing-card-small' : ''}`} aria-label="Card back"><span className="card-back-diamond">✦</span></div>;
