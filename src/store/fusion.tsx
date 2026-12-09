'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { sb } from '@/lib/supabase';
import { useAuth } from '@/store/auth';
import { usePlayer, Snap, SnapOut } from '@/store/player';

export interface Peer{ id:string; u:string; t:number }
export interface Invite{ from:string; fromName:string; room:string }
type Msg =
  | { k:'state'; from:string; to?:string; hb?:boolean; snap:Snap }
  | { k:'hello'; from:string }
  | { k:'ping'; from:string; t0:number }
  | { k:'pong'; from:string; to:string; t0:number; t1:number };
interface F{ room:string|null; peers:Peer[]; hostId:string|null; isHost:boolean; status:'idle'|'connecting'|'live'|'error'; online:Set<string>; invite:Invite|null; tick:number;
  join(code:string):void; leave():void; resync():void; dismissInvite():void; sendInvite(toId:string,room:string):Promise<void>; notify(toId:string):void }
const Ctx=createContext<F|null>(null);
export const useFusion=()=>{ const c=useContext(Ctx); if(!c) throw new Error('FusionProvider missing'); return c; };
export const normRoom=(c:string)=>c.trim().toUpperCase().replace(/\s+/g,'');

/**
 * Fusion sync model
 * - One Realtime channel per room (broadcast + presence). The host is the member who joined first; if they leave, the next one takes over.
 * - Anyone can play/pause/seek/skip: the action is sent as a full snapshot {track, playing, pos, at}. Everyone applies it.
 * - `at` is stamped on the host's clock. Each member measures their offset to the host with ping/pong, so lag and clock differences are cancelled out.
 * - The host sends a heartbeat every 4s; anyone drifting more than 0.9s is nudged back.
 * - A new member sends `hello`; the host replies with the current snapshot.
 */
export function FusionProvider({children}:{children:ReactNode}){
  const {user}=useAuth(); const p=usePlayer(); const live=useRef(p); live.current=p;
  const uid=sb&&user&&!user.id.startsWith('demo-')?user.id:null; const name=user?.username??'';
  const [room,setRoom]=useState<string|null>(null), [peers,setPeers]=useState<Peer[]>([]), [status,setStatus]=useState<F['status']>('idle');
  const [online,setOnline]=useState<Set<string>>(new Set()), [invite,setInvite]=useState<Invite|null>(null), [tick,setTick]=useState(0);
  const skew=useRef(0), hostRef=useRef<string|null>(null), sendRef=useRef<(m:Record<string,unknown>)=>void>(()=>{});
  const host=[...peers].sort((a,b)=>a.t-b.t||a.id.localeCompare(b.id))[0]; hostRef.current=host?.id??null; const isHost=!!uid&&host?.id===uid;

  useEffect(()=>{
    if(!room||!sb||!uid) return;
    const client=sb; let alive=true; const joined=Date.now(); skew.current=0; setStatus('connecting');
    const c:RealtimeChannel=client.channel('fusion:'+room,{config:{broadcast:{self:false},presence:{key:uid}}});
    const refNow=()=>Date.now()+skew.current;
    const send=(m:Record<string,unknown>)=>{ void c.send({type:'broadcast',event:'m',payload:{...m,from:uid}}); }; sendRef.current=send;
    const snap=():Snap=>{ const a=live.current; return {track:a.track,playing:a.playing,pos:a.pos,started:a.started,at:refNow()}; };
    const expected=(s:Snap)=>s.pos+(s.playing?Math.max(0,(refNow()-s.at)/1000):0);
    c.on('broadcast',{event:'m'},({payload})=>{
      const m=payload as Msg; const to=(m as {to?:string}).to; if(m.from===uid||(to&&to!==uid)) return; const a=live.current;
      if(m.k==='state'){ const s=m.snap; if(!s.started) return; const pos=expected(s);
        if(m.hb&&a.started&&s.track.id===a.track.id&&a.playing===s.playing&&Math.abs(a.pos-pos)<=0.9) return;
        a.syncTo({track:s.track,playing:s.playing,pos}); }
      else if(m.k==='hello'){ if(hostRef.current===uid) send({k:'state',to:m.from,snap:snap()}); }
      else if(m.k==='ping'){ if(hostRef.current===uid) send({k:'pong',to:m.from,t0:m.t0,t1:refNow()}); }
      else if(m.k==='pong'){ const t3=Date.now(); skew.current=m.t1+(t3-m.t0)/2-t3; }
    });
    c.on('presence',{event:'sync'},()=>{ const st=c.presenceState() as unknown as Record<string,Peer[]>; setPeers(Object.values(st).map(v=>v[0]).filter(Boolean)); });
    c.subscribe(async s=>{ if(!alive) return;
      if(s==='SUBSCRIBED'){ await c.track({id:uid,u:name,t:joined}); if(!alive) return; setStatus('live'); send({k:'ping',t0:Date.now()}); send({k:'hello'}); }
      else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT') setStatus('error'); });
    // local actions -> everyone (coalesced to avoid flooding while scrubbing)
    let latest:Snap|null=null, timer:ReturnType<typeof setTimeout>|null=null;
    live.current.bindSync((o:SnapOut)=>{ latest={...o,at:refNow()}; if(timer) return; timer=setTimeout(()=>{ timer=null; if(latest) send({k:'state',snap:latest}); },150); });
    const hb=setInterval(()=>{ const a=live.current; if(hostRef.current===uid&&a.playing&&a.started) send({k:'state',hb:true,snap:snap()}); },4000);
    return ()=>{ alive=false; clearInterval(hb); if(timer) clearTimeout(timer); live.current.bindSync(null); live.current.setFollower(false); client.removeChannel(c); sendRef.current=()=>{}; setPeers([]); setStatus('idle'); };
  },[room,uid,name]);
  useEffect(()=>{ live.current.setFollower(!!room&&!isHost); },[room,isHost]);

  // who is online + personal inbox (invites, new connection requests)
  useEffect(()=>{
    if(!sb||!uid) return; const client=sb;
    const lobby=client.channel('lobby',{config:{presence:{key:uid}}});
    lobby.on('presence',{event:'sync'},()=>setOnline(new Set(Object.keys(lobby.presenceState())))).subscribe(async s=>{ if(s==='SUBSCRIBED') await lobby.track({u:name}); });
    const inbox=client.channel('inbox:'+uid).on('broadcast',{event:'invite'},({payload})=>setInvite(payload as Invite)).on('broadcast',{event:'ping'},()=>setTick(t=>t+1)).subscribe();
    return ()=>{ client.removeChannel(lobby); client.removeChannel(inbox); };
  },[uid,name]);

  const sendInbox=useCallback(async(toId:string,event:string,payload:Record<string,unknown>)=>{
    if(!sb) return; const client=sb; const c=client.channel('inbox:'+toId);
    await new Promise<void>(res=>{ const done=()=>{ client.removeChannel(c); res(); }; const to=setTimeout(done,4000);
      c.subscribe(async s=>{ if(s==='SUBSCRIBED'){ await c.send({type:'broadcast',event,payload}); clearTimeout(to); setTimeout(done,200); } }); });
  },[]);

  const api:F={ room,peers,hostId:host?.id??null,isHost,status,online,invite,tick,
    join:code=>{ const r=normRoom(code); if(r) setRoom(r); }, leave:()=>setRoom(null),
    resync:()=>{ const a=live.current; if(a.started) sendRef.current({k:'state',snap:{track:a.track,playing:a.playing,pos:a.pos,started:true,at:Date.now()+skew.current}}); },
    dismissInvite:()=>setInvite(null),
    sendInvite:async(toId,r)=>{ await sendInbox(toId,'invite',{from:uid,fromName:name,room:r}); },
    notify:toId=>{ void sendInbox(toId,'ping',{}); } };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
