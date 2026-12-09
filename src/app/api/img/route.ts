import { NextRequest, NextResponse } from 'next/server';
// Same-origin artwork proxy so the lyric card canvas can export a PNG without CORS tainting. Apple image hosts only.
export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get('u') ?? ''; let h = ''; try { h = new URL(u).hostname; } catch {}
  if (!h.endsWith('mzstatic.com')) return new NextResponse('bad host', { status: 400 });
  const r = await fetch(u);
  return new NextResponse(await r.arrayBuffer(), { headers: { 'Content-Type': r.headers.get('content-type') ?? 'image/jpeg', 'Cache-Control': 'public, max-age=86400' } });
}
