'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { Repeat, Track } from '@/types';
import { CATALOG } from '@/services/catalog';
import { useAuth } from '@/store/auth';
import { searchTracks } from '@/services/itunes';
import { mockRecommender } from '@/services/recommendation';
import * as MS from '@/services/mediaSession';

interface Api {
  queue:Track[]; index:number; track:Track; playing:boolean; pos:number; dur:number;
  shuffle:boolean; repeat:Repeat; volume:number; liked:Set<string>; full:boolean; status:string;
  playTrack(t:Track):void; toggle():void; next():void; prev():void; seek(s:number):void;
  setShuffle(b:boolean):void; cycleRepeat():void; setVolume(v:number):void; like(t:Track):void; likedList:Track[];
  syncTo(m:{track:Track;playing:boolean;pos:number}):void; bindSync(fn:((s:SnapOut)=>void)|null):void; setFollower(b:boolean):void;
  playList(l:Track[],i:number):void; started:boolean; setFull(b:boolean):void; removeFromQueue(i:number):void; addToQueue(t:Track):void; moveInQueue(i:number,d:number):void;
}
export interface SnapOut{ track:Track; playing:boolean; pos:number; started:boolean }
export type Snap=SnapOut&{at:number};
const Ctx = createContext<Api|null>(null);
export const usePlayer = () => { const c = useContext(Ctx); if(!c) throw new Error('PlayerProvider missing'); return c; };

export function PlayerProvider({children}:{children:ReactNode}){
  const au = useRef<HTMLAudioElement|null>(null);
  const [queue,setQueue]=useState<Track[]>(CATALOG);
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [pos,setPos]=useState(0);
  const [dur,setDur]=useState(CATALOG[0].duration);
  const [shuffle,setShuffle]=useState(false);
  const [repeat,setRepeat]=useState<Repeat>('off');
  const [volume,setVol]=useState(0.8);
  const [likedList,setLikedList]=useState<Track[]>([]); const liked=useMemo(()=>new Set(likedList.map(x=>x.id)),[likedList]);
  const auto=useRef(true); auto.current=useAuth().settings.autoplay;
  useEffect(()=>{ try{ setLikedList(JSON.parse(localStorage.getItem('cad-liked')||'[]')); }catch{} },[]);
  const [full,setFull]=useState(false);
  const [started,setStarted]=useState(false);
  const [status,setStatus]=useState('Idle — tap play (browsers need a user gesture).');
  const sim = useRef(false);
  const track = queue[index] ?? CATALOG[0];
  const s = useRef({queue,index,shuffle,repeat,playing,pos,dur});
  s.current = {queue,index,shuffle,repeat,playing,pos,dur};
  const emitRef=useRef<((o:SnapOut)=>void)|null>(null); const muted=useRef(false); const follower=useRef(false);
  const emit=useCallback((over:Partial<SnapOut>)=>{ if(muted.current||!emitRef.current) return; const c=s.current; emitRef.current({track:c.queue[c.index],playing:c.playing,pos:c.pos,started:true,...over}); },[]);

  const go = useCallback((i:number,autoplay=true)=>{
    const q=s.current.queue; const n=(i+q.length)%q.length;
    setIndex(n); setPos(0); setStarted(true); sim.current=false;
    const a=au.current; if(!a) return;
    a.src=q[n].src; setDur(q[n].duration);
    if(autoplay) a.play().then(()=>setStatus('Playing via <audio> + Media Session.')).catch(()=>{sim.current=true;setPlaying(true);setStatus('Audio blocked/unavailable — simulated playback.');});
    mockRecommender.recordInteractionEvent({trackId:q[n].id,kind:'play',at:Date.now()}); emit({track:q[n],playing:autoplay,pos:0});
  },[]);
  const more = useCallback(async()=>{ const q=s.current.queue; const cur=q[s.current.index]; const r=(await searchTracks(cur.artist,20)).filter(t=>!q.some(x=>x.id===t.id)); if(!r.length){ setPlaying(false); return; } const nq=[...q,...r]; s.current.queue=nq; setQueue(nq); go(q.length); },[go]);
  const moreRef=useRef<(()=>void)|undefined>(undefined); moreRef.current=more;
  const syncTo = useCallback((m:{track:Track;playing:boolean;pos:number})=>{
    muted.current=true;
    try{
      const q=s.current.queue; let i=q.findIndex(x=>x.id===m.track.id);
      if(i<0){ const nq=[...q,m.track]; s.current.queue=nq; setQueue(nq); i=nq.length-1; }
      setStarted(true); sim.current=false;
      if(q[s.current.index]?.id!==m.track.id) go(i,false);
      const a=au.current; if(a){ try{ a.currentTime=Math.max(0,m.pos); }catch{} }
      setPos(m.pos); MS.setPos(s.current.dur,m.pos);
      if(m.playing){ setPlaying(true); a?.play().catch(()=>{ setPlaying(false); setStatus('Your browser blocked autoplay. Tap play to join the session.'); }); }
      else { a?.pause(); setPlaying(false); }
    } finally { muted.current=false; }
  },[go]);
  const next = useCallback(()=>{ const {queue:q,index:i,shuffle:sh}=s.current; go(sh? Math.floor(Math.random()*q.length) : i+1); },[go]);
  const prev = useCallback(()=>{ if(s.current.pos>3){ seek(0); } else go(s.current.index-1); // eslint-disable-next-line
  },[go]);
  const seek = useCallback((t:number)=>{ const a=au.current; if(a&&!sim.current) a.currentTime=t; setPos(t); MS.setPos(s.current.dur,t); emit({pos:t}); },[]);
  const toggle = useCallback(()=>{ const a=au.current; if(!a) return;
    emit({playing:!s.current.playing}); if(s.current.playing){ a.pause(); setPlaying(false); }
    else { a.play().catch(()=>{sim.current=true;}); setPlaying(true); } },[]);

  useEffect(()=>{
    const a=new Audio(); a.preload='metadata'; a.src=CATALOG[0].src; a.volume=0.8; au.current=a;
    a.onplay=()=>setPlaying(true); a.onpause=()=>setPlaying(false);
    a.ontimeupdate=()=>setPos(a.currentTime);
    a.onloadedmetadata=()=>isFinite(a.duration)&&setDur(a.duration);
    a.onerror=()=>{sim.current=true;setStatus('Source failed — simulated playback.');};
    a.onended=()=>{ if(follower.current){ setPlaying(false); return; } const {repeat:r,index:i,queue:q}=s.current;
      if(r==='one'){a.currentTime=0;a.play();} else if(r==='off'&&i===q.length-1){ if(auto.current&&moreRef.current) moreRef.current(); else setPlaying(false); } else next(); };
    const tick=setInterval(()=>{ if(sim.current&&s.current.playing){ const p=s.current.pos+1; if(p>=s.current.dur) next(); else setPos(p);} },1000);
    MS.bind({ play:()=>{ if(!s.current.playing) toggle(); }, pause:()=>{ if(s.current.playing) toggle(); },
      prev:()=>prev(), next:()=>next(), seekTo:t=>seek(t), seekBy:d=>seek(Math.max(0,s.current.pos+d)) });
    return ()=>{ clearInterval(tick); a.pause(); };
  },[next,prev,seek,toggle]);

  useEffect(()=>{ MS.setMeta(track); },[track]);
  useEffect(()=>{ MS.setState(playing); MS.setPos(dur,pos); },[playing,track,dur]); // position re-synced on seek/track/play
  useEffect(()=>{ if(au.current) au.current.volume=volume; },[volume]);

  const api:Api = useMemo(()=>({
    queue,index,track,playing,pos,dur,shuffle,repeat,volume,liked,full,status,
    started, playList:(l,i)=>{ s.current.queue=l; setQueue(l); go(i); },
    playTrack:t=>{ const i=queue.findIndex(x=>x.id===t.id); if(i>=0) go(i); else { setQueue(q=>[...q,t]); setTimeout(()=>go(s.current.queue.length-1),0);} },
    toggle,next,prev,seek,setShuffle,setVolume:setVol,setFull, syncTo, bindSync:fn=>{ emitRef.current=fn; }, setFollower:b=>{ follower.current=b; },
    cycleRepeat:()=>setRepeat(r=>r==='off'?'all':r==='all'?'one':'off'),
    like:t=>setLikedList(l=>{ const n=l.some(x=>x.id===t.id)?l.filter(x=>x.id!==t.id):[t,...l]; try{ localStorage.setItem('cad-liked',JSON.stringify(n)); }catch{} return n; }), likedList,
    removeFromQueue:i=>{ if(queue.length>1){ setQueue(q=>q.filter((_,k)=>k!==i)); if(i<index) setIndex(index-1);} },
    addToQueue:t=>setQueue(q=>[...q,t]),
    moveInQueue:(i,d)=>setQueue(q=>{const n=[...q],j=i+d; if(j<0||j>=n.length) return q; [n[i],n[j]]=[n[j],n[i]]; return n;}),
  }),[queue,index,track,playing,pos,dur,shuffle,repeat,volume,liked,full,status,started,go,toggle,next,prev,seek]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
