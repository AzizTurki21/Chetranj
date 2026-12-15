import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import { v4 as uuidv4 } from 'uuid';
import { isSupabaseConfigured, requireSupabase } from './supabase';
import { useAuth } from './authContext';

interface GameContextType {
  game: Chess;
  roomId: string | null;
  playerId: string;
  color: 'w' | 'b' | null; // Player's color
  turn: 'w' | 'b';
  status: string; // 'waiting', 'playing', 'finished'
  winner: 'w' | 'b' | 'draw' | null;
  createRoom: () => Promise<string>;
  joinRoom: (id: string) => Promise<void>;
  pickColor: (c: 'w' | 'b') => void;
  makeMove: (from: string, to: string, promotion?: string) => boolean;
  resetGame: () => void;
  opponentConnected: boolean;
  roomPlayers: string[];
  roomPlayerNames: string[];
  canPickColor: boolean;
  multiplayerConfigured: boolean;
  sharedState: any;
  setSharedState: (state: any) => void;
  musicTrack: string;
  setMusicTrack: (track: string) => void;
  roomMessages: { id: string; playerId: string; text: string; at: number }[];
  musicQueue: string[];
  musicPlaying: boolean;
  musicStartedAt: number | null;
  sendRoomMessage: (text: string) => void;
  enqueueMusic: (track: string) => void;
  skipMusic: () => void;
  stopMusic: () => void;
  resumeMusic: () => void;
  clearRoomExperience: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const username = String(user?.user_metadata?.username || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Player');
  const [game, setGame] = useState(new Chess());
  const [roomId, setRoomId] = useState<string | null>(null);
  const [playerId] = useState(() => localStorage.getItem('chetranj_pid') || uuidv4());
  const [color, setColor] = useState<'w' | 'b' | null>(null);
  const colorRef = useRef<'w' | 'b' | null>(null);
  const channelRef = useRef<any>(null);
  const [canPickColor, setCanPickColor] = useState(false);
  const [opponentConnected, setOpponentConnected] = useState(false);
  const [roomPlayers, setRoomPlayers] = useState<string[]>([]);
  const [roomPlayerNames, setRoomPlayerNames] = useState<string[]>([]);
  const [status, setStatus] = useState('waiting'); // waiting, playing
  const [sharedState, setSharedStateValue] = useState<any>(null);
  const [musicTrack, setMusicTrackValue] = useState('');
  const [roomMessages, setRoomMessages] = useState<GameContextType['roomMessages']>([]);
  const [musicQueue, setMusicQueue] = useState<string[]>([]);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicStartedAt, setMusicStartedAt] = useState<number | null>(null);
  const roomExperienceRef = useRef({ messages: roomMessages, queue: musicQueue, playing: musicPlaying, startedAt: musicStartedAt });
  const sharedStateRef = useRef<any>(null);
  const musicTrackRef = useRef('');
  const canPickColorRef = useRef(canPickColor);
  useEffect(() => { sharedStateRef.current = sharedState; musicTrackRef.current = musicTrack; canPickColorRef.current = canPickColor; roomExperienceRef.current = { messages: roomMessages, queue: musicQueue, playing: musicPlaying, startedAt: musicStartedAt }; }, [sharedState, musicTrack, canPickColor, roomMessages, musicQueue, musicPlaying, musicStartedAt]);
  
  useEffect(() => {
    localStorage.setItem('chetranj_pid', playerId);
  }, [playerId]);

  // Sync with Supabase if configured
  useEffect(() => {
    if (!roomId || !isSupabaseConfigured) { setRoomPlayers(roomId ? [playerId] : []); setRoomPlayerNames(roomId ? [username] : []); return; }
    const client = requireSupabase();

    const channel = client.channel(`room:${roomId}`, {
      config: {
        presence: {
          key: playerId,
        },
      },
    });

    channel
      .on('broadcast', { event: 'game_state' }, ({ payload }) => { sharedStateRef.current = payload.state; setSharedStateValue(payload.state); })
      .on('broadcast', { event: 'music_track' }, ({ payload }) => { musicTrackRef.current = payload.track || ''; setMusicTrackValue(payload.track || ''); })
      .on('broadcast', { event: 'room_chat' }, ({ payload }) => { setRoomMessages(current => [...current.slice(-79), payload.message]); })
      .on('broadcast', { event: 'room_music_state' }, ({ payload }) => {
        const next = payload.state || {};
        setMusicTrackValue(next.track || ''); musicTrackRef.current = next.track || '';
        setMusicQueue(next.queue || []); setMusicPlaying(Boolean(next.playing)); setMusicStartedAt(next.startedAt || null);
        roomExperienceRef.current = { ...roomExperienceRef.current, queue: next.queue || [], playing: Boolean(next.playing), startedAt: next.startedAt || null };
      })
      .on('broadcast', { event: 'move' }, ({ payload }) => {
        const newGame = new Chess(payload.fen);
        setGame(newGame);
      })
      .on('broadcast', { event: 'request_color' }, ({ payload }) => {
        // another client asked what colour I am; reply only if I actually
        // know it and I'm not the requester.
        if (payload.playerId !== playerId && colorRef.current !== null) {
          channel.send({
            type: 'broadcast',
            event: 'color_picked',
            payload: { playerId, color: colorRef.current }
          });
        }
      })
      .on('broadcast', { event: 'color_picked' }, ({ payload }) => {
        if (payload.playerId !== playerId && colorRef.current === null) {
          const assignedColor = payload.color === 'w' ? 'b' : 'w';
          colorRef.current = assignedColor;
          localStorage.setItem(`torcheg_room_color:${roomId}:${playerId}`, assignedColor);
          setColor(assignedColor);
        }
      })
      // 1. Updated Presence Listener
  .on('presence', { event: 'sync' }, () => {
  const state = channel.presenceState();
  const presences = Object.entries(state).map(([id, rows]:[string,any])=>({id,isHost:Boolean(rows?.[0]?.isHost),username:String(rows?.[0]?.username || 'Player')})).sort((a,b)=>Number(b.isHost)-Number(a.isHost)||a.id.localeCompare(b.id));
  setRoomPlayers(presences.map(({id})=>id));
  setRoomPlayerNames(presences.map(({username})=>username));
  const count = presences.length;
  
  setOpponentConnected(count > 1);
  if (count > 1) setStatus('playing');
      if (count > 1 && canPickColorRef.current) {
    if (sharedStateRef.current) channel.send({ type: 'broadcast', event: 'game_state', payload: { state: sharedStateRef.current } });
    if (musicTrackRef.current) channel.send({ type: 'broadcast', event: 'music_track', payload: { track: musicTrackRef.current } });
        const experience = roomExperienceRef.current;
        channel.send({ type: 'broadcast', event: 'room_music_state', payload: { state: { track: musicTrackRef.current, queue: experience.queue, playing: experience.playing, startedAt: experience.startedAt } } });
  }

  // CRITICAL: If I am the host and I have a color, 
  // broadcast it so the newcomer knows what color THEY are.
  if (count > 1 && colorRef.current !== null) {
    channel.send({
      type: 'broadcast',
      event: 'color_picked',
      payload: { playerId, color: colorRef.current }
    });
  }
});

    channelRef.current = channel;
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString(), isHost: sessionStorage.getItem('chetranj_host_room') === roomId, username });
        // A color may be selected before the channel finishes subscribing.
        if (colorRef.current !== null) {
          channel.send({
            type: 'broadcast',
            event: 'color_picked',
            payload: { playerId, color: colorRef.current }
          });
        } else {
          channel.send({
            type: 'broadcast',
            event: 'request_color',
            payload: { playerId }
          });
        }
      }
    });

    return () => {
      if (channelRef.current === channel) channelRef.current = null;
      void client.removeChannel(channel);
    };
  }, [roomId, playerId, username]);

  const createRoom = async () => {
    const newRoomId = uuidv4().slice(0, 8);
    sessionStorage.setItem('chetranj_host_room', newRoomId);
    setCanPickColor(true);
    setRoomId(newRoomId);
    const preferredColor = localStorage.getItem('torcheg_preferred_color') === 'b' ? 'b' : 'w';
    colorRef.current = preferredColor;
    setColor(preferredColor);
    setGame(new Chess());
    setSharedStateValue(null);
    sharedStateRef.current = null;
    setMusicTrackValue('');
    musicTrackRef.current = '';
    setRoomMessages([]); setMusicQueue([]); setMusicPlaying(false); setMusicStartedAt(null);
    roomExperienceRef.current = { messages: [], queue: [], playing: false, startedAt: null };
    setOpponentConnected(false);
    setStatus('waiting');
    return newRoomId;
  };

  const joinRoom = async (id: string) => {
  if (id !== roomId) {
    const isRoomHost = sessionStorage.getItem('chetranj_host_room') === id;
    setCanPickColor(isRoomHost);
    const savedRoomSide = localStorage.getItem(`torcheg_room_color:${id}:${playerId}`);
    const savedSide = (savedRoomSide === 'w' || savedRoomSide === 'b') ? savedRoomSide : (localStorage.getItem('torcheg_preferred_color') === 'b' ? 'b' : 'w');
    const restoredSide = isRoomHost ? savedSide : (savedRoomSide === 'w' || savedRoomSide === 'b' ? savedRoomSide : null);
    colorRef.current = restoredSide;
    setColor(restoredSide);
    setGame(new Chess());
    setSharedStateValue(null);
    sharedStateRef.current = null;
    setMusicTrackValue('');
    musicTrackRef.current = '';
    setRoomMessages([]); setMusicQueue([]); setMusicPlaying(false); setMusicStartedAt(null);
    roomExperienceRef.current = { messages: [], queue: [], playing: false, startedAt: null };
    setOpponentConnected(false);
  }
  setRoomId(id);
  // In multiplayer mode we don't pre‑assign a color to the joining player.
  // The room owner will pick a colour and broadcast it; the newcomer will
  // receive the opposite via the realtime listeners.  For local (no
  // Supabase) we keep the old hotseat behaviour of giving the second player
  // black so the first player is always white.
  setStatus('waiting');
  if (!isSupabaseConfigured) {
      if (!color) setColor('b'); // second player on the same device
      setStatus('playing');
  }
};

  const pickColor = (c: 'w' | 'b') => {
    // In online rooms only the room creator chooses; the joiner receives the
    // opposite side from the creator's subscribed room channel.
    if (isSupabaseConfigured && !canPickColor) return;
    if (color !== null) return;

    colorRef.current = c;
    localStorage.setItem('torcheg_preferred_color', c);
    if (roomId) localStorage.setItem(`torcheg_room_color:${roomId}:${playerId}`, c);
    setColor(c);
    if (isSupabaseConfigured && roomId && channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'color_picked',
        payload: { playerId, color: c }
      });
    } else {
        // Local mode: if I pick white, the "opponent" is black. 
        // Actually for local hotseat, color doesn't matter as much, 
        // but let's just set it.
    }
  };

  const makeMove = useCallback((from: string, to: string, promotion: string = 'q') => {
    const gameCopy = new Chess(game.fen());
    try {
      const result = gameCopy.move({ from, to, promotion });
      if (result) {
        setGame(gameCopy);
        
        if (isSupabaseConfigured && roomId && channelRef.current) {
            channelRef.current.send({
                type: 'broadcast',
                event: 'move',
                payload: { fen: gameCopy.fen() }
            });
        }
        return true;
      }
    } catch (e) {
      return false;
    }
    return false;
  }, [game, roomId]);

  const resetGame = useCallback(() => {
    const newGame = new Chess();
    setGame(newGame);
    setRoomId(null);
    setColor('w'); colorRef.current = 'w';
    setOpponentConnected(false); setStatus('playing');
    sharedStateRef.current = null; setSharedStateValue(null);
    setRoomMessages([]); setMusicQueue([]); setMusicPlaying(false); setMusicStartedAt(null); setMusicTrackValue(''); musicTrackRef.current = '';
  }, []);

  const setSharedState = (state: any) => {
    sharedStateRef.current = state;
    setSharedStateValue(state);
    if (isSupabaseConfigured && roomId && channelRef.current) {
      channelRef.current.send({ type: 'broadcast', event: 'game_state', payload: { state } });
    }
  };
  const setMusicTrack = (track: string) => {
    musicTrackRef.current = track;
    setMusicTrackValue(track);
    if (isSupabaseConfigured && roomId && channelRef.current) {
      channelRef.current.send({ type: 'broadcast', event: 'music_track', payload: { track } });
    }
  };

  const sendRoomMessage = (text: string) => {
    const message = { id: uuidv4(), playerId, text: text.slice(0, 400), at: Date.now() };
    setRoomMessages(current => [...current.slice(-79), message]);
    if (roomId && isSupabaseConfigured && channelRef.current) channelRef.current.send({ type: 'broadcast', event: 'room_chat', payload: { message } });
  };
  const publishMusicState = (track: string, queue: string[], playing: boolean) => {
    const startedAt = playing ? Date.now() : null;
    setMusicTrackValue(track); musicTrackRef.current = track; setMusicQueue(queue); setMusicPlaying(playing); setMusicStartedAt(startedAt);
    roomExperienceRef.current = { ...roomExperienceRef.current, queue, playing, startedAt };
    if (roomId && isSupabaseConfigured && channelRef.current) channelRef.current.send({ type: 'broadcast', event: 'room_music_state', payload: { state: { track, queue, playing, startedAt } } });
  };
  const enqueueMusic = (track: string) => {
    const currentTrack = musicTrackRef.current;
    if (!currentTrack || !roomExperienceRef.current.playing) publishMusicState(track, roomExperienceRef.current.queue, true);
    else {
      const queue = [...roomExperienceRef.current.queue, track]; setMusicQueue(queue); roomExperienceRef.current = { ...roomExperienceRef.current, queue };
      if (roomId && isSupabaseConfigured && channelRef.current) channelRef.current.send({ type: 'broadcast', event: 'room_music_state', payload: { state: { track: currentTrack, queue, playing: true, startedAt: Date.now() } } });
    }
  };
  const skipMusic = () => { const [next, ...queue] = roomExperienceRef.current.queue; publishMusicState(next || '', queue, Boolean(next)); };
  const stopMusic = () => { if (musicTrackRef.current) publishMusicState(musicTrackRef.current, roomExperienceRef.current.queue, false); };
  const resumeMusic = () => { const [next, ...queue] = roomExperienceRef.current.queue; publishMusicState(musicTrackRef.current || next || '', musicTrackRef.current ? roomExperienceRef.current.queue : queue, Boolean(musicTrackRef.current || next)); };
  const clearRoomExperience = useCallback(() => {
    setRoomMessages([]); setMusicQueue([]); setMusicPlaying(false); setMusicStartedAt(null); setMusicTrackValue(''); musicTrackRef.current = '';
    roomExperienceRef.current = { messages: [], queue: [], playing: false, startedAt: null };
    if (roomId && isSupabaseConfigured && channelRef.current) channelRef.current.send({ type: 'broadcast', event: 'room_music_state', payload: { state: { track: '', queue: [], playing: false, startedAt: null } } });
  }, [roomId]);

  const value = {
    game,
    roomId,
    playerId,
    color,
    turn: game.turn(),
    status,
    winner: (game.isGameOver() ? (game.isDraw() ? 'draw' : (game.turn() === 'w' ? 'b' : 'w')) : null) as 'w' | 'b' | 'draw' | null,
    createRoom,
    joinRoom,
    pickColor,
    makeMove,
    resetGame,
    opponentConnected,
    roomPlayers,
    roomPlayerNames,
    canPickColor,
    multiplayerConfigured: isSupabaseConfigured,
    sharedState,
    setSharedState,
    musicTrack,
    setMusicTrack,
    roomMessages, musicQueue, musicPlaying, musicStartedAt, sendRoomMessage, enqueueMusic, skipMusic, stopMusic, resumeMusic, clearRoomExperience,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used within GameProvider");
  return context;
};
