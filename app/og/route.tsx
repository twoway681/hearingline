import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';

/**
 * Generated share card, 1200x630, built from the same numbers the page shows.
 * Text comes in as query params so one route serves every page: t = headline,
 * s = the price line, m = the check date. Nothing is invented here; a page with
 * no price simply arrives without a price line.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get('t') || 'hearingline').slice(0, 90);
  const sub = (searchParams.get('s') || '').slice(0, 80);
  const meta = (searchParams.get('m') || '').slice(0, 90);
  const long = title.length > 44;

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          backgroundColor: '#ffffff',
          padding: '54px 64px 40px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', fontSize: 38, fontWeight: 700, color: '#14181d' }}>
            hearing<span style={{ color: '#0d5c4f' }}>line</span>
          </div>
          <div style={{ display: 'flex', fontSize: 21, color: '#66727d' }}>UK hearing clinics, prices in the open</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center', paddingTop: 18 }}>
          <div
            style={{
              display: 'flex',
              fontSize: long ? 56 : 70,
              lineHeight: 1.08,
              fontWeight: 700,
              color: '#14181d',
              letterSpacing: '-1px',
            }}
          >
            {title}
          </div>
          {sub ? (
            <div style={{ display: 'flex', marginTop: 26, fontSize: 40, fontWeight: 600, color: '#0d5c4f' }}>{sub}</div>
          ) : null}
          {meta ? <div style={{ display: 'flex', marginTop: 18, fontSize: 26, color: '#66727d' }}>{meta}</div> : null}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            borderTop: '2px solid #e2e6ea',
            paddingTop: 20,
            fontSize: 22,
            color: '#66727d',
          }}
        >
          <div style={{ display: 'flex' }}>hearingline.vercel.app</div>
          <div style={{ display: 'flex' }}>Prices from what clinics publish</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { 'cache-control': 'public, max-age=31536000, immutable' },
    },
  );
}
