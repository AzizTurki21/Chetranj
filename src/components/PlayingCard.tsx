import React from 'react';

type CardValue = { id: string; rank: number; suit: string };
const rankLabel = (rank: number) => rank === 1 ? 'A' : rank === 8 ? 'Q' : rank === 9 ? 'J' : rank === 10 ? 'K' : String(rank);
const suitFile: Record<string, string> = { '♠': 'pique', '♥': 'coeur', '♦': 'carreau', '♣': 'trèfle' };
const tunisianCardUrl = (card: CardValue) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(`Chkobba ${suitFile[card.suit] || 'carreau'} ${String(card.rank).padStart(2, '0')}.svg`)}`;

export const PlayingCard: React.FC<{ card: CardValue; selected?: boolean; onClick?: () => void; disabled?: boolean; small?: boolean; variant?: 'chkobba' | 'rami' }> = ({ card, selected, onClick, disabled, small, variant = 'rami' }) => {
  const red = card.suit === '♥' || card.suit === '♦';
  const isHayya = card.rank === 7 && card.suit === '♦';
  const label = isHayya ? '7 ♦ · sabʿa l-ḥayya' : `${rankLabel(card.rank)} ${card.suit}`;
  return <button type="button" disabled={disabled} onClick={onClick} aria-label={label} title={isHayya ? '7 ♦ · sabʿa l-ḥayya' : label} className={`playing-card ${variant === 'chkobba' ? 'playing-card-chkobba' : ''} ${small ? 'playing-card-small' : ''} ${red ? 'card-red' : 'card-black'} ${selected ? 'playing-card-selected' : ''}`}>
    <img src={tunisianCardUrl(card)} alt={label} className="card-supplied-art" loading="lazy" />
  </button>;
};

export const CardBack: React.FC<{ small?: boolean }> = ({ small }) => <div className={`playing-card card-back ${small ? 'playing-card-small' : ''}`} aria-label="Card back"><span className="card-back-diamond">✦</span></div>;
