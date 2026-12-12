import { useEffect, useMemo, useState } from 'react';
import { Music2, Play, Send, X } from 'lucide-react';
import { useGame } from '../lib/gameContext';
import { useLanguage } from '../lib/language';

function getYouTubeEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    const youtubeHost = parsed.hostname === 'youtu.be' || parsed.hostname === 'youtube.com' || parsed.hostname.endsWith('.youtube.com');
    if (!youtubeHost) return null;
    const id = parsed.hostname === 'youtu.be'
      ? parsed.pathname.slice(1)
      : parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
    if (!id || !/^[\w-]{6,}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
  } catch { return null; }
}
export const MusicPlayer: React.FC = () => {
  const { musicTrack, setMusicTrack, roomId } = useGame();
  const [input, setInput] = useState(musicTrack);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const { t } = useLanguage();
  const embed = useMemo(() => getYouTubeEmbed(musicTrack), [musicTrack]);

  useEffect(() => { setInput(musicTrack); }, [musicTrack]);

  const shareTrack = (event: React.FormEvent) => {
    event.preventDefault();
    if (!input.trim()) { setError(t('youtubeUrl')); return; }
    if (!getYouTubeEmbed(input.trim())) { setError(t('ytInvalid')); return; }
    setError('');
    setMusicTrack(input.trim());
    setOpen(false);
  };

  return (
    <aside className="fixed bottom-4 left-4 z-50 w-[min(280px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#d6aa76]/25 bg-[#1a130f]/95 text-[#f4ead8] shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
        <div className="flex items-center gap-2 text-sm"><Music2 size={16} className="text-[#d6aa76]" /><span className="font-medium">{t('roomRadio')}</span><span className="text-[10px] text-[#927d65]">{roomId ? t('sharedSound') : t('localSound')}</span></div>
        <button onClick={() => setOpen(!open)} className="rounded-md p-1 text-[#a28d72] hover:bg-white/10" aria-label={open ? t('collapsePlayer') : t('openPlayer')}>{open ? <X size={15} /> : <Play size={15} />}</button>
      </div>
      {open && <div className="p-3">
        <form onSubmit={shareTrack} className="flex gap-2">
          <input value={input} onChange={(e) => { setInput(e.target.value); setError(''); }} placeholder={t('youtubeUrl')} aria-label={t('youtubeUrl')} autoComplete="url" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs outline-none focus:border-[#d3a66b]/60" />
          <button type="submit" className="rounded-lg bg-[#c78348] px-3 text-[#25170e]" aria-label={t('shareTrack')}><Send size={14} /></button>
        </form>
        {error && <p className="mt-2 text-xs text-[#e09d83]">{error}</p>}
        <p className="mt-2 text-[10px] leading-4 text-[#927d65]">{t('linkSync')}</p>
      </div>}
      {embed && <div className="mx-3 mb-3 overflow-hidden rounded-lg border border-white/10 bg-black"><iframe title="Compact YouTube room soundtrack player" src={`${embed}&autoplay=1`} className="h-[112px] w-full border-0" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" loading="lazy" /></div>}
    </aside>
  );
};
