'use client';
import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Home, Search, Library, Users, User } from 'lucide-react';
export type Tab='home'|'explore'|'fusion'|'library'|'profile';
const TABS=[{id:'home' as Tab,Icon:Home},{id:'explore' as Tab,Icon:Search},{id:'fusion' as Tab,Icon:Users},{id:'library' as Tab,Icon:Library},{id:'profile' as Tab,Icon:User}];
export function Nav({tab,setTab}:{tab:Tab;setTab:(t:Tab)=>void}){
  const ref=useRef<HTMLDivElement>(null), blob=useRef<HTMLSpanElement>(null);
  useLayoutEffect(()=>{
    const el=ref.current?.querySelector<HTMLElement>(`[data-t="${tab}"]`); if(!el||!blob.current) return;
    const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(blob.current,{x:el.offsetLeft,width:el.offsetWidth,duration:rm?0:0.9,ease:'elastic.out(1,0.55)'});
  },[tab]);
  return <nav className="dock glass" ref={ref}><span className="blob" ref={blob}/>
    {TABS.map(({id,Icon})=><button key={id} data-t={id} aria-label={id} aria-current={tab===id} onClick={()=>setTab(id)}><Icon size={22}/></button>)}</nav>;
}
