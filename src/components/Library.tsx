'use client';
import { useEffect, useState } from 'react';
import { X, Trash2, Play, Shuffle } from 'lucide-react';
import { usePlayer } from '@/store/player';
import { useAuth } from '@/store/auth';
import { Collection, createCollection, deleteCollection, getItems, listCollections, removeItem } from '@/services/collections';
import { getRecent } from '@/services/itunes';
import { Track } from '@/types';
import { Row } from './Feed';
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
export function Library() {
  const { user } = useAuth(); const p = usePlayer();
  const [cols, setCols] = useState<Collection[]>([]), [name, setName] = useState(''), [open, setOpen] = useState<Collection | null>(null), [items, setItems] = useState<Track[]>([]), [recent, setRecent] = useState<Track[]>([]);
  useEffect(() => { if (user) listCollections(user.id).then(setCols); setRecent(getRecent()); }, [user]);
  useEffect(() => { if (open) getItems(open.id).then(setItems); }, [open]);
  if (open) return <div className="page"><button className="link" onClick={() => setOpen(null)}>Back to Library</button><h1>{open.name}</h1>
    <div className="inline"><button className="cta" style={{ marginTop: 0 }} disabled={!items.length} onClick={() => p.playList(items, 0)}><Play size={18} fill="currentColor" /> Play</button>
      <button className="glass pillbtn" aria-label="Delete collection" onClick={async () => { if (!confirm('Delete this collection?')) return; await deleteCollection(open.id); setCols(c => c.filter(x => x.id !== open.id)); setOpen(null); }}><Trash2 size={18} /></button></div>
    {items.map((t, i) => <div className="rowx" key={t.id + i}><Row list={items} i={i} /><button aria-label="Remove from collection" onClick={async () => { await removeItem(open.id, t.id); setItems(x => x.filter(y => y.id !== t.id)); }}><X size={18} /></button></div>)}
    {!items.length && <p className="muted">Empty. Open the full player and tap the folder icon to add songs.</p>}</div>;
  return <div className="page"><h1 className="mega sm">Library</h1>
    <form className="inline" onSubmit={async e => { e.preventDefault(); if (!name.trim() || !user) return; const c = await createCollection(user.id, name.trim()); if (c) setCols([c, ...cols]); setName(''); }}>
      <input className="glass search" placeholder="New collection name" value={name} onChange={e => setName(e.target.value)} /><button className="glass pillbtn">Create</button></form>
    {cols.length > 0 && <div className="grid">{cols.map(c => <button key={c.id} className="tile" style={{ background: `hsl(${hue(c.name)} 62% 52%)`, color: '#fff' }} onClick={() => setOpen(c)}>{c.name}</button>)}</div>}
    {!cols.length && <p className="muted">Collections are playlists you make yourself. Create your first one above.</p>}
    <div className="sechead"><h2>Liked songs</h2>{p.likedList.length > 0 && <span className="inline" style={{ margin: 0 }}>
      <button className="glass pillbtn" aria-label="Play liked songs" onClick={() => p.playList(p.likedList, 0)}><Play size={16} fill="currentColor" /></button>
      <button className="glass pillbtn" aria-label="Shuffle liked songs" onClick={() => { p.setShuffle(true); p.playList(p.likedList, Math.floor(Math.random() * p.likedList.length)); }}><Shuffle size={16} /></button></span>}</div>
    {p.likedList.map((_, i) => <Row key={p.likedList[i].id} list={p.likedList} i={i} />)}{!p.likedList.length && <p className="muted">Tap the heart in the player to keep a song here.</p>}
    {recent.length > 0 && <><h2>Recently played</h2>{recent.map((_, i) => <Row key={recent[i].id} list={recent} i={i} />)}</>}</div>;
}
