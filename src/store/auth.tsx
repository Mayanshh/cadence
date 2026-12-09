'use client';
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { sb } from '@/lib/supabase';
import { setAllowExplicit } from '@/services/itunes';
import { setRemote } from '@/services/collections';
import { isMissing } from '@/services/fusion';
export interface Settings{ theme:'light'|'dark'; hue:number; blur:number; autoplay:boolean; explicit:boolean; privateSession:boolean }
export interface User{ id:string; email:string; username:string }
type Db='unknown'|'ok'|'missing';
const DEF:Settings={theme:'light',hue:270,blur:24,autoplay:true,explicit:true,privateSession:false};
interface A{ user:User|null; loading:boolean; demo:boolean; local:boolean; db:Db; settings:Settings;
  signIn(e:string,p:string):Promise<string|null>; signUp(e:string,p:string,u:string):Promise<string|null>; enterGuest():void; signOut():Promise<void>; update(p:Partial<Settings>):void; recheck():void }
const Ctx=createContext<A|null>(null);
export const useAuth=()=>{ const c=useContext(Ctx); if(!c) throw new Error('AuthProvider missing'); return c; };
const nice=(m:string,status?:number)=>{ const l=m.toLowerCase();
  if(status===429||l.includes('rate limit')) return 'Supabase is limiting sign-up emails on the free plan. In Supabase open Authentication > Providers > Email and turn off “Confirm email”. If it is already off, wait about an hour, or log in with an account you already made. You can also continue as guest.';
  if(l.includes('invalid login')) return 'Wrong email or password, or there is no account for this email yet. Try Sign up first.';
  if(l.includes('not confirmed')) return 'Confirm your email first (check your inbox), or turn off “Confirm email” in Supabase.';
  return m; };
const localSettings=():Partial<Settings>=>{ try{ return JSON.parse(localStorage.getItem('cad-settings')||'{}'); }catch{ return {}; } };
export function AuthProvider({children}:{children:ReactNode}){
  const [user,setUser]=useState<User|null>(null); const [loading,setLoading]=useState(true); const [settings,setSettings]=useState<Settings>(DEF); const [db,setDb]=useState<Db>('unknown');
  const load=useCallback(async(id:string,email:string,meta?:string)=>{
    const {data,error}=await sb!.from('profiles').select('username,settings').eq('id',id).maybeSingle();
    const miss=isMissing(error); setDb(miss?'missing':'ok'); setRemote(!miss);
    let row=data as {username?:string;settings?:Partial<Settings>}|null;
    if(!miss&&!error&&!row){ // account made before the database trigger existed: create its profile now
      const base=(meta||email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g,'')||'user';
      const r=await sb!.from('profiles').insert({id,username:base}); if(r.error) await sb!.from('profiles').insert({id,username:base+Math.floor(1000+Math.random()*9000)});
      row=(await sb!.from('profiles').select('username,settings').eq('id',id).maybeSingle()).data as typeof row; }
    setUser({id,email,username:row?.username??meta??email.split('@')[0]}); setSettings({...DEF,...localSettings(),...(row?.settings??{})}); },[]);
  const guestFromStorage=()=>{ try{ const u=localStorage.getItem('cad-demo-user'); if(u) setUser(JSON.parse(u)); }catch{} setSettings({...DEF,...localSettings()}); };
  useEffect(()=>{
    if(!sb){ guestFromStorage(); setLoading(false); return; }
    sb.auth.getSession().then(async({data})=>{ const u=data.session?.user; if(u) await load(u.id,u.email??'',u.user_metadata?.username); else guestFromStorage(); setLoading(false); });
    const {data:sub}=sb.auth.onAuthStateChange((ev,s)=>{ if(s?.user) load(s.user.id,s.user.email??'',s.user.user_metadata?.username); else if(ev==='SIGNED_OUT') setUser(null); });
    return ()=>sub.subscription.unsubscribe();
  },[load]);
  useEffect(()=>{ const r=document.documentElement; r.style.setProperty('--blur',settings.blur+'px'); r.style.setProperty('--acc',String(settings.hue)); r.dataset.theme=settings.theme;
    setAllowExplicit(settings.explicit); try{ localStorage.setItem('cad-private',settings.privateSession?'1':''); }catch{} },[settings]);
  const demoLogin=(email:string,username:string)=>{ const u={id:'demo-'+email,email,username}; localStorage.setItem('cad-demo-user',JSON.stringify(u)); setUser(u); return null; };
  const local=!sb||!!user?.id.startsWith('demo-');
  const api:A={ user,loading,settings,db,demo:!sb,local,
    signIn:async(e,p)=>{ if(!sb) return demoLogin(e,e.split('@')[0]); const {error}=await sb.auth.signInWithPassword({email:e,password:p}); return error?nice(error.message,error.status):null; },
    signUp:async(e,p,u)=>{ if(!sb) return demoLogin(e,u); const {data,error}=await sb.auth.signUp({email:e,password:p,options:{data:{username:u}}});
      if(error) return nice(error.message,error.status); return data.session?null:'Check your inbox to confirm your email, then log in.'; },
    enterGuest:()=>{ demoLogin('guest@local','Guest'); },
    signOut:async()=>{ if(sb) await sb.auth.signOut(); localStorage.removeItem('cad-demo-user'); setUser(null); setDb('unknown'); },
    update:p=>{ const n={...settings,...p}; setSettings(n); try{ localStorage.setItem('cad-settings',JSON.stringify(n)); }catch{} if(sb&&user&&!user.id.startsWith('demo-')&&db!=='missing') sb.from('profiles').update({settings:n}).eq('id',user.id).then(()=>{}); },
    recheck:()=>{ if(sb&&user&&!user.id.startsWith('demo-')) load(user.id,user.email,user.username); } };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
