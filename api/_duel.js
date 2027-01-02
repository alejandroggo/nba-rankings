// Piezas de la imagen de cada duelo (la usa api/og.js). El guion bajo evita que Vercel la publique como ruta.

export const LOGO_IDS = {
  'Los Angeles Lakers':'lal','Boston Celtics':'bos','Philadelphia 76ers':'phi','Golden State Warriors':'gsw',
  'San Antonio Spurs':'sa','New York Knicks':'ny','Atlanta Hawks':'atl','Chicago Bulls':'chi','Detroit Pistons':'det',
  'Milwaukee Bucks':'mil','Oklahoma City Thunder':'okc','Houston Rockets':'hou','Phoenix Suns':'phx',
  'Portland Trail Blazers':'por','Miami Heat':'mia','Utah Jazz':'utah','Sacramento Kings':'sac',
  'Cleveland Cavaliers':'cle','Washington Wizards':'wsh','Denver Nuggets':'den','Indiana Pacers':'ind',
  'Dallas Mavericks':'dal','Brooklyn Nets':'bkn','Orlando Magic':'orl','Los Angeles Clippers':'lac',
  'Toronto Raptors':'tor','Minnesota Timberwolves':'min','Memphis Grizzlies':'mem','Charlotte Hornets':'cha',
  'New Orleans Pelicans':'no',
};
const ACCENT = '#1a56db', TEXT = '#111827', MUTED = '#6b7280', BORDER = '#e5e7eb';
const nick = n => n.endsWith('Trail Blazers') ? 'Trail Blazers' : n.split(' ').slice(-1)[0];
const f1 = v => new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
const h = (type, style, children) => ({ type, props: { style: { display: 'flex', ...style }, children } });

const STATS = [
  { label: 'Anillos', get: d => d.champ ?? 0, fmt: v => String(v) },
  { label: 'MVP', get: d => d.mvp ?? 0, fmt: v => String(v) },
  { label: 'Temporadas en playoffs', get: d => d.anos_po ?? 0, fmt: v => String(v) },
  { label: '% de victorias', get: d => (d.wl_pct ?? 0) * 100, fmt: v => f1(v) + ' %' },
];

export async function dataUri(url, type) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const b = new Uint8Array(await r.arrayBuffer());
    let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return `data:${type};base64,${btoa(s)}`;
  } catch { return null; }
}

export function card(a, b, la, lb) {
  const team = (t, logoSrc, align) => h('div', { flexDirection: 'column', alignItems: align, width: 440 }, [
    logoSrc ? { type: 'img', props: { src: logoSrc, width: 130, height: 130, style: { objectFit: 'contain' } } } : h('div', { width: 130, height: 130 }, []),
    h('div', { fontFamily: 'Bebas', fontSize: 64, lineHeight: 1, marginTop: 14, color: TEXT }, nick(t.nombre)),
    h('div', { fontSize: 26, color: MUTED, marginTop: 6 }, [
      h('span', { fontWeight: 700, color: t.win ? ACCENT : TEXT }, `#${t.rank}`),
      h('span', { marginLeft: 10 }, `· ${f1(t.puntos)} puntos`),
    ]),
  ]);
  const row = s => {
    const v1 = s.get(a), v2 = s.get(b);
    const c1 = v1 > v2 ? ACCENT : v1 < v2 ? MUTED : TEXT, c2 = v2 > v1 ? ACCENT : v2 < v1 ? MUTED : TEXT;
    return h('div', { alignItems: 'center', justifyContent: 'space-between', borderTop: `1px solid ${BORDER}`, height: 42 }, [
      h('div', { width: 260, fontSize: 30, fontWeight: 700, color: c1 }, s.fmt(v1)),
      h('div', { fontSize: 22, color: MUTED, textTransform: 'uppercase', letterSpacing: 2 }, s.label),
      h('div', { width: 260, justifyContent: 'flex-end', fontSize: 30, fontWeight: 700, color: c2 }, s.fmt(v2)),
    ]);
  };
  return h('div', { width: 1200, height: 630, background: '#ffffff', fontFamily: 'Inter', color: TEXT }, [h('div', { flexDirection: 'column', width: 1072, height: 550, marginLeft: 64, marginTop: 44 }, [
    h('div', { fontSize: 22, fontWeight: 700, color: ACCENT, letterSpacing: 3, textTransform: 'uppercase' }, '¿Cuál es la mejor franquicia de la historia de la NBA?'),
    h('div', { justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }, [
      team(a, la, 'flex-start'),
      h('div', { fontFamily: 'Bebas', fontSize: 56, color: MUTED }, 'vs'),
      team(b, lb, 'flex-end'),
    ]),
    h('div', { flexDirection: 'column', marginTop: 18, borderBottom: `1px solid ${BORDER}` }, STATS.map(row)),
    h('div', { justifyContent: 'space-between', marginTop: 'auto', fontSize: 20, color: MUTED }, [
      h('span', {}, 'mejor-franquicia-nba.alejandroggo.com'),
      h('span', { fontWeight: 700 }, 'Alejandro Gaitán'),
    ]),
  ])]);
}

// Imagen de la página de una franquicia: /api/og?t=Los+Angeles+Lakers
export function teamCard(t, logoSrc) {
  const fin = (t.champ ?? 0) + (t.finals ?? 0);
  const box = (v, l) => h('div', { flexDirection: 'column', width: 250 }, [
    h('div', { fontFamily: 'Bebas', fontSize: 84, lineHeight: 1, color: TEXT }, String(v)),
    h('div', { fontSize: 24, color: MUTED }, l),
  ]);
  return h('div', { width: 1200, height: 630, background: '#ffffff', fontFamily: 'Inter', color: TEXT }, [h('div', { flexDirection: 'column', width: 1072, height: 550, marginLeft: 64, marginTop: 44 }, [
    h('div', { fontSize: 22, fontWeight: 700, color: ACCENT, letterSpacing: 3, textTransform: 'uppercase' }, '¿Cuál es la mejor franquicia de la historia de la NBA?'),
    h('div', { alignItems: 'center', marginTop: 44 }, [
      logoSrc ? { type: 'img', props: { src: logoSrc, width: 200, height: 200, style: { objectFit: 'contain' } } } : h('div', { width: 200, height: 200 }, []),
      h('div', { flexDirection: 'column', marginLeft: 40 }, [
        h('div', { fontFamily: 'Bebas', fontSize: 92, lineHeight: 1 }, t.nombre),
        h('div', { fontSize: 36, color: MUTED, marginTop: 8 }, [h('span', { fontWeight: 700, color: ACCENT }, `#${t.rank}`), h('span', { marginLeft: 14 }, `· ${f1(t.puntos)} puntos`)]),
      ]),
    ]),
    h('div', { justifyContent: 'space-between', marginTop: 48, borderTop: `1px solid ${BORDER}`, paddingTop: 28 }, [
      box(t.champ ?? 0, t.champ === 1 ? 'Anillo' : 'Anillos'), box(fin, fin === 1 ? 'Final jugada' : 'Finales jugadas'), box(t.mvp ?? 0, 'MVP'), box(t.anos_po ?? 0, 'Años en playoffs'),
    ]),
    h('div', { justifyContent: 'space-between', marginTop: 'auto', fontSize: 20, color: MUTED }, [
      h('span', {}, 'mejor-franquicia-nba.alejandroggo.com'), h('span', { fontWeight: 700 }, 'Alejandro Gaitán'),
    ]),
  ])]);
}

export function pickTeam(data, n) {
  const live = data.franquicias.filter(d => !d.extinta).sort((x, y) => y.puntos - x.puntos);
  const i = live.findIndex(d => d.nombre === n);
  return i < 0 ? null : { ...live[i], rank: i + 1 };
}

export function pickTeams(data, n1, n2) {
  const live = data.franquicias.filter(d => !d.extinta).sort((x, y) => y.puntos - x.puntos).map((d, i) => ({ ...d, rank: i + 1 }));
  const a = live.find(d => d.nombre === n1), b = live.find(d => d.nombre === n2);
  if (!a || !b || a === b) return null;
  a.win = a.puntos > b.puntos; b.win = b.puntos > a.puntos;
  return [a, b];
}

export const fonts = async base => {
  const get = p => fetch(new URL(p, base)).then(r => r.arrayBuffer());
  const [bebas, i400, i700] = await Promise.all([get('/fonts/bebas-neue.woff'), get('/fonts/inter-400.woff'), get('/fonts/inter-700.woff')]);
  return [
    { name: 'Bebas', data: bebas, weight: 400, style: 'normal' },
    { name: 'Inter', data: i400, weight: 400, style: 'normal' },
    { name: 'Inter', data: i700, weight: 700, style: 'normal' },
  ];
};

