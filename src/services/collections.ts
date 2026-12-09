import { sb } from '@/lib/supabase';
import { Track } from '@/types';
export interface Collection{ id:string; name:string }
const L=(k:string)=>{ try{ return JSON.parse(localStorage.getItem(k)||'[]'); }catch{ return []; } };
const S=(k:string,v:unknown)=>localStorage.setItem(k,JSON.stringify(v));
let remote=true; export const setRemote=(b:boolean)=>{ remote=b; };
const loc=(id:string)=>!sb||!remote||id.startsWith('l-')||id.startsWith('demo-'); // guest data lives on the device
export async function listCollections(uid:string):Promise<Collection[]>{
  if(loc(uid)) return L('cad-cols');
  const {data}=await sb!.from('collections').select('id,name').eq('owner',uid).order('created_at',{ascending:false}); return (data??[]) as unknown as Collection[]; }
export async function createCollection(uid:string,name:string):Promise<Collection|null>{
  if(loc(uid)){ const c={id:'l-'+crypto.randomUUID(),name}; S('cad-cols',[c,...L('cad-cols')]); return c; }
  const {data}=await sb!.from('collections').insert({owner:uid,name}).select('id,name').single(); return data as unknown as Collection|null; }
export async function addToCollection(id:string,t:Track){
  if(loc(id)){ S('cad-items-'+id,[...L('cad-items-'+id).filter((x:Track)=>x.id!==t.id),t]); return; }
  await sb!.from('collection_items').upsert({collection_id:id,track_id:t.id,track:t},{onConflict:'collection_id,track_id'}); }
export async function getItems(id:string):Promise<Track[]>{
  if(loc(id)) return L('cad-items-'+id);
  const {data}=await sb!.from('collection_items').select('track').eq('collection_id',id).order('added_at'); return ((data??[]) as unknown as {track:Track}[]).map(r=>r.track); }
export async function deleteCollection(id:string){
  if(loc(id)){ S('cad-cols',L('cad-cols').filter((c:Collection)=>c.id!==id)); localStorage.removeItem('cad-items-'+id); return; }
  await sb!.from('collections').delete().eq('id',id); }
export async function removeItem(id:string,trackId:string){
  if(loc(id)){ S('cad-items-'+id,L('cad-items-'+id).filter((x:Track)=>x.id!==trackId)); return; }
  await sb!.from('collection_items').delete().eq('collection_id',id).eq('track_id',trackId); }
