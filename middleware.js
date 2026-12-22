// Cuando se comparte una comparación (?t1=…&t2=…), la página sale con su propia imagen y título
// en X, Bluesky, WhatsApp… La web es la misma: solo cambian las etiquetas og/twitter de la cabecera.
export const config = { matcher: '/' };

const TEAMS = new Set([
  'Los Angeles Lakers','Boston Celtics','Philadelphia 76ers','Golden State Warriors','San Antonio Spurs',
  'New York Knicks','Atlanta Hawks','Chicago Bulls','Detroit Pistons','Milwaukee Bucks','Oklahoma City Thunder',
  'Houston Rockets','Phoenix Suns','Portland Trail Blazers','Miami Heat','Utah Jazz','Sacramento Kings',
  'Cleveland Cavaliers','Washington Wizards','Denver Nuggets','Indiana Pacers','Dallas Mavericks','Brooklyn Nets',
  'Orlando Magic','Los Angeles Clippers','Toronto Raptors','Minnesota Timberwolves','Memphis Grizzlies',
  'Charlotte Hornets','New Orleans Pelicans',
]);
const nick = n => n.endsWith('Trail Blazers') ? 'Trail Blazers' : n.split(' ').slice(-1)[0];
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default async function middleware(request) {
  const url = new URL(request.url);
  const t1 = url.searchParams.get('t1'), t2 = url.searchParams.get('t2');
  if (!TEAMS.has(t1) || !TEAMS.has(t2) || t1 === t2) return;
  try {
    const res = await fetch(new URL('/index.html', url));
    if (!res.ok) return;
    let html = await res.text();
    const img = `${url.origin}/api/og?${new URLSearchParams({ t1, t2 })}`;
    const page = `${url.origin}/?${new URLSearchParams({ tab: 'comparar', t1, t2 })}`;
    const title = `${nick(t1)} vs ${nick(t2)}: ¿qué franquicia es mejor en la historia de la NBA?`;
    const desc = `Cara a cara de ${t1} y ${t2} en el ranking histórico de la mejor franquicia de la NBA: puntos, anillos, MVP, playoffs y más.`;
    const alt = `Comparación entre ${t1} y ${t2} en el ranking histórico de la NBA`;
    const set = (attr, key, value) => {
      const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
      html = html.replace(re, `$1${esc(value)}$2`);
    };
    set('property', 'og:title', title); set('name', 'twitter:title', title);
    set('property', 'og:description', desc); set('name', 'twitter:description', desc);
    set('property', 'og:image', img); set('name', 'twitter:image', img);
    set('property', 'og:image:alt', alt); set('name', 'twitter:image:alt', alt);
    set('property', 'og:url', page);
    return new Response(html, {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600' },
    });
  } catch {
    return;
  }
}
