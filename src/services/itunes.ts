import { Track } from '@/types';
interface R{trackId:number;trackName:string;artistName:string;collectionName?:string;previewUrl?:string;artworkUrl100:string;primaryGenreName?:string;trackViewUrl?:string;trackExplicitness?:string}
const cache = new Map<string, Track[]>(); let allow = true;
export const setAllowExplicit=(b:boolean)=>{ allow=b; };
const view=(t:Track[])=>allow?t:t.filter(x=>!x.explicit);
/** iTunes Search API via /api/search: free, keyless, 30s previews only (~20 req/min per IP). Swap for a full-track source later. */
export async function searchTracks(q:string, limit=24):Promise<Track[]>{
  const k=q+limit; const hit=cache.get(k); if(hit) return view(hit);
  try{
    const r=await fetch(`/api/search?term=${encodeURIComponent(q.trim())}&limit=${limit}`);
    const j=(await r.json()) as {results:R[]};
    const t:Track[]=j.results.filter(x=>x.previewUrl).map(x=>({id:'i'+x.trackId,title:x.trackName,artist:x.artistName,album:x.collectionName??'',
      src:x.previewUrl as string,art:x.artworkUrl100.replace('100x100','600x600'),hue:x.trackId%360,duration:30,genre:x.primaryGenreName,url:x.trackViewUrl,explicit:x.trackExplicitness==='explicit'}));
    cache.set(k,t); return view(t);
  }catch{ return []; }
}
export const getRecent=():Track[]=>{ try{ return JSON.parse(localStorage.getItem('cad-recent')||'[]'); }catch{ return []; } };
export const clearRecent=()=>{ try{ localStorage.removeItem('cad-recent'); }catch{} };
export const pushRecent=(t:Track)=>{ try{ if(localStorage.getItem('cad-private')) return; localStorage.setItem('cad-recent',JSON.stringify([t,...getRecent().filter(x=>x.id!==t.id)].slice(0,10))); }catch{} };
