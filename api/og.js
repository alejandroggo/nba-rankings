// Imagen para compartir un duelo de Comparar: /api/og?t1=Los+Angeles+Lakers&t2=Boston+Celtics
// La usan X, Bluesky, WhatsApp… cuando alguien comparte el enlace de una comparación.
import { ImageResponse } from '@vercel/og';
import { card, teamCard, pickTeam, pickTeams, fonts, dataUri, LOGO_IDS } from './_duel.js';

export async function GET(req) {
  const url = new URL(req.url);
  try {
    const data = await fetch(new URL('/rankings.json', url)).then(r => r.json());
    const logo = n => `https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/500/${LOGO_IDS[n]}.png&w=400&h=400`;
    const opts = ff => ({
      width: 1200, height: 630, fonts: ff,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' },
    });
    const one = url.searchParams.get('t');
    if (one) {
      const t = pickTeam(data, one);
      if (!t) return Response.redirect(new URL('/og-image.png', url), 302);
      const [l, ff] = await Promise.all([dataUri(logo(one), 'image/png'), fonts(url)]);
      return new ImageResponse(teamCard(t, l), opts(ff));
    }
    const teams = pickTeams(data, url.searchParams.get('t1'), url.searchParams.get('t2'));
    if (!teams) return Response.redirect(new URL('/og-image.png', url), 302);
    const [a, b] = teams;
    const [la, lb, ff] = await Promise.all([dataUri(logo(a.nombre), 'image/png'), dataUri(logo(b.nombre), 'image/png'), fonts(url)]);
    return new ImageResponse(card(a, b, la, lb), opts(ff));
  } catch (e) {
    return Response.redirect(new URL('/og-image.png', url), 302);
  }
}
