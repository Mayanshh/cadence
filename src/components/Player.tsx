'use client';
import { useEffect, useRef, useState, CSSProperties } from 'react';
import gsap from 'gsap';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Heart, ChevronDown, X, ArrowUp, FolderPlus, Share2, Volume2, AlignLeft, Moon, Send } from 'lucide-react';
import { usePlayer } from '@/store/player';
import { useAuth } from '@/store/auth';
import { Collection, listCollections, addToCollection } from '@/services/collections';
import { LyricCard } from './LyricCard';
import { copyText } from '@/lib/clipboard';
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const rm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fill = (v: number, max: number) => ({ ['--p' as string]: `${max ? (v / max) * 100 : 0}%` }) as CSSProperties;
const SLEEP = [0, 15, 30, 60];

export function MiniPlayer() {
  const p = usePlayer(); if (!p.started) return null;
  return <div className="mini glass" style={{ ['--h' as string]: p.track.hue }} onClick={() => p.setFull(true)}>
    <img src={p.track.art} alt="" /><div className="meta"><b>{p.track.title}</b><small>{p.track.artist}</small></div>
    <button aria-label="Play or pause" onClick={e => { e.stopPropagation(); p.toggle(); }}>{p.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
    <button aria-label="Next" onClick={e => { e.stopPropagation(); p.next(); }}><SkipForward fill="currentColor" size={20} /></button>
    <i className="bar" style={{ width: `${(p.pos / p.dur) * 100}%` }} />
  </div>;
}

export function FullPlayer() {
  const p = usePlayer(); const { user } = useAuth(); const t = p.track; const live = useRef(p); live.current = p;
  const [seg, setSeg] = useState<'queue' | 'about'>('queue'), [pick, setPick] = useState<Collection[] | null>(null);
  const [lines, setLines] = useState<string[] | null>(null), [sel, setSel] = useState<number[]>([]), [lv, setLv] = useState(false), [card, setCard] = useState(false);
  const [toast, setToast] = useState(''), [sleep, setSleep] = useState(0);
  const sheet = useRef<HTMLDivElement>(null), vin = useRef<HTMLSpanElement>(null), cov = useRef<HTMLImageElement>(null), drag = useRef({ y: 0, on: false });

  useEffect(() => { gsap.set(sheet.current, { yPercent: 105 }); }, []);
  useEffect(() => {
    const el = sheet.current;
    if (p.full) { gsap.set(el, { autoAlpha: 1 }); gsap.to(el, { yPercent: 0, y: 0, duration: rm() ? 0 : 0.9, ease: 'elastic.out(1,0.8)' }); }
    else { setLv(false); gsap.to(el, { yPercent: 105, y: 0, duration: rm() ? 0 : 0.45, ease: 'power3.in', onComplete: () => { gsap.set(el, { autoAlpha: 0 }); } }); }
  }, [p.full]);
  useEffect(() => { gsap.to(vin.current, { xPercent: p.playing ? 18 : 0, duration: rm() ? 0 : 1.1, ease: 'elastic.out(1,0.5)' }); }, [p.playing]);
  useEffect(() => { if (!rm()) gsap.fromTo(cov.current, { scale: 0.9, rotate: -3 }, { scale: 1, rotate: 0, duration: 0.9, ease: 'elastic.out(1,0.5)' }); setLines(null); setSel([]); }, [t.id]);
  useEffect(() => {
    if (!lv || lines) return; let ok = true;
    fetch(`/api/lyrics?artist=${encodeURIComponent(t.artist)}&title=${encodeURIComponent(t.title)}`).then(r => r.json()).then((j: { lines: string[] }) => ok && setLines(j.lines)).catch(() => ok && setLines([]));
    return () => { ok = false; };
  }, [lv, lines, t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!sleep) return; const id = setTimeout(() => { if (live.current.playing) live.current.toggle(); setSleep(0); setToast('Sleep timer: paused'); }, sleep * 60000); return () => clearTimeout(id); }, [sleep]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 1800); return () => clearTimeout(id); }, [toast]);

  const down = (e: React.PointerEvent) => { drag.current = { y: e.clientY, on: true }; (e.target as Element).setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => { if (drag.current.on) gsap.set(sheet.current, { y: Math.max(0, e.clientY - drag.current.y) }); };
  const up = (e: React.PointerEvent) => { if (!drag.current.on) return; drag.current.on = false; const dy = e.clientY - drag.current.y; gsap.to(sheet.current, { y: 0, duration: 0.6, ease: 'elastic.out(1,0.6)' }); if (dy > 120) p.setFull(false); };
  const share = async () => {
    const text = `${t.title} by ${t.artist}`, url = t.url ?? location.href;
    if (navigator.share) { try { await navigator.share({ title: 'Cadence', text, url }); return; } catch { /* cancelled */ } }
    setToast((await copyText(`${text} ${url}`)) ? 'Link copied' : 'Couldn’t copy the link');
  };
  const toggleSel = (i: number) => setSel(s => s.includes(i) ? s.filter(x => x !== i) : s.length < 6 ? [...s, i] : s);
  const RI = p.repeat === 'one' ? Repeat1 : Repeat; const liked = p.liked.has(t.id);
  const chosen = sel.slice().sort((a, b) => a - b).map(i => lines?.[i] ?? '');
  const cycleSleep = () => { const n = SLEEP[(SLEEP.indexOf(sleep) + 1) % SLEEP.length]; setSleep(n); setToast(n ? `Pausing in ${n} min` : 'Sleep timer off'); };

  return <>
    <div ref={sheet} className="sheet" style={{ ['--h' as string]: t.hue }} aria-hidden={!p.full}>
      <div className="backdrop" style={{ backgroundImage: `url("${t.art}")` }} />
      <div className="grab" onPointerDown={down} onPointerMove={move} onPointerUp={up}><span /></div>
      <button className="close" onClick={() => p.setFull(false)} aria-label="Close player"><ChevronDown /></button>
      <div className="disc"><span className="vinyl" ref={vin}><i className={p.playing ? 'on' : ''} /></span><img ref={cov} className="cover" src={t.art} alt={`${t.album} cover`} /></div>
      <div className="row"><div className="meta"><h1>{t.title}</h1><small>{t.artist}</small></div>
        <button aria-label="Lyrics" onClick={() => setLv(true)}><AlignLeft /></button>
        <button aria-label={liked ? 'Unlike' : 'Like'} onClick={() => { p.like(t); setToast(liked ? 'Removed from liked songs' : 'Added to liked songs'); }}><Heart fill={liked ? 'currentColor' : 'none'} /></button></div>
      <input type="range" min={0} max={p.dur} step={0.5} value={p.pos} style={fill(p.pos, p.dur)} onChange={e => p.seek(+e.target.value)} aria-label="Seek" />
      <div className="time"><span>{fmt(p.pos)}</span><span>{fmt(p.dur)}</span></div>
      <div className="ctrls">
        <button onClick={() => p.setShuffle(!p.shuffle)} className={p.shuffle ? 'on' : ''} aria-label="Shuffle"><Shuffle /></button>
        <button onClick={p.prev} aria-label="Previous"><SkipBack fill="currentColor" /></button>
        <button className="big" onClick={p.toggle} aria-label="Play or pause">{p.playing ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" />}</button>
        <button onClick={p.next} aria-label="Next"><SkipForward fill="currentColor" /></button>
        <button onClick={p.cycleRepeat} className={p.repeat !== 'off' ? 'on' : ''} aria-label="Repeat"><RI /></button>
      </div>
      <div className="vol"><Volume2 size={18} /><input type="range" min={0} max={1} step={0.01} value={p.volume} style={fill(p.volume, 1)} onChange={e => p.setVolume(+e.target.value)} aria-label="Volume" /></div>
      <div className="quick">
        <button className="glass" onClick={() => setLv(true)}><AlignLeft size={16} /> Lyrics</button>
        <button className="glass" onClick={async () => setPick(pick ? null : await listCollections(user?.id ?? ''))}><FolderPlus size={16} /> Add to collection</button>
        <button className="glass" onClick={share}><Send size={16} /> Share</button>
        <button className={`glass ${sleep ? 'on' : ''}`} onClick={cycleSleep}><Moon size={16} /> {sleep ? `${sleep} min` : 'Sleep'}</button>
      </div>
      {pick && <div className="glass picker">{pick.length === 0 && <small>Create a collection in Library first.</small>}{pick.map(c => <button key={c.id} onClick={async () => { await addToCollection(c.id, t); setPick(null); setToast(`Added to ${c.name}`); }}>{c.name}</button>)}</div>}
      <div className="seg glass">{(['queue', 'about'] as const).map(k => <button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{k === 'queue' ? 'Up next' : 'About'}</button>)}</div>
      {seg === 'queue' && <ul className="queue">{p.queue.map((q, i) => <li key={q.id + i} className={i === p.index ? 'cur' : ''}><img src={q.art} alt="" /><span onClick={() => p.playTrack(q)}>{q.title} <small>{q.artist}</small></span>
        <button aria-label="Move up" onClick={() => p.moveInQueue(i, -1)}><ArrowUp size={16} /></button><button aria-label="Remove from queue" onClick={() => p.removeFromQueue(i)}><X size={16} /></button></li>)}</ul>}
      {seg === 'about' && <div className="about"><b>{t.artist}</b><p>{t.album}</p><small>{t.genre} · 30s preview</small>{t.url && <p><a href={t.url} target="_blank" rel="noreferrer">Open in Apple Music</a></p>}<p className="status">{p.status}</p></div>}
    </div>

    <div className={`lyrview ${lv && p.full ? 'open' : ''}`} aria-hidden={!lv}>
      <div className="lvhead"><button aria-label="Close lyrics" onClick={() => setLv(false)}><ChevronDown /></button><div className="meta"><b>{t.title}</b><small>{t.artist}</small></div>
        <button aria-label="Play or pause" onClick={p.toggle}>{p.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button></div>
      <div className="lvbody">
        {lines === null && <p className="muted">Finding lyrics…</p>}
        {lines?.length === 0 && <><p className="muted">No lyrics found for this song.</p><a className="pillbtn glass center" href={`https://www.google.com/search?q=${encodeURIComponent(`${t.artist} ${t.title} lyrics`)}`} target="_blank" rel="noreferrer">Search the web</a></>}
        {lines?.map((l, i) => <button key={i} className={sel.includes(i) ? 'sel' : ''} onClick={() => toggleSel(i)}>{l}</button>)}
      </div>
      <div className="lvfoot"><small>{sel.length ? `${sel.length} of 6 lines selected` : 'Tap up to 6 lines to turn them into a card'}</small>
        <button className="cta" disabled={!sel.length} onClick={() => setCard(true)}><Share2 size={18} /> Create lyric card</button></div>
    </div>
    {card && <LyricCard track={t} lines={chosen} onClose={() => setCard(false)} />}
    {toast && <div className="toast glass" role="status">{toast}</div>}
  </>;
}
