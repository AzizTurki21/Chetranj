import { useEffect, useMemo, useState } from 'react';
import { Music2, Play, Send, X } from 'lucide-react';
import { useGame } from '../lib/gameContext';

function getEmbed(url: string): { src: string; label: string } | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname === 'youtu.be' || parsed.hostname.endsWith('youtube.com') || parsed.hostname.endsWith('youtube-nocookie.com')) {
      const id = parsed.hostname === 'youtu.be'
        ? parsed.pathname.slice(1)
        : parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      if (!id || !/^[\w-]{6,}$/.test(id)) return null;
      return { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, label: 'YouTube' };
    }
    if (parsed.hostname === 'open.spotify.com' || parsed.hostname === 'spotify.link') {
      const match = parsed.pathname.match(/\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
      if (!match) return null;
      return { src: `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`, label: 'Spotify' };
    }
    return null;
  } catch { return null; }
}

export const MusicPlayer: React.FC = () => {
  const { musicTrack, setMusicTrack, roomId } = useGame();
  const [input, setInput] = useState(musicTrack);
  const [open, setOpen] = useState(Boolean(musicTrack));
  const [error, setError] = useState('');
  const embed = useMemo(() => getEmbed(musicTrack), [musicTrack]);

  useEffect(() => { setInput(musicTrack); if (musicTrack) setOpen(true); }, [musicTrack]);

  const shareTrack = (event: React.FormEvent) => {
    event.preventDefault();
    if (!getEmbed(input.trim())) { setError('Paste a supported YouTube or Spotify link.'); return; }
    setError('');
    setMusicTrack(input.trim());
    setOpen(true);
  };

  return (
    <aside className="fixed bottom-4 left-4 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#d6aa76]/25 bg-[#1a130f]/95 text-[#f4ead8] shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
        <div className="flex items-center gap-2 text-sm"><Music2 size={16} className="text-[#d6aa76]" /><span className="font-medium">Room radio</span><span className="text-[10px] text-[#927d65]">{roomId ? 'shared in this room' : 'set a room soundtrack'}</span></div>
        <button onClick={() => setOpen(!open)} className="rounded-md p-1 text-[#a28d72] hover:bg-white/10" aria-label={open ? 'Collapse music player' : 'Open music player'}>{open ? <X size={15} /> : <Play size={15} />}</button>
      </div>
      {open && <div className="p-3">
        <form onSubmit={shareTrack} className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="YouTube or Spotify URL" aria-label="YouTube or Spotify URL" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs outline-none focus:border-[#d3a66b]/60" />
          <button type="submit" className="rounded-lg bg-[#c78348] px-3 text-[#25170e]" aria-label="Share soundtrack"><Send size={14} /></button>
        </form>
        {error && <p className="mt-2 text-xs text-[#e09d83]">{error}</p>}
        {embed && <div className="mt-3 overflow-hidden rounded-lg"><iframe title={`${embed.label} room soundtrack`} src={embed.src} className="h-[152px] w-full border-0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" /></div>}
        <p className="mt-2 text-[10px] leading-4 text-[#927d65]">The link syncs with room members. Each listener starts playback in their own player; Spotify can require sign-in.</p>
      </div>}
    </aside>
  );
};
