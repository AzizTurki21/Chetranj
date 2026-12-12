import React from 'react';

type CardValue = { id: string; rank: number; suit: string };
const rankLabel = (card: CardValue, variant: 'chkobba'|'rami') => variant === 'chkobba'
  ? card.rank === 1 ? 'A' : card.rank === 8 ? 'Q' : card.rank === 9 ? 'J' : card.rank === 10 ? 'K' : String(card.rank)
  : card.rank === 0 ? 'Joker' : card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : String(card.rank);
const suits:Record<string,string>={'♣':'Clubs','♦':'Diamonds','♥':'Hearts','♠':'Spades'};
const cardImageUrl = (card: CardValue, variant: 'chkobba'|'rami') => {
  if(variant==='chkobba'){
    const tunisianSuits:Record<string,string>={'♠':'pique','♥':'coeur','♦':'carreau','♣':'trèfle'};
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(`Chkobba ${tunisianSuits[card.suit]||'carreau'} ${String(card.rank).padStart(2,'0')}.svg`)}`;
  }
  const file=card.rank===0?`${card.suit==='Red Joker'?'Red':'Black'} Joker.svg`:`${card.rank===1?'Ace':card.rank===11?'Jack':card.rank===12?'Queen':card.rank===13?'King':card.rank} of ${suits[card.suit]||'Clubs'}.svg`;
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`;
};

export const PlayingCard: React.FC<{ card: CardValue; selected?: boolean; onClick?: () => void; disabled?: boolean; small?: boolean; variant?: 'chkobba' | 'rami' }> = ({ card, selected, onClick, disabled, small, variant = 'rami' }) => {
  const red = card.suit === '♥' || card.suit === '♦' || card.suit === 'Red Joker';
  const isHayya = variant === 'chkobba' && card.rank === 7 && card.suit === '♦';
  const label = isHayya ? '7 ♦ · sabʿa l-ḥayya' : `${rankLabel(card,variant)} ${card.suit}`;
  return <button type="button" disabled={disabled} onClick={onClick} aria-label={label} title={isHayya ? '7 ♦ · sabʿa l-ḥayya' : label} className={`playing-card ${variant === 'chkobba' ? 'playing-card-chkobba' : ''} ${small ? 'playing-card-small' : ''} ${red ? 'card-red' : 'card-black'} ${selected ? 'playing-card-selected' : ''}`}>
    <img src={cardImageUrl(card,variant)} alt={label} className="card-supplied-art" loading="lazy" />
  </button>;
};

export const CardBack: React.FC<{ small?: boolean }> = ({ small }) => <div className={`playing-card card-back ${small ? 'playing-card-small' : ''}`} aria-label="Card back"><span className="card-back-diamond">✦</span></div>;
