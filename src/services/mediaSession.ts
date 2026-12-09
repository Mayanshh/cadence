import { Track } from '@/types';
export interface MSHandlers { play():void; pause():void; prev():void; next():void; seekTo(s:number):void; seekBy(d:number):void }
const ok = () => typeof navigator !== 'undefined' && 'mediaSession' in navigator;
export function setMeta(t:Track){
  if(!ok()) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title:t.title, artist:t.artist, album:t.album,
    artwork:[96,192,256,384,512].map(s=>({src:t.art.replace('600x600',`${s}x${s}`),sizes:`${s}x${s}`,type:t.art.startsWith('data:')?'image/svg+xml':'image/jpeg'})) });
}
export function setState(playing:boolean){ if(ok()) navigator.mediaSession.playbackState = playing?'playing':'paused'; }
export function setPos(duration:number, position:number, rate=1){
  if(!ok()||!isFinite(duration)||duration<=0) return;
  try{ navigator.mediaSession.setPositionState({duration, playbackRate:rate, position:Math.min(position,duration)}); }catch{}
}
export function bind(h:MSHandlers){
  if(!ok()) return;
  const m = navigator.mediaSession;
  const set=(a:MediaSessionAction,f:MediaSessionActionHandler)=>{ try{m.setActionHandler(a,f);}catch{} };
  set('play',h.play); set('pause',h.pause); set('previoustrack',h.prev); set('nexttrack',h.next);
  set('seekto',d=>h.seekTo(d.seekTime??0));
  set('seekbackward',d=>h.seekBy(-(d.seekOffset??10))); set('seekforward',d=>h.seekBy(d.seekOffset??10));
}
