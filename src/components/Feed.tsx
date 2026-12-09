'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Play, RotateCw } from 'lucide-react';
import { Track } from '@/types';
import { searchTracks, pushRecent, getRecent } from '@/services/itunes';
import { usePlayer } from '@/store/player';
import { useAuth } from '@/store/auth';
import { Tab } from './Nav';
const GENRES:Record<string,string>={All:'top hits',Pop:'pop hits','Hip-Hop':'hip hop hits',Rock:'rock classics',Electronic:'electronic dance',Chill:'lofi chill'};
const rm=()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const pop=(el:Element|null)=>{ if(el&&!rm()) gsap.fromTo(el,{scale:.88},{scale:1,duration:.9,ease:'elastic.out(1,0.4)'}); };

function Card({list,i,wide}:{list:Track[];i:number;wide?:boolean}){
  const p=usePlayer(); const t=list[i]; const on=p.track.id===t.id&&p.playing;
  return <button className={`card ${wide?'wide':''}`} style={{['--h' as string]:t.hue}} onClick={()=>{p.playList(list,i);pushRecent(t);}}>
    <img src={t.art} alt="" loading="lazy"/><span className="glow"/><span className="badge glass">{on?`${Math.round((p.pos/p.dur)*100)}%`:'30s'}</span>
    <span className="meta"><b>{t.title}</b><small>{t.artist}</small></span>
    <span className="pill glass"><Play size={13} fill="currentColor"/><i className="mini-bar"><i style={{width:on?`${(p.pos/p.dur)*100}%`:'0%'}}/></i><small>0:30</small></span></button>;
}
export function Row({list,i,n}:{list:Track[];i:number;n?:number}){
  const p=usePlayer(); const t=list[i];
  return <button className="trow" onClick={()=>{p.playList(list,i);pushRecent(t);}}>
    {n!==undefined&&<span className="num">{String(n).padStart(2,'0')}</span>}<img src={t.art} alt="" loading="lazy"/>
    <span className="meta"><b>{t.title}</b><small>{t.artist}</small></span><small>0:30</small></button>;
}
function Ring({list,title}:{list:Track[];title:string}){
  const p=usePlayer(); const [off,setOff]=useState(0); const box=useRef<HTMLDivElement>(null);
  const pick=Array.from({length:5},(_,k)=>list[(off*5+k)%list.length]);
  return <section className="ringwrap"><h2 className="mega sm">{title}</h2>
    <div className="ring glass" ref={box}>
      {pick.map((t,k)=>{ const a=(-90+72*k)*Math.PI/180; return <button key={t.id+k} className="disc-btn" aria-label={t.title}
        style={{left:`${50+36*Math.cos(a)}%`,top:`${50+36*Math.sin(a)}%`}} onClick={()=>{p.playList(pick,k);pushRecent(t);}}><img src={t.art} alt=""/></button>; })}
      <button className="spin" aria-label="Shuffle picks" onClick={()=>{ if(!rm()&&box.current) gsap.fromTo(box.current,{rotate:0},{rotate:360,duration:1.1,ease:'elastic.out(1,0.7)'}); setOff(o=>o+1); }}><RotateCw/></button>
    </div><small className="muted center">Tap the arrow to spin a new five</small></section>;
}
const greet=()=>{ const h=new Date().getHours(); return h<5?'Late night':h<12?'Good morning':h<18?'Good afternoon':'Good evening'; };
export function Home({setTab}:{setTab:(t:Tab)=>void}){
  const {user}=useAuth(); const p=usePlayer(); const [g,setG]=useState('All'); const [list,setList]=useState<Track[]>([]); const [recent,setRecent]=useState<Track[]>([]); const [busy,setBusy]=useState(true); const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{ setRecent(getRecent()); },[]);
  useEffect(()=>{ let ok=true; setBusy(true); searchTracks(GENRES[g],30).then(r=>{ if(ok){setList(r);setBusy(false);} }); return()=>{ok=false;}; },[g]);
  useEffect(()=>{ const els=root.current?.querySelectorAll('.card,.trow,.feat'); if(!els||els.length===0||rm()) return;
    gsap.fromTo(els,{y:22,opacity:0},{y:0,opacity:1,stagger:.04,duration:.9,ease:'expo.out',clearProps:'transform,opacity'}); },[list]);
  const f=list[0];
  return <div ref={root} className="page home">
    <header className="top"><small>{greet()}, {user?.username}</small><button className="avatar glass" onClick={()=>setTab('profile')}>{user?.username[0]?.toUpperCase()}</button></header>
    <h1 className="mega">CADENCE</h1><div className="sub"><small>Music streaming</small><small>2026</small></div>
    <div className="chips">{Object.keys(GENRES).map(k=><button key={k} className={`glass ${g===k?'on':''}`} onClick={e=>{const el=e.currentTarget; setG(k); pop(el);}}>{k}</button>)}</div>
    {f&&<button className="feat" onClick={()=>{p.playList(list,0);pushRecent(f);}}><span className="vinyl big-v"><i/></span><img src={f.art} alt="" style={{boxShadow:`0 30px 70px hsl(${f.hue} 90% 50%/.45)`}}/><span className="cap"><b>{f.title}</b><small>{f.artist}</small></span></button>}
    {list.length>=6&&<><h2>Listen now</h2><div className="rail">{list.slice(1,7).map((_,i)=><Card key={list[i+1].id} list={list} i={i+1} wide/>)}</div>
    <h2>Popular</h2>{list.slice(7,12).map((_,k)=><Row key={list[k+7].id} list={list} i={k+7} n={k+1}/>)}
    <Ring list={list.slice(12).length>=5?list.slice(12):list} title={g==='All'?'Hits':g}/>
    {recent.length>0&&<><h2>Continue listening</h2><div className="rail">{recent.map((_,i)=><Card key={recent[i].id} list={recent} i={i} wide/>)}</div></>}
    <h2>More to discover</h2><div className="grid">{list.slice(12,24).map((_,k)=><Card key={list[k+12].id} list={list} i={k+12}/>)}</div></>}
    {!busy&&list.length===0&&<p className="muted">Couldn’t load music. Check your connection and restart the dev server so /api/search is picked up.</p>}
    {busy&&list.length===0&&<div className="rail">{[0,1,2].map(i=><div key={i} className="card wide skel"/>)}</div>}
  </div>;
}
const BROWSE=['Pop','Hip-Hop','Rock','Electronic','Lofi','Jazz','R&B','Indie','Latin','K-Pop','Classical','Country'];
export function Explore(){
  const [q,setQ]=useState(''); const [res,setRes]=useState<Track[]>([]); const [busy,setBusy]=useState(false); const [recent,setRecent]=useState<Track[]>([]);
  useEffect(()=>{ setRecent(getRecent()); },[]);
  useEffect(()=>{ if(q.trim().length<2){setRes([]);setBusy(false);return;} setBusy(true); let ok=true; const t=setTimeout(()=>searchTracks(q,25).then(r=>{ if(ok){setRes(r);setBusy(false);} }),400); return()=>{ok=false;clearTimeout(t);}; },[q]);
  const idle=q.trim().length<2;
  return <div className="page"><h1 className="mega sm">Explore</h1>
    <div className="inline"><input className="glass search" placeholder="Songs, artists, albums" value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button className="glass pillbtn" onClick={()=>setQ('')}>Clear</button>}</div>
    {idle?<><h2>Browse all</h2><div className="grid">{BROWSE.map((g,i)=><button key={g} className="tile" style={{background:`hsl(${i*31+10} 62% 52%)`,color:'#fff'}} onClick={()=>setQ(g+' hits')}>{g}</button>)}</div>
      {recent.length>0&&<><h2>Recently played</h2>{recent.map((_,i)=><Row key={recent[i].id} list={recent} i={i}/>)}</>}</>
    :<>{busy&&<p className="muted">Searching…</p>}{!busy&&res.length===0&&<p className="muted">No results for “{q}”. Try another spelling.</p>}{res.map((_,i)=><Row key={res[i].id} list={res} i={i}/>)}</>}</div>;
}
