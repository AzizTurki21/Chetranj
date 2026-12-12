import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './authContext';
import { isSupabaseConfigured, requireSupabase } from './supabase';

export type OnlinePlayer = { userId: string; username: string; status: 'idle' | 'playing' };
const FriendsContext = createContext<OnlinePlayer[]>([]);

export const FriendsPresenceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [players, setPlayers] = useState<OnlinePlayer[]>([]);
  const userName = useMemo(() => String(user?.user_metadata?.username || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Torcheg player'), [user]);
  const activity = pathname.startsWith('/room/') || pathname.startsWith('/solo/') ? 'playing' : 'idle';

  useEffect(() => {
    if (!user || !isSupabaseConfigured) { setPlayers([]); return; }
    const client = requireSupabase();
    const channel = client.channel('torcheg:online', { config: { presence: { key: user.id } } });
    const sync = () => {
      const state = channel.presenceState();
      setPlayers(Object.entries(state).flatMap(([userId, values]: [string, any]) => {
        const row = values?.[0]; return row ? [{ userId, username: String(row.username || 'Torcheg player'), status: row.status === 'playing' ? 'playing' as const : 'idle' as const }] : [];
      }));
    };
    channel.on('presence', { event: 'sync' }, sync).subscribe(async channelStatus => {
      if (channelStatus === 'SUBSCRIBED') await channel.track({ username: userName, status: activity, lastSeen: new Date().toISOString() });
    });
    return () => { void client.removeChannel(channel); };
  }, [user?.id, userName, activity]);

  return <FriendsContext.Provider value={players}>{children}</FriendsContext.Provider>;
};
export const useOnlinePlayers = () => useContext(FriendsContext);
