import { Track } from '@/types';
const art = (h:number, t:string) => 'data:image/svg+xml;utf8,'+encodeURIComponent(
`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},85%,62%)"/><stop offset="1" stop-color="hsl(${(h+70)%360},80%,22%)"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/><circle cx="360" cy="150" r="90" fill="hsla(${h+30},90%,80%,.35)"/><text x="32" y="470" font-size="44" font-family="sans-serif" font-weight="700" fill="white">${t}</text></svg>`);
const names = ['Night Drive','Slow Bloom','Glass Hours','Low Tide','Neon Rain','Paper Moon','Afterglow','Static Bloom'];
const artists = ['Mira Voss','Kaito','The Hollow Sun','Ode & Ember'];
export const CATALOG: Track[] = names.map((n,i)=>({
  id:'t'+(i+1), title:n, artist:artists[i%4], album:'Album '+((i%3)+1),
  src:`https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${i+1}.mp3`,
  art: art(i*43%360, n), hue:i*43%360, duration:300 }));
export const search = (q:string) => CATALOG.filter(t=>(t.title+t.artist).toLowerCase().includes(q.toLowerCase()));
