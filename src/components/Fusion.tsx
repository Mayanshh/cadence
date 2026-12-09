'use client';
import { useCallback, useEffect, useState } from 'react';
import { Copy, Crown, RefreshCw, Radio, X } from 'lucide-react';
import { sb } from '@/lib/supabase';
import { SCHEMA } from '@/lib/schema';
import { copyText } from '@/lib/clipboard';
import { useAuth } from '@/store/auth';
import { useFusion, normRoom } from '@/store/fusion';
import { Person, Req, findUsers, listRequests, removeReq, respond, sendRequest } from '@/services/fusion';
import { Tab } from './Nav';

export function InviteBanner({setTab}:{setTab:(t:Tab)=>void}){
  const f=useFusion(); if(!f.invite) return null;
  return <div className="invite glass" role="alert"><span className="meta"><b>{f.invite.fromName} invited you</b><small>Listen together in Fusion</small></span>
    <button className="cta sm" onClick={()=>{ f.join(f.invite!.room); f.dismissInvite(); setTab('fusion'); }}>Join</button>
    <button aria-label="Dismiss" onClick={f.dismissInvite}><X size={18}/></button></div>;
}
export function FusionChip({setTab}:{setTab:(t:Tab)=>void}){
  const f=useFusion(); if(!f.room) return null;
  return <button className="fchip glass" onClick={()=>setTab('fusion')}><Radio size={14}/>{f.status==='live'?`Fusion · ${f.peers.length} listening`:'Fusion · connecting'}</button>;
}

export function Fusion(){
  const {user,db,recheck}=useAuth(); const f=useFusion(); const me=user?.id??'';
  const [reqs,setReqs]=useState<Req[]>([]), [q,setQ]=useState(''), [found,setFound]=useState<Person[]>([]), [code,setCode]=useState(''), [msg,setMsg]=useState(''), [missing,setMissing]=useState(false);
  const real=!!sb&&!me.startsWith('demo-');
  const flash=(t:string)=>{ setMsg(t); setTimeout(()=>setMsg(''),2600); };
  const refresh=useCallback(async()=>{ if(!real) return; const r=await listRequests(me); setReqs(r.data); setMissing(r.missing); },[me,real]);
  useEffect(()=>{ refresh(); const id=setInterval(refresh,20000); return ()=>clearInterval(id); },[refresh,f.tick]);
  useEffect(()=>{ if(!real||missing||db==='missing'){ setFound([]); return; } const t=setTimeout(()=>findUsers(q,me).then(setFound),300); return ()=>clearTimeout(t); },[q,me,real,missing,db]);

  if(!sb) return <div className="page"><h1 className="mega sm">Fusion</h1><p className="muted">Fusion needs Supabase. Add your keys to .env.local (see the README), then restart the dev server.</p></div>;
  if(!real) return <div className="page"><h1 className="mega sm">Fusion</h1><p className="muted">Fusion needs a real account so friends can find you. Log out from Profile, sign up, then come back.</p></div>;
  if(db==='missing'||missing){
    const ref=(process.env.NEXT_PUBLIC_SUPABASE_URL??'').replace('https://','').split('.')[0];
    return <div className="page"><h1 className="mega sm">Fusion</h1><div className="glass panel"><b>One more step: set up the database</b>
      <small>Your Supabase project doesn’t have the Cadence tables yet. That’s what the 404 errors mean.</small>
      <ol className="steps"><li>Tap Copy setup SQL.</li><li>Open the SQL editor, paste, and press Run.</li><li>Come back and tap Check again.</li></ol>
      <div className="inline wrap"><button className="glass pillbtn" onClick={async()=>flash((await copyText(SCHEMA))?'SQL copied':'Couldn’t copy; open supabase/schema.sql instead')}><Copy size={14}/> Copy setup SQL</button>
        <a className="glass pillbtn" href={`https://supabase.com/dashboard/project/${ref}/sql/new`} target="_blank" rel="noreferrer">Open SQL editor</a>
        <button className="glass pillbtn" onClick={()=>{ recheck(); refresh(); }}><RefreshCw size={14}/> Check again</button></div></div>
      {msg&&<div className="toast glass">{msg}</div>}</div>;
  }
  const other=(r:Req)=>r.from_id===me?r.to:r.from;
  const friends=reqs.filter(r=>r.status==='accepted'&&other(r)), incoming=reqs.filter(r=>r.status==='pending'&&r.to_id===me&&r.from), outgoing=reqs.filter(r=>r.status==='pending'&&r.from_id===me&&r.to);
  const rel=(id:string)=>reqs.find(r=>r.from_id===id||r.to_id===id);
  const connect=async(id:string)=>{ const r=await sendRequest(me,id); flash(r==='sent'?'Request sent':r==='accepted'?'You’re connected':r==='exists'?'Already connected or pending':'Couldn’t send the request. Try again.'); if(r==='sent'||r==='accepted') f.notify(id); refresh(); };
  const accept=async(r:Req)=>{ flash((await respond(r.id))?`Connected with @${r.from.username}`:'Couldn’t accept'); f.notify(r.from_id); refresh(); };
  const drop=async(r:Req,t:string)=>{ flash((await removeReq(r.id))?t:'Couldn’t update'); refresh(); };
  const together=async(p:Person)=>{ const room=f.room??normRoom(`P-${[me,p.id].sort().map(x=>x.slice(0,8)).join('-')}`); if(!f.room) f.join(room); await f.sendInvite(p.id,room); flash(`Invite sent to @${p.username}`); };
  const newRoom=()=>f.join(Math.random().toString(36).slice(2,7));
  const shown=f.room?.startsWith('P-')?'Private room':f.room;
  return <div className="page"><h1 className="mega sm">Fusion</h1>
    {f.room?<div className="glass panel"><div className="sechead"><b>Listening together · {shown}</b><small>{f.status==='live'?`${f.peers.length} here`:f.status==='connecting'?'Connecting…':'Problem'}</small></div>
      <div className="peers">{f.peers.map(pe=><span className="peer" key={pe.id}><span className="avatar">{pe.u[0]?.toUpperCase()}{pe.id===f.hostId&&<Crown size={13} className="crown"/>}</span>{pe.id===me?'You':pe.u}</span>)}</div>
      {f.status==='error'&&<small className="notice">Couldn’t reach Supabase Realtime. In Supabase open Realtime settings and make sure public access is on.</small>}
      <small className="muted">Anyone can play, pause, skip or seek and everyone follows. The host (crown) keeps everyone in sync.</small>
      <div className="inline wrap"><button className="glass pillbtn" onClick={async()=>flash((await copyText(f.room!))?'Room code copied':'Couldn’t copy')}><Copy size={14}/> Copy code</button>
        <button className="glass pillbtn" onClick={()=>{ f.resync(); flash('Synced everyone to you'); }}><RefreshCw size={14}/> Sync everyone to me</button>
        <button className="glass pillbtn" onClick={f.leave}>Leave</button></div></div>
    :<div className="glass panel"><b>Start listening together</b><small>Share a room code, or invite a connection below. Everyone hears the same song at the same moment.</small>
      <div className="inline"><input className="glass search" placeholder="Room code" value={code} onChange={e=>setCode(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter'&&code.trim()) f.join(code); }}/><button className="glass pillbtn" disabled={!code.trim()} onClick={()=>f.join(code)}>Join</button></div>
      <button className="cta" style={{marginTop:0}} onClick={newRoom}>Start a new room</button></div>}

    {incoming.length>0&&<><h2>Requests</h2>{incoming.map(r=><div className="trow" key={r.id}><span className="avatar glass">{r.from.username[0]?.toUpperCase()}</span><span className="meta"><b>@{r.from.username}</b><small>wants to connect</small></span>
      <button className="glass pillbtn" onClick={()=>accept(r)}>Accept</button><button aria-label="Decline" onClick={()=>drop(r,'Request declined')}><X size={18}/></button></div>)}</>}
    <h2>Connections</h2>
    {friends.map(r=>{ const p=other(r); const on=f.online.has(p.id); return <div className="trow" key={r.id}><span className="avatar glass">{p.username[0]?.toUpperCase()}<i className={`dot ${on?'':'off'}`}/></span>
      <span className="meta"><b>@{p.username}</b><small>{on?'Online now':'Offline'}</small></span>
      <button className="glass pillbtn" onClick={()=>together(p)}>{f.room?'Invite':'Listen together'}</button><button aria-label={`Remove @${p.username}`} onClick={()=>confirm(`Remove @${p.username}?`)&&drop(r,'Connection removed')}><X size={18}/></button></div>; })}
    {!friends.length&&<p className="muted">No connections yet. Search for a friend’s username below.</p>}
    {outgoing.length>0&&<><h2>Sent</h2>{outgoing.map(r=><div className="trow" key={r.id}><span className="avatar glass">{r.to.username[0]?.toUpperCase()}</span><span className="meta"><b>@{r.to.username}</b><small>Waiting for them to accept</small></span>
      <button className="glass pillbtn" onClick={()=>drop(r,'Request cancelled')}>Cancel</button></div>)}</>}
    <h2>Find people</h2><input className="glass search" placeholder="Search usernames" value={q} onChange={e=>setQ(e.target.value)}/>
    {found.map(p=>{ const r=rel(p.id); return <div className="trow" key={p.id}><span className="avatar glass">{p.username[0]?.toUpperCase()}</span><span className="meta"><b>@{p.username}</b></span>
      {r?.status==='accepted'?<small>Connected</small>:r?.status==='pending'&&r.from_id===me?<small>Pending</small>:<button className="glass pillbtn" onClick={()=>connect(p.id)}>{r?'Accept':'Connect'}</button>}</div>; })}
    {q.trim().length>=2&&!found.length&&<p className="muted">No one found for “{q}”. They need to have signed up first.</p>}
    {msg&&<div className="toast glass" role="status">{msg}</div>}</div>;
}
