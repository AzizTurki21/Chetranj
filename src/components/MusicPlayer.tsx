import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Music2, Send, SkipForward, Square, Play, MessagesSquare } from 'lucide-react';
import { useGame } from '../lib/gameContext';
import { useLanguage } from '../lib/language';
import { useAuth } from '../lib/authContext';
import { GameReactions } from './GameReactions';

function youtubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    if (!(parsed.hostname === 'youtu.be' || parsed.hostname === 'youtube.com' || parsed.hostname.endsWith('.youtube.com'))) return null;
    const id = parsed.hostname === 'youtu.be' ? parsed.pathname.slice(1) : parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
    return id && /^[\w-]{6,}$/.test(id) ? id : null;
  } catch { return null; }
}

export const MusicPlayer: React.FC = () => {
  const { musicTrack, musicQueue, musicPlaying, musicStartedAt, roomMessages, playerId, sharedState, setSharedState, canPickColor, enqueueMusic, sendRoomMessage, skipMusic, stopMusic, resumeMusic } = useGame();
  const { inventory } = useAuth();
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [localReaction, setLocalReaction] = useState<{item:string;from:number;at:number}|undefined>();
  const [isPhone, setIsPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);
  const [panelPosition, setPanelPosition] = useState({ x: 16, y: 180 });
  const dragOffset = useRef<{ x:number; y:number } | null>(null);
  const gameRoom = pathname.startsWith('/room/') || pathname.startsWith('/solo/');
  const currentPlayer = pathname.startsWith('/solo/') ? 0 : canPickColor ? 0 : 1;
  const id = useMemo(() => youtubeId(musicTrack), [musicTrack]);
  // Keep the iframe URL stable across chat/layout renders. Recomputing `start`
  // every second causes YouTube to reload and audibly restart when chat changes.
  const embed = useMemo(() => {
    if (!id) return null;
    const elapsed = musicStartedAt && musicPlaying ? Math.max(0, Math.floor((Date.now() - musicStartedAt) / 1000)) : 0;
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=${musicPlaying ? 1 : 0}&start=${elapsed}`;
  }, [id, musicPlaying, musicStartedAt]);
  const sendReaction = (item: string) => {
    const reaction = { item, from: currentPlayer, at: Date.now() };
    if (pathname.startsWith('/solo/')) setLocalReaction(reaction);
    else setSharedState({ ...(sharedState || {}), reaction });
  };

  useEffect(() => { if (!gameRoom) setOpen(false); }, [gameRoom]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const updateViewport = () => setIsPhone(media.matches);
    updateViewport();
    media.addEventListener('change', updateViewport);
    return () => media.removeEventListener('change', updateViewport);
  }, []);
  const startPanelDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isPhone || event.pointerType !== 'mouse' || event.button !== 0) return;
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;
    dragOffset.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    event.preventDefault();
    const move = (moveEvent: PointerEvent) => {
      if (!dragOffset.current) return;
      const width = event.currentTarget instanceof HTMLElement ? event.currentTarget.parentElement?.offsetWidth ?? 340 : 340;
      setPanelPosition({
        x: Math.max(8, Math.min(window.innerWidth - width - 8, moveEvent.clientX - dragOffset.current.x)),
        y: Math.max(8, Math.min(window.innerHeight - 80, moveEvent.clientY - dragOffset.current.y)),
      });
    };
    const stop = () => {
      dragOffset.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
  if (!gameRoom) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    if (value.startsWith('m!play')) {
      const link = value.slice('m!play'.length).trim();
      if (!youtubeId(link)) { setError(t('ytInvalid')); return; }
      enqueueMusic(link); sendRoomMessage(`${playerId.slice(0, 5)} · ${t(musicTrack && musicPlaying ? 'queuedTrack' : 'nowPlaying')}`);
    } else if (value === 'm!skip') { skipMusic(); sendRoomMessage(`${playerId.slice(0, 5)} · ${t('musicSkipped')}`); }
    else if (value === 'm!stop') { stopMusic(); sendRoomMessage(`${playerId.slice(0, 5)} · ${t('musicStopped')}`); }
    else if (value === 'm!resume') { resumeMusic(); sendRoomMessage(`${playerId.slice(0, 5)} · ${t('musicResumed')}`); }
    else if (value.startsWith('m!')) { setError(t('musicCommands')); return; }
    else sendRoomMessage(value);
    setText(''); setError('');
  };

  return (
    <aside className="music-player music-player-docked fixed bottom-4 left-4 z-50 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#d6aa76]/25 bg-[#1a130f]/[.97] text-[#f4ead8] shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
        <button onClick={() => setOpen(!open)} className="flex items-center gap-2 text-sm" aria-expanded={open}><MessagesSquare size={16} className="text-[#d6aa76]"/><span className="font-medium">{t('roomRadio')}</span><span className="text-[10px] text-[#927d65]">{t('roomChat')}</span></button>
        <div className="flex items-center gap-1"><button disabled={!musicTrack} onClick={skipMusic} className="rounded-md p-1.5 text-[#c8b49a] hover:bg-white/10 disabled:opacity-30" aria-label={t('skipTrack')}><SkipForward size={15}/></button>{musicPlaying ? <button onClick={stopMusic} className="rounded-md p-1.5 text-[#c8b49a] hover:bg-white/10" aria-label={t('stopMusic')}><Square size={13}/></button> : <button onClick={resumeMusic} className="rounded-md p-1.5 text-[#c8b49a] hover:bg-white/10" aria-label={t('resumeMusic')}><Play size={15}/></button>}</div>
      </div>
      {open && <>
        {musicTrack && <div className="flex items-center justify-between border-b border-white/5 px-3 py-2 text-[11px] text-[#c8b49a]"><span className="inline-flex items-center gap-1.5"><Music2 size={12}/>{musicPlaying ? t('nowPlaying') : t('musicStopped')}</span><span>{musicQueue.length ? `${musicQueue.length} ${t('queued')}` : t('queueEmpty')}</span></div>}
        <div className="flex h-40 flex-col gap-1 overflow-y-auto px-3 py-2" aria-live="polite">{roomMessages.slice(-30).map(message => <p key={message.id} className="break-words text-xs leading-5 text-[#dcc9ad]"><span className="mr-1 text-[#d3a66b]">{message.playerId === playerId ? t('youWhite').split('/')[0].trim() : message.playerId.slice(0, 5)}</span>{message.text}</p>)}{!roomMessages.length && <p className="m-auto text-xs text-[#8e7962]">{t('chatEmpty')}</p>}</div>
        <form onSubmit={submit} className="flex gap-2 border-t border-white/10 p-2"><label className="sr-only" htmlFor="torcheg-chat-command">{t('chatMessage')}</label><input id="torcheg-chat-command" value={text} onChange={event => { setText(event.target.value); setError(''); }} placeholder={t('chatPlaceholder')} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs outline-none focus:border-[#d3a66b]/60"/><button type="submit" className="rounded-lg bg-[#c78348] px-3 text-[#25170e]" aria-label={t('sendMessage')}><Send size={14}/></button></form>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 px-3 py-2"><div className="flex gap-1" aria-label={t('quickReactions')}>{['😂','☕','🔥','👏'].map(emoji => <button key={emoji} onClick={() => sendRoomMessage(emoji)} className="rounded px-1.5 py-1 text-sm hover:bg-white/10" aria-label={`${t('sendMessage')} ${emoji}`}>{emoji}</button>)}</div><GameReactions inventory={inventory} onReact={sendReaction} reaction={pathname.startsWith('/solo/') ? localReaction : sharedState?.reaction} currentPlayer={currentPlayer}/></div>
        {error && <p role="alert" className="px-3 pb-2 text-xs text-[#e09d83]">{error}</p>}
        <p className="px-3 pb-2 text-[10px] leading-4 text-[#927d65]">{t('musicCommands')}</p>
      </>}
      {embed && <div className="music-audio-only" aria-hidden="true"><iframe title={t('compactPlayer')} src={embed} className="h-[200px] w-[200px] border-0" allow="autoplay; encrypted-media" /></div>}
    </aside>
  );
};
