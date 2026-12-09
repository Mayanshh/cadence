'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/store/auth';
export default function AuthPage(){
  const {user,signIn,signUp,enterGuest,demo}=useAuth(); const r=useRouter();
  const [up,setUp]=useState(false), [e,setE]=useState(''), [pw,setPw]=useState(''), [un,setUn]=useState(''), [msg,setMsg]=useState<string|null>(null), [busy,setBusy]=useState(false), [show,setShow]=useState(false);
  useEffect(()=>{ if(user) r.replace('/'); },[user,r]);
  const go=async(ev:React.FormEvent)=>{ ev.preventDefault(); setBusy(true); setMsg(null); const m=up?await signUp(e.trim(),pw,un.trim()||e.split('@')[0]):await signIn(e.trim(),pw); setMsg(m); setBusy(false); };
  return <main className="authwrap"><form className="glass authcard" onSubmit={go}>
    <h1 className="hero">Cadence</h1><p className="muted">Discover music and listen together.</p>
    <div className="seg glass"><button type="button" className={!up?'on':''} onClick={()=>{setUp(false);setMsg(null);}}>Log in</button><button type="button" className={up?'on':''} onClick={()=>{setUp(true);setMsg(null);}}>Sign up</button></div>
    {up&&<input className="glass search" placeholder="Username" autoComplete="username" value={un} onChange={x=>setUn(x.target.value)} required/>}
    <input className="glass search" type="email" placeholder="Email" autoComplete="email" value={e} onChange={x=>setE(x.target.value)} required/>
    <div className="inline"><input className="glass search" type={show?'text':'password'} placeholder="Password (6+ characters)" autoComplete={up?'new-password':'current-password'} minLength={6} value={pw} onChange={x=>setPw(x.target.value)} required/>
      <button type="button" className="glass pillbtn" onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div>
    {msg&&<small role="alert" className="notice">{msg}</small>}
    {demo&&<small className="muted">No Supabase keys found: any email works and data stays on this device.</small>}
    <button className="cta" disabled={busy}>{busy?'Please wait…':up?'Create account':'Log in'}</button>
    <button type="button" className="pillbtn glass center" onClick={enterGuest}>Continue as guest</button>
  </form></main>;
}
