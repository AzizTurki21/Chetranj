import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Circle, Gamepad2, UserPlus, X } from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { useGame } from '../lib/gameContext';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { useOnlinePlayers } from '../lib/friendsContext';
import { useLanguage } from '../lib/language';

type Friendship = { id: string; requester_id: string; recipient_id: string; status: 'pending' | 'accepted'; };
type Invite = { id: string; inviter_id: string; invitee_id: string; room_id: string; game: string; target_score: number; status: string; };
type Profile = { user_id: string; username: string; };

export const Friends: React.FC = () => {
  const { user } = useAuth();
  const { createRoom } = useGame();
  const online = useOnlinePlayers();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [username, setUsername] = useState('');
  const [game, setGame] = useState('chkobba');
  const [targetScore, setTargetScore] = useState<11 | 21>(11);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return;
    const client = requireSupabase();
    const [friendResult, inviteResult] = await Promise.all([
      client.from('torcheg_friendships').select('id,requester_id,recipient_id,status').or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`),
      client.from('torcheg_game_invites').select('id,inviter_id,invitee_id,room_id,game,target_score,status').or(`inviter_id.eq.${user.id},invitee_id.eq.${user.id}`).eq('status', 'pending'),
    ]);
    if (friendResult.error) throw friendResult.error;
    if (inviteResult.error) throw inviteResult.error;
    const friendRows = (friendResult.data || []) as Friendship[];
    const inviteRows = (inviteResult.data || []) as Invite[];
    setFriendships(friendRows); setInvites(inviteRows);
    const ids = [...new Set([...friendRows.flatMap(row => [row.requester_id, row.recipient_id]), ...inviteRows.flatMap(row => [row.inviter_id, row.invitee_id])])].filter(id => id !== user.id);
    if (ids.length) {
      const { data, error: profileError } = await client.from('torcheg_profiles').select('user_id,username').in('user_id', ids);
      if (profileError) throw profileError;
      setProfiles(Object.fromEntries(((data || []) as Profile[]).map(row => [row.user_id, row.username])));
    } else setProfiles({});
  }, [user?.id]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    const run = async () => {
      try {
        const client = requireSupabase();
        const savedName = String(user.user_metadata?.username || user.user_metadata?.full_name || user.email?.split('@')[0] || '').trim();
        if (savedName) await client.from('torcheg_profiles').upsert({ user_id: user.id, username: savedName, username_lower: savedName.toLowerCase() }, { onConflict: 'user_id' });
        await load();
      } catch (e) { setError(e instanceof Error ? e.message : t('friendsLoadFailed')); }
    };
    void run();
    const timer = window.setInterval(() => { void load().catch(e => setError(e.message)); }, 5000);
    return () => window.clearInterval(timer);
  }, [user?.id, load, t]);

  const onlineIds = useMemo(() => new Set(online.map(player => player.userId)), [online]);
  const accepted = friendships.filter(row => row.status === 'accepted');
  const incoming = friendships.filter(row => row.status === 'pending' && row.recipient_id === user?.id);
  const outgoing = friendships.filter(row => row.status === 'pending' && row.requester_id === user?.id);
  const friends = accepted.map(row => ({ row, id: row.requester_id === user?.id ? row.recipient_id : row.requester_id })).sort((a,b) => Number(onlineIds.has(b.id))-Number(onlineIds.has(a.id)) || (profiles[a.id] || '').localeCompare(profiles[b.id] || ''));
  const onlineFriends = friends.filter(friend => onlineIds.has(friend.id));
  const offlineFriends = friends.filter(friend => !onlineIds.has(friend.id));

  const run = async (action: () => Promise<void>) => { setBusy(true); setError(''); setNotice(''); try { await action(); await load(); } catch (e) { setError(e instanceof Error ? e.message : t('friendsActionFailed')); } finally { setBusy(false); } };
  const addFriend = () => run(async () => {
    if (!username.trim()) throw new Error(t('enterUsername'));
    const client = requireSupabase();
    const { data: target, error: lookupError } = await client.from('torcheg_profiles').select('user_id,username').eq('username_lower', username.trim().toLowerCase()).maybeSingle();
    if (lookupError) throw lookupError;
    if (!target) throw new Error(t('playerNotFound'));
    if (target.user_id === user?.id) throw new Error(t('cannotAddSelf'));
    const exists = friendships.some(row => row.requester_id === target.user_id && row.recipient_id === user?.id || row.requester_id === user?.id && row.recipient_id === target.user_id);
    if (exists) throw new Error(t('friendRequestExists'));
    const { error: insertError } = await client.from('torcheg_friendships').insert({ requester_id: user?.id, recipient_id: target.user_id, status: 'pending' });
    if (insertError) throw insertError;
    setUsername(''); setNotice(t('friendRequestSent'));
  });
  const respond = (row: Friendship, accept: boolean) => run(async () => {
    const client = requireSupabase();
    const { error: result } = accept
      ? await client.from('torcheg_friendships').update({ status: 'accepted' }).eq('id', row.id).eq('recipient_id', user?.id)
      : await client.from('torcheg_friendships').delete().eq('id', row.id).eq('recipient_id', user?.id);
    if (result) throw result;
  });
  const startInvite = (friendId: string) => run(async () => {
    const roomId = await createRoom();
    const { error: inviteError } = await requireSupabase().from('torcheg_game_invites').insert({ inviter_id: user?.id, invitee_id: friendId, room_id: roomId, game, target_score: game === 'chkobba' ? targetScore : 11, status: 'pending' });
    if (inviteError) throw inviteError;
    navigate(game === 'chess' ? `/room/${roomId}/color` : `/room/${roomId}/${game}${game === 'chkobba' ? '?target=11' : ''}`);
  });
  const acceptInvite = (invite: Invite) => run(async () => {
    const { error: updateError } = await requireSupabase().from('torcheg_game_invites').update({ status: 'accepted' }).eq('id', invite.id).eq('invitee_id', user?.id);
    if (updateError) throw updateError;
    navigate(invite.game === 'chess' ? `/room/${invite.room_id}/color` : `/room/${invite.room_id}/${invite.game}${invite.game === 'chkobba' ? `?target=${invite.target_score}` : ''}`);
  });

  return <main className="mx-auto w-full max-w-5xl pb-24 text-[#f4ead8]"><header className="mb-6 flex items-center justify-between border-b border-[#e5c99c]/10 pb-4"><div><p className="text-[10px] uppercase tracking-[.2em] text-[#c3915e]">Torcheg</p><h1 className="font-serif text-4xl">{t('friendsTitle')}</h1></div><Link to="/settings" className="text-sm text-[#d3a66b]">{t('settings')}</Link></header>
    <p className="mb-5 text-sm text-[#b8a48c]">{t('presenceStatus')}: {online.find(p => p.userId === user?.id)?.status === 'playing' ? t('playingGame') : t('idleCafe')}</p>
    <form onSubmit={e => { e.preventDefault(); void addFriend(); }} className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#211811]/75 p-4"><input value={username} onChange={e => setUsername(e.target.value)} placeholder={t('searchUsername')} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-[#d3a66b]"/><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#c78348] px-4 py-3 text-sm font-semibold text-[#24160f] disabled:opacity-50"><UserPlus size={16}/>{t('sendFriendRequest')}</button></form>
    {(!user?.user_metadata?.username) && <div className="mt-3 rounded-xl border border-[#d6aa76]/15 p-4 text-sm text-[#c8b49a]">{t('usernameRequired')} <Link to="/settings" className="text-[#d3a66b]">{t('settings')}</Link></div>}
    {error && <p role="alert" className="mt-3 text-sm text-[#e09d83]">{error}</p>}{notice && <p role="status" className="mt-3 text-sm text-[#b8c88c]">{notice}</p>}
    {!!incoming.length && <section className="mt-6"><h2 className="mb-3 font-serif text-2xl">{t('incomingRequests')}</h2>{incoming.map(row => <div key={row.id} className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-[#211811]/70 p-4"><span>{profiles[row.requester_id] || t('torchegPlayer')}</span><div className="flex gap-2"><button onClick={() => void respond(row,true)} className="rounded-lg bg-[#c78348] p-2 text-[#24160f]" aria-label={t('accept')}><Check size={17}/></button><button onClick={() => void respond(row,false)} className="rounded-lg border border-white/10 p-2" aria-label={t('decline')}><X size={17}/></button></div></div>)}</section>}
    {!!invites.filter(invite => invite.invitee_id === user?.id).length && <section className="mt-6"><h2 className="mb-3 font-serif text-2xl">{t('gameInvites')}</h2>{invites.filter(invite => invite.invitee_id === user?.id).map(invite => <div key={invite.id} className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-[#211811]/70 p-4"><span>{profiles[invite.inviter_id] || t('torchegPlayer')} · {invite.game}</span><button onClick={() => void acceptInvite(invite)} className="rounded-lg bg-[#c78348] px-3 py-2 text-sm font-semibold text-[#24160f]">{t('join')}</button></div>)}</section>}
    <section className="mt-7"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-serif text-2xl">{t('friendsTitle')}</h2><div className="flex flex-wrap gap-2"><select value={game} onChange={e => setGame(e.target.value)} className="rounded-lg border border-white/10 bg-[#211811] px-3 py-2 text-sm"><option value="chkobba">Chkobba</option><option value="chess">Chess</option><option value="dama">Dama</option><option value="rami">Rami</option><option value="ludo">Ludo</option></select>{game === 'chkobba' && <select aria-label={t('chooseMatchLength')} value={targetScore} onChange={e => setTargetScore(Number(e.target.value) as 11 | 21)} className="rounded-lg border border-white/10 bg-[#211811] px-3 py-2 text-sm"><option value={11}>11 {t('pointsToWin')}</option><option value={21}>21 {t('pointsToWin')}</option></select>}</div></div>{game === 'chkobba' && <p className="mb-4 -mt-1 text-xs text-[#9f8c76]">{t('chkobbaTargetHint')}</p>}{friends.length ? <><h3 className="mb-2 mt-4 text-xs uppercase tracking-[.15em] text-[#c3915e]">{t('onlineCategory')} · {onlineFriends.length}</h3>{onlineFriends.map(({id,row}) => { const player=online.find(p => p.userId===id); return <article key={row.id} className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#211811]/70 p-4"><div className="flex items-center gap-3"><Circle size={10} fill="#8bb27b" className="text-[#8bb27b]"/><div><div>{profiles[id] || t('torchegPlayer')}</div><div className="text-xs text-[#9f8c76]">{player?.status === 'playing' ? t('playingGame') : t('idleCafe')}</div></div></div><button onClick={() => void startInvite(id)} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-[#d3a66b]/25 px-3 py-2 text-xs text-[#e0ae74] disabled:opacity-50"><Gamepad2 size={14}/>{t('inviteToGame')}</button></article>; })}<h3 className="mb-2 mt-5 text-xs uppercase tracking-[.15em] text-[#9f8c76]">{t('offlineCategory')} · {offlineFriends.length}</h3>{offlineFriends.map(({id,row}) => <article key={row.id} className="mb-2 flex items-center gap-3 rounded-xl border border-white/10 bg-[#211811]/70 p-4"><Circle size={10} fill="#74695b" className="text-[#74695b]"/><div><div>{profiles[id] || t('torchegPlayer')}</div><div className="text-xs text-[#9f8c76]">{t('offline')}</div></div></article>)}</> : <p className="rounded-xl border border-white/10 p-5 text-sm text-[#9f8c76]">{t('noFriendsYet')}</p>}</section>
    {!!outgoing.length && <p className="mt-5 text-xs text-[#9f8c76]">{t('sentRequests')}: {outgoing.length}</p>}
  </main>;
};
