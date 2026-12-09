import { NextRequest, NextResponse } from 'next/server';
interface Hit { plainLyrics?: string|null; syncedLyrics?: string|null }
// LRCLIB: free, keyless lyrics database. Cached for a day.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams; const artist = p.get('artist') ?? ''; const title = (p.get('title') ?? '').replace(/\s*[\(\[].*?[\)\]]/g, '').replace(/ - .*$/, '').trim();
  try {
    const r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ artist_name: artist, track_name: title }), { headers: { 'User-Agent': 'Cadence/1.0' }, next: { revalidate: 86400 } });
    const arr = (await r.json()) as Hit[]; const hit = arr.find(x => x.plainLyrics) ?? arr[0];
    const raw = hit?.plainLyrics ?? hit?.syncedLyrics?.replace(/\[[^\]]*\]\s*/g, '') ?? '';
    return NextResponse.json({ lines: raw.split('\n').map(s => s.trim()).filter(Boolean) });
  } catch { return NextResponse.json({ lines: [] }); }
}
