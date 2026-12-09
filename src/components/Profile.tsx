'use client';
import { ReactNode, useState } from 'react';
import { clearRecent } from '@/services/itunes';
import { useAuth } from '@/store/auth';
const Toggle = ({ label, hint, v, on }: { label: string; hint?: string; v: boolean; on: (b: boolean) => void }) =>
  <label className="setrow"><span>{label}{hint && <small className="block">{hint}</small>}</span><input type="checkbox" checked={v} onChange={e => on(e.target.checked)} /></label>;
const Group = ({ title, children }: { title: string; children: ReactNode }) => <><h2>{title}</h2><div className="glass group">{children}</div></>;
export function Profile() {
  const { user, settings: s, update, signOut, local } = useAuth(); const [done, setDone] = useState(false);
  return <div className="page">
    <div className="who"><span className="avatar big-av">{user?.username[0]?.toUpperCase()}</span><div><h1>{user?.username}</h1><small className="muted">{user?.email}{local && ' · guest (data stays on this device)'}</small></div></div>
    <Group title="Playback"><Toggle label="Autoplay similar songs" hint="Keep playing when your queue ends" v={s.autoplay} on={b => update({ autoplay: b })} /><Toggle label="Allow explicit content" v={s.explicit} on={b => update({ explicit: b })} /></Group>
    <Group title="Appearance">
      <div className="setrow"><span>Theme</span><div className="seg glass sm">{(['light', 'dark'] as const).map(k => <button key={k} className={s.theme === k ? 'on' : ''} onClick={() => update({ theme: k })}>{k === 'light' ? 'Light' : 'Dark'}</button>)}</div></div>
      <label className="setrow"><span>Accent colour</span><input type="range" min={0} max={360} value={s.hue} onChange={e => update({ hue: +e.target.value })} /></label>
      <label className="setrow"><span>Glass blur</span><input type="range" min={4} max={48} value={s.blur} style={{ ['--p' as string]: `${((s.blur - 4) / 44) * 100}%` }} onChange={e => update({ blur: +e.target.value })} /></label></Group>
    <Group title="Privacy"><Toggle label="Private session" hint="Listening isn't added to your recent history" v={s.privateSession} on={b => update({ privateSession: b })} /></Group>
    <Group title="About and policies">
      {[['Terms of Service', 'Replace with your terms.'], ['Privacy Policy', 'We store your profile, collections and connections in Supabase. Replace with your policy.'], ['Licenses', 'Previews and artwork come from the iTunes Search API, lyrics from LRCLIB. They belong to their owners.']].map(([t, b]) => <details key={t} className="setrow col"><summary>{t}</summary><small>{b}</small></details>)}
      <div className="setrow"><span>Version</span><small>Cadence 0.3.0</small></div></Group>
    <Group title="Data"><div className="setrow"><span>Listening history<small className="block">Clears Continue listening</small></span><button className="glass pillbtn" onClick={() => { clearRecent(); setDone(true); }}>{done ? 'Cleared' : 'Clear'}</button></div></Group>
    <button className="cta out" onClick={signOut}>{local ? 'Sign in or sign up' : 'Log out'}</button></div>;
}
