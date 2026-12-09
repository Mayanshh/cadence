'use client';
import { useEffect, useRef, useState } from 'react';
import { X, Download } from 'lucide-react';
import { Track } from '@/types';
const BG = ['art', '#0b0b0c', '#f3f2ee', '#ff3b30', '#2b3bff', '#12b886'], FG = ['#ffffff', '#0b0b0c', '#ffd60a', '#ff9ec7'];
const W = 1080, H = 1350, FONT = '-apple-system,"Helvetica Neue",Arial,sans-serif';
const load = (src: string) => new Promise<HTMLImageElement | null>(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const wrap = (x: CanvasRenderingContext2D, t: string, max: number) => { const out: string[] = []; let cur = ''; for (const w of t.split(' ')) { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width > max && cur) { out.push(cur); cur = w; } else cur = n; } if (cur) out.push(cur); return out; };

export function LyricCard({ track, lines, onClose }: { track: Track; lines: string[]; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [bg, setBg] = useState('art'), [fg, setFg] = useState('#ffffff'), [size, setSize] = useState(68), [footer, setFooter] = useState(true), [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => { load(track.art.startsWith('http') ? `/api/img?u=${encodeURIComponent(track.art)}` : track.art).then(setImg); }, [track.art]);
  useEffect(() => {
    const c = cv.current; if (!c) return; c.width = W; c.height = H; const x = c.getContext('2d')!;
    if (bg === 'art' && img) { const s = document.createElement('canvas'); s.width = 24; s.height = 30; s.getContext('2d')!.drawImage(img, 0, 0, 24, 30); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.38)'; x.fillRect(0, 0, W, H); }
    else { x.fillStyle = bg === 'art' ? '#222' : bg; x.fillRect(0, 0, W, H); }
    x.fillStyle = fg; x.font = `800 ${size}px ${FONT}`; x.textBaseline = 'top';
    const out = lines.flatMap(l => wrap(x, l, W - 200)); const lh = size * 1.18; let y = (H - out.length * lh) / 2 - (footer ? 60 : 0);
    out.forEach(l => { x.fillText(l, 100, y); y += lh; });
    if (footer) {
      if (img) { x.save(); x.beginPath(); x.roundRect(100, H - 230, 120, 120, 26); x.clip(); x.drawImage(img, 100, H - 230, 120, 120); x.restore(); }
      x.font = `700 34px ${FONT}`; x.fillText(track.title.slice(0, 28), 244, H - 220); x.globalAlpha = .7; x.font = `500 30px ${FONT}`; x.fillText(track.artist.slice(0, 32), 244, H - 172);
      x.textAlign = 'right'; x.font = `800 30px ${FONT}`; x.fillText('Cadence', W - 100, H - 196); x.textAlign = 'left'; x.globalAlpha = 1;
    }
  }, [bg, fg, size, footer, img, lines, track]);
  const save = () => cv.current!.toBlob(async b => {
    if (!b) return; const f = new File([b], 'cadence-lyrics.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch { /* cancelled */ } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
  }, 'image/png');
  return <div className="modal"><div className="mhead"><b>Lyric card</b><button aria-label="Close" onClick={onClose}><X /></button></div>
    <canvas ref={cv} className="cardprev" />
    <div className="opts"><small>Background</small><div className="sws">{BG.map(b => <button key={b} aria-label={'Background ' + b} className={`sw ${bg === b ? 'on' : ''}`} style={{ background: b === 'art' ? `url("${track.art}") center/cover` : b }} onClick={() => setBg(b)} />)}</div>
      <small>Text</small><div className="sws">{FG.map(f => <button key={f} aria-label={'Text ' + f} className={`sw ${fg === f ? 'on' : ''}`} style={{ background: f }} onClick={() => setFg(f)} />)}</div>
      <small>Size</small><input type="range" min={40} max={110} value={size} style={{ ['--p' as string]: `${((size - 40) / 70) * 100}%` }} onChange={e => setSize(+e.target.value)} aria-label="Text size" />
      <label className="setrow"><span>Show song and artist</span><input type="checkbox" checked={footer} onChange={e => setFooter(e.target.checked)} /></label></div>
    <button className="cta" onClick={save}><Download size={18} /> Save image</button></div>;
}
