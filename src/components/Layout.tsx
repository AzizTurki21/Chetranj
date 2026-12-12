import React from 'react';
import { MusicPlayer } from './MusicPlayer';
import { useLanguage } from '../lib/language';
import { useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useGame } from '../lib/gameContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, setLanguage } = useLanguage();
  const { pathname } = useLocation();
  const { resetGame, clearRoomExperience } = useGame();
  const previousPath = useRef(pathname);
  useEffect(() => {
    const wasPlaying = previousPath.current.startsWith('/room/') || previousPath.current.startsWith('/solo/');
    if (wasPlaying && pathname === '/') { clearRoomExperience(); resetGame(); }
    previousPath.current = pathname;
  }, [pathname, resetGame, clearRoomExperience]);
  return (
    <div className="min-h-screen bg-wood text-amber-50 relative overflow-hidden flex flex-col items-center">
      <div className="absolute inset-0 bg-black/20 pointer-events-none" />
      <div className="relative z-10 w-full max-w-7xl mx-auto p-4 flex-1 flex flex-col">
        <div className="mb-1 flex justify-end"><label className="sr-only" htmlFor="language-picker">Language</label><select id="language-picker" value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="rounded-md border border-[#d6aa76]/20 bg-[#211811] px-2 py-1 text-xs text-[#e7c89f]"><option value="en">English</option><option value="fr">Français</option><option value="ar-tn">العربية التونسية</option></select></div>
        {children}
      </div>
      <MusicPlayer />
    </div>
  );
};
