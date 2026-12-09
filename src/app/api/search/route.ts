import { NextRequest, NextResponse } from 'next/server';
// Server-side proxy: avoids the browser being redirected to the musics:// app scheme (CORS error) and hides rate limits behind a cache.
export async function GET(req: NextRequest) {
  const term = req.nextUrl.searchParams.get('term') ?? '';
  const limit = Math.min(Number(req.nextUrl.searchParams.get('limit') ?? 24) || 24, 50);
  if (!term) return NextResponse.json({ results: [] });
  try {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Cadence/1.0)' }, next: { revalidate: 600 } });
    if (!r.ok) return NextResponse.json({ results: [] });
    return NextResponse.json(await r.json());
  } catch { return NextResponse.json({ results: [] }); }
}
