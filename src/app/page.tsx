'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { PlayerProvider, usePlayer } from '@/store/player';
import { FusionProvider } from '@/store/fusion';
import { useAuth } from '@/store/auth';
import { Nav, Tab } from '@/components/Nav';
import { Home, Explore } from '@/components/Feed';
import { Library } from '@/components/Library';
import { Fusion, FusionChip, InviteBanner } from '@/components/Fusion';
import { Profile } from '@/components/Profile';
import { MiniPlayer, FullPlayer } from '@/components/Player';
function Shell(){
  const [tab,setTab]=useState<Tab>('home'); const {track}=usePlayer(); const {user,loading}=useAuth(); const r=useRouter(); const view=useRef<HTMLDivElement>(null);
  useEffect(()=>{ if(!loading&&!user) r.replace('/auth'); },[loading,user,r]);
  useEffect(()=>{ if(view.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(view.current,{opacity:0,y:14},{opacity:1,y:0,duration:.55,ease:'power3.out',clearProps:'transform,opacity'}); window.scrollTo(0,0); },[tab,user]);
  if(loading||!user) return <main className="boot"><h1 className="hero">Cadence</h1></main>;
  return <main style={{['--h' as string]:track.hue}}>
    <div ref={view}>{tab==='home'?<Home setTab={setTab}/>:tab==='explore'?<Explore/>:tab==='fusion'?<Fusion/>:tab==='library'?<Library/>:<Profile/>}</div>
    <FusionChip setTab={setTab}/><MiniPlayer/><Nav tab={tab} setTab={setTab}/><FullPlayer/><InviteBanner setTab={setTab}/></main>;
}
export default function Page(){ return <PlayerProvider><FusionProvider><Shell/></FusionProvider></PlayerProvider>; }
