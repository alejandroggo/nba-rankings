// Cuentas del ranking que comparten la web (index.html) y las páginas de franquicia (api/franquicia.js):
// de dónde salen los puntos de cada equipo y cómo acabaría la temporada en cada escenario.
// Las fórmulas de cierre son las mismas que usa tools/duelo/duelo.py: si cambia una, cambia la otra.

export const ESTE = new Set(['Boston Celtics','Brooklyn Nets','New York Knicks','Philadelphia 76ers','Toronto Raptors',
  'Chicago Bulls','Cleveland Cavaliers','Detroit Pistons','Indiana Pacers','Milwaukee Bucks',
  'Atlanta Hawks','Charlotte Hornets','Miami Heat','Orlando Magic','Washington Wizards']);
const SINGULAR = new Set(['Miami Heat','Oklahoma City Thunder','Orlando Magic','Utah Jazz']);

export const nick = n => n.endsWith('Trail Blazers') ? 'Trail Blazers' : n.split(' ').slice(-1)[0];
export const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const singular = n => SINGULAR.has(n);
export const art = n => singular(n) ? 'el' : 'los';           // «los Lakers», «el Thunder»
export const con = (n, prep = '') => {                        // con('Miami Heat','a') → «al Heat»
  const a = art(n), k = nick(n);
  if (prep === 'a') return a === 'el' ? `al ${k}` : `a los ${k}`;
  if (prep === 'de') return a === 'el' ? `del ${k}` : `de los ${k}`;
  return `${a} ${k}`;
};
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ── Desglose ────────────────────────────────────────────────────────────────
// Cada línea: [etiqueta, cantidad, valor por unidad, puntos]. La suma de los cuatro grupos es el total.
export function desglose(f) {
  const n = k => +f[k] || 0;
  const L = (txt, cant, valor) => ({ txt, cant, valor, pts: cant * valor });
  const sinPO = n('anos') - n('anos_po') - n('play_in');      // quien cae en el play-in no lleva el −0,5
  const pct = (txt, v) => ({ txt, cant: v * 100, pct: true, valor: null, pts: v * 10 });
  const bal = (txt, w, l, v) => ({ txt, cant: w - l, signo: true, valor: v, pts: (w - l) * v });
  const g = [
    { id: 'anillos', nombre: 'Anillos', lineas: [L('Anillos', n('champ'), 15)] },
    { id: 'playoffs', nombre: 'Otras rondas de playoffs', lineas: [
      L('Finales perdidas', n('finals'), 10), L('Finales de conferencia perdidas', n('conf_fin'), 7),
      L('Semifinales de conferencia perdidas', n('conf_sf'), 5), L('Primeras rondas perdidas', n('primera_ronda'), 2),
      L('Caídas en el play-in', n('play_in'), .5),
      bal('Balance en playoffs (victorias − derrotas)', n('WINS'), n('LOSES'), .02), pct('% de victorias en playoffs', n('W-L%'))] },
    { id: 'regular', nombre: 'Temporada regular', lineas: [
      L('Temporadas con +80% de victorias', n('pct_80'), 5), L('Temporadas con +70%', n('pct_70'), 3),
      L('Temporadas con +50%', n('pct_50'), 1), L('Temporadas con menos del 20%', n('pct_menos20'), -.5),
      L('Temporadas sin playoffs ni play-in', sinPO, -.5), L('Copa NBA', n('copa'), 1),
      bal('Balance (victorias − derrotas)', n('wins'), n('loses'), .01), pct('% de victorias', n('wl_pct'))] },
    { id: 'premios', nombre: 'Premios', lineas: [
      L('MVP', n('mvp'), 3), L('DPOY', n('dpoy'), 1), L('ROY', n('roy'), 1), L('COY', n('coy'), 1),
      L('All-NBA', n('A-NBA'), .4), L('All-Star', n('A-STAR'), .1)] },
  ];
  g.forEach(x => { x.pts = x.lineas.reduce((s, l) => s + l.pts, 0); });
  return g;
}

// ── Escenarios de final de temporada ────────────────────────────────────────
export const RONDAS = [
  { id: 'fuera', txt: 'Fuera de los playoffs', pts: -.5, po: [0, 0] },
  { id: 'playin', txt: 'Cae en el play-in', pts: .5, po: [0, 0] },
  { id: '1R', txt: 'Cae en 1.ª ronda', pts: 2, po: [2, 4] },
  { id: 'semis', txt: 'Cae en semifinales de conferencia', pts: 5, po: [6, 6] },
  { id: 'finalconf', txt: 'Cae en la final de conferencia', pts: 7, po: [10, 8] },
  { id: 'finales', txt: 'Pierde las Finales', pts: 10, po: [14, 10] },
  { id: 'anillo', txt: 'Gana el anillo', pts: 15, po: [16, 6] },
];
export const PREMIOS = { MVP: 3, DPOY: 1, ROY: 1, COY: 1 };
const idx = id => RONDAS.findIndex(r => r.id === id);
const tramo = p => p >= .8 ? 5 : p >= .7 ? 3 : p >= .5 ? 1 : p < .2 ? -.5 : 0;

// teams: franquicias activas de rankings.json · base: base_temporada.json (cómo empezaron la temporada).
// Devuelve null si la temporada no está en marcha: base de otro año, o tramos y rondas ya sumados en el Sheet.
export function crearModelo(teams, base, temporada) {
  if (!base || base.temporada !== temporada) return null;
  const T = {};
  for (const f of teams) {
    const b = base.equipos[f.nombre]; if (!b) return null;
    const w = f.wins - b[0], l = f.loses - b[1];
    const tr = (+f.pct_80 || 0) + (+f.pct_70 || 0) + (+f.pct_50 || 0);
    if (w < 0 || l < 0 || w + l > 82 || f.anos !== b[2] || f.anos_po !== b[3] || tr !== b[4]) return null;
    T[f.nombre] = { f, w, l, p: w + l ? w / (w + l) : .5 };
  }
  const names = Object.keys(T);
  if (!names.some(n => T[n].w + T[n].l)) return null;         // aún no se ha jugado nada
  const puesto = n => 1 + names.filter(m => ESTE.has(m) === ESTE.has(n) && T[m].p > T[n].p).length;
  const rondaHoy = n => { const s = puesto(n); return s <= 6 ? '1R' : s <= 10 ? 'playin' : 'fuera'; };

  function cierre(n, ronda, extra = 0) {
    const { f, w, l, p } = T[n], rem = 82 - w - l, r = RONDAS[idx(ronda)];
    const fw = rem * p, fl = rem * (1 - p), W = f.wins + fw, Lo = f.loses + fl;
    const reg = .01 * (fw - fl) + 10 * (W / (W + Lo) - f.wl_pct);
    const PW = f.WINS + r.po[0], PL = f.LOSES + r.po[1];
    const po = .02 * (r.po[0] - r.po[1]) + 10 * (PW / (PW + PL) - f['W-L%']);
    return f.puntos + reg + tramo(p) + r.pts + po + extra;
  }
  // La ronda más baja que le basta al de abajo. El de arriba llega a lo que le da su puesto de hoy;
  // si así no basta, se prueba con él cayendo antes.
  function escenario(a, b) {
    const [A, B] = T[a].f.puntos < T[b].f.puntos ? [a, b] : [b, a];
    const busca = rb => RONDAS.find(r => cierre(A, r.id) > cierre(B, rb))?.id;
    const tope = rondaHoy(B);
    for (let i = idx(tope); i >= 0; i--) {
      const rb = RONDAS[i].id, ra = busca(rb);
      if (ra) return { A, B, ra, rb, posible: true, ca: cierre(A, ra), cb: cierre(B, rb) };
    }
    return { A, B, ra: 'anillo', rb: 'fuera', posible: false, ca: cierre(A, 'anillo'), cb: cierre(B, 'fuera') };
  }
  return { T, puesto, rondaHoy, cierre, escenario };
}

// «Qué tiene que pasar», en una frase
export function frase(e) {
  const s = singular(e.A), sb = singular(e.B);
  if (!e.posible) return `Ni con un anillo ${s ? 'le' : 'les'} alcanza esta temporada.`;
  const q = { playin: 'llegar al play-in', '1R': 'entrar en playoffs', semis: 'llegar a semifinales de conferencia',
    finalconf: 'llegar a la final de conferencia', finales: 'llegar a las Finales', anillo: 'ganar el anillo' }[e.ra];
  const r = { fuera: `${con(e.B)} se ${sb ? 'quede' : 'queden'} fuera incluso del play-in`, playin: `${con(e.B)} no ${sb ? 'pase' : 'pasen'} del play-in`,
    '1R': `${con(e.B)} no ${sb ? 'pase' : 'pasen'} de 1.ª ronda` }[e.rb];
  return q ? `${s ? 'Necesita' : 'Necesitan'} ${q} y que ${r}.` : `Con el ritmo actual ya ${s ? 'le' : 'les'} basta, siempre que ${r}.`;
}

// Combinaciones imposibles del simulador (devuelve el motivo, o '' si vale)
export function incompatible(a, ra, pa, b, rb, pb) {
  if (pa && pa === pb) return `El ${pa} solo lo puede ganar un equipo.`;
  if (ra === 'anillo' && rb === 'anillo') return 'Solo un equipo puede ganar el anillo.';
  const i = idx(ra), j = idx(rb), misma = ESTE.has(a) === ESTE.has(b);
  if (misma && i >= 5 && j >= 5) return 'Son de la misma conferencia: no pueden llegar los dos a las Finales.';
  if (misma && ra === 'finalconf' && rb === 'finalconf') return 'Son de la misma conferencia: solo uno puede perder esa final.';
  if (!misma && ra === 'finales' && rb === 'finales') return 'Solo un equipo puede perder las Finales.';
  return '';
}

// Duelos abiertos: equipos consecutivos a 5 puntos o menos (lo que da caer en semifinales de conferencia)
export const DUELO_MAX = 5;
export function duelosAbiertos(teams) {
  const s = [...teams].sort((a, b) => b.puntos - a.puntos);
  return s.slice(1).map((d, i) => ({ arriba: s[i], abajo: d, puesto: i + 1, gap: s[i].puntos - d.puntos }))
    .filter(d => d.gap <= DUELO_MAX).sort((x, y) => x.gap - y.gap);
}
