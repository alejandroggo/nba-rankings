// Página propia de cada franquicia: /franquicia/los-angeles-lakers (vercel.json la manda aquí con ?slug=…).
// Sale ya escrita en el HTML (se lee sin JavaScript y Google la indexa) con los datos del último despliegue.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LOGO_IDS } from './_duel.js';
import { slug, nick, con, cap, singular, desglose, crearModelo, frase } from '../modelo.js';

const SITE = 'https://mejor-franquicia-nba.alejandroggo.com';
const leer = f => JSON.parse(readFileSync(join(process.cwd(), f), 'utf8'));
const nf = d => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const f0 = v => nf(0).format(v), f1 = v => nf(1).format(v);
const num = v => { const r = Math.round(v * 100) / 100; return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(r); };
const sgn = v => { const a = Math.abs(v), d = a < .05 && a >= .005 ? 2 : 1, t = nf(d).format(a); return /^0,0+$/.test(t) ? '0,0' : (v > 0 ? '+' : '−') + t; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const logo = (n, px) => `https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/500/${LOGO_IDS[n]}.png&amp;w=${px}&amp;h=${px}`;
const img = (n, s) => `<img src="${logo(n, s * 2)}" alt="" width="${s}" height="${s}">`;
const url = n => `/franquicia/${slug(n)}`;
const fecha = iso => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Toronto' });

let cache;
function datos() {
  if (cache) return cache;
  const r = leer('rankings.json'), h = leer('historico.json');
  let base = null; try { base = leer('base_temporada.json'); } catch {}
  const teams = r.franquicias.map(f => ({ ...f, nombre: f.nombre.trim() })).sort((a, b) => b.puntos - a.puntos);
  teams.forEach((f, i) => { f.rank = i + 1; f.grupos = desglose(f); });
  const d = new Date(r.actualizado), temporada = d.getFullYear() + (d.getMonth() >= 6 ? 1 : 0);
  return (cache = { teams, temporada, hist: h.snapshots, act: r.actualizado, modelo: crearModelo(teams, base, temporada) });
}

function evolucion(f, { hist, temporada }) {
  const p = hist.filter(s => s.year !== temporada).slice(-6).map(s => {
    const o = [...s.data].sort((a, b) => b.puntos - a.puntos), i = o.findIndex(x => x.nombre === f.nombre);
    return i < 0 ? null : { l: String(s.year), v: o[i].puntos, r: i + 1 };
  }).filter(Boolean);
  p.push({ l: 'Hoy', v: f.puntos, r: f.rank });
  const min = Math.min(...p.map(x => x.v)), max = Math.max(...p.map(x => x.v)), span = Math.max(max - min, 1);
  const x = i => (i + .5) / p.length * 100, y = v => 82 - (v - min) / span * 52;   // % del alto
  const pts = p.map((q, i) => `${x(i).toFixed(2)},${y(q.v).toFixed(2)}`), k = p.length - 1;
  return { p, html: `<div class="evo" role="img" aria-label="${esc(p.map(q => `${q.l}: ${f1(q.v)} puntos, puesto ${q.r}`).join('; '))}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.slice(0, k).join(' ')}"/><polyline class="live" points="${pts.slice(k - 1).join(' ')}"/></svg>
    ${p.map((q, i) => `<span class="pt" style="left:${x(i).toFixed(2)}%;top:${y(q.v).toFixed(2)}%"><b>${f1(q.v)}</b></span>`).join('')}
  </div><div class="evo-x" aria-hidden="true">${p.map(q => `<span><b>${q.l}</b>#${q.r}</span>`).join('')}</div>` };
}

// Puesto al final de cada temporada, desde la primera de la franquicia
function historia(f, { hist, temporada }) {
  const p = hist.filter(s => s.year !== temporada).map(s => { const x = s.data.find(d => d.nombre === f.nombre); return x && { y: s.year, v: x.puntos, r: x.rank, n: s.data.length, off: x.sinEquipo }; }).filter(Boolean);
  p.push({ y: temporada, v: f.puntos, r: f.rank, n: 30, hoy: true });
  const k = p.length - 1, x = i => i / k * 100, max = Math.max(...p.map(q => q.r)), min = Math.min(...p.map(q => q.r)), sp = Math.max(max - min, 1);
  const y = r => 8 + (r - min) / sp * 84, lab = q => q.hoy ? 'hoy' : String(q.y);
  const tramo = r => { const a = p.filter(q => q.r === r); return a.length === 1 ? (a[0].hoy ? 'hoy' : `en ${a[0].y}`) : `${a.length} temporadas, la última ${a[a.length - 1].hoy ? 'hoy' : `en ${a[a.length - 1].y}`}`; };
  const ticks = p.map((q, i) => ({ q, i })).filter(({ q, i }) => i === 0 || i === k || (q.y % (k > 45 ? 20 : 10) === 0 && x(i) > 20 && x(i) < 84));
  return `<div class="his" role="img" aria-label="Puesto de ${esc(nick(f.nombre))} al final de cada temporada desde ${p[0].y}. Mejor puesto: ${min}. Peor: ${max}."><span class="hy" style="top:${y(min)}%">#${min}</span>${max > min ? `<span class="hy" style="top:${y(max)}%">#${max}</span>` : ''}
    <div class="hp"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M0 ${y(min)}H100${max > min ? `M0 ${y(max)}H100` : ''}"/><polyline points="${p.map((q, i) => `${x(i).toFixed(2)},${y(q.r).toFixed(2)}`).join(' ')}"/></svg></div></div>
  <div class="hx" aria-hidden="true">${ticks.map(({ q, i }) => `<span style="left:${x(i).toFixed(2)}%"${i === 0 ? ' class="a"' : i === k ? ' class="z"' : ''}>${q.hoy ? 'Hoy' : q.y}</span>`).join('')}</div>
  <p class="hs"><b>Mejor puesto: #${min}</b> (${tramo(min)})${max > min ? ` · <b>Peor: #${max}</b> (${tramo(max)})` : ''}</p>
  <details class="grp"><summary><span class="gn">Ver todos los años</span></summary><table><thead><tr><th>Temporada</th><th>Puntos</th><th>Cambio</th><th>Puesto</th></tr></thead><tbody>${p.map((q, i) => `<tr><td>${q.y - 1}-${String(q.y).slice(2)}${q.hoy ? ' (hoy)' : q.off ? ' (sin equipo)' : ''}</td><td>${f1(q.v)}</td><td>${i ? sgn(q.v - p[i - 1].v) : '—'}</td><td>#${q.r} de ${q.n}</td></tr>`).reverse().join('')}</tbody></table></details>`;
}

function desgloseHTML(f, teams) {
  const pos = f.grupos.map(g => Math.max(0, g.pts)), tot = pos.reduce((a, b) => a + b, 0);
  const puesto = i => 1 + teams.filter(t => t.grupos[i].pts > f.grupos[i].pts + 1e-9).length;
  const valor = l => l.pct ? '×10' : sgnv(l.valor);
  const cant = l => l.pct ? f1(l.cant) + ' %' : l.signo ? (l.cant > 0 ? '+' : l.cant < 0 ? '−' : '') + f0(Math.abs(l.cant)) : f0(l.cant);
  const sgnv = v => (v < 0 ? '−' : '+') + num(Math.abs(v));
  return `<div class="bar" aria-hidden="true">${f.grupos.map((g, i) => pos[i] > 0 ? `<i class="g-${g.id}" style="flex-grow:${(pos[i] / tot * 100).toFixed(2)}" title="${g.nombre}: ${f1(g.pts)} puntos"></i>` : '').join('')}</div>
  ${f.grupos.map((g, i) => `<details class="grp"><summary><i class="sw g-${g.id}"></i><span class="gn">${g.nombre}<small>#${puesto(i)} de ${teams.length}</small></span><span class="gp">${g.pts > 0 ? f0(g.pts / f.puntos * 100) + ' %' : ''}</span><b class="gv">${f1(g.pts)}</b></summary>
    <table><thead><tr><th>Logro</th><th>Cantidad</th><th>Valor</th><th>Puntos</th></tr></thead><tbody>${
      g.lineas.filter(l => l.cant).map(l => `<tr><td>${l.txt}</td><td>${cant(l)}</td><td>${valor(l)}</td><td>${f1(l.pts).replace('-', '−')}</td></tr>`).join('') || '<tr><td colspan="4">Ninguno todavía</td></tr>'
    }</tbody></table></details>`).join('')}`;
}

function rival(f, o, modelo) {
  const delante = o.puntos > f.puntos, [B, A] = delante ? [o, f] : [f, o], gap = Math.abs(o.puntos - f.puntos);
  const e = modelo?.escenario(A.nombre, B.nombre);
  return `<article class="riv"><div class="riv-h">${img(o.nombre, 40)}<div><small>${delante ? 'Por delante' : 'Por detrás'} · #${o.rank}</small><a href="${url(o.nombre)}">${esc(o.nombre)}</a></div><b>${gap < 1 ? num(gap) : f1(gap)}<small>pts</small></b></div>
    ${e ? e.posible ? `<p><strong>Para que ${con(A.nombre)} ${singular(A.nombre) ? 'adelante' : 'adelanten'} ${con(B.nombre, 'a')} esta temporada.</strong> ${frase(e)}</p>` : `<p>Ni con un anillo ${singular(A.nombre) ? 'adelantaría' : 'adelantarían'} ${con(A.nombre)} ${con(B.nombre, 'a')} esta temporada.</p>` : ''}
    <a class="lnk" href="/?${new URLSearchParams({ tab: 'comparar', t1: f.nombre, t2: o.nombre }).toString().replace(/&/g, '&amp;')}">Comparar ${esc(nick(f.nombre))} y ${esc(nick(o.nombre))} →</a></article>`;
}

export function pagina(s) {
  const D = datos(), { teams, modelo } = D, f = teams.find(t => slug(t.nombre) === s);
  if (!f) return null;
  const n = f.nombre, k = nick(n), sing = singular(n), v = key => +f[key] || 0;
  const evo = evolucion(f, D), jul = evo.p[evo.p.length - 2], dif = jul ? f.puntos - jul.v : null;
  const t = modelo?.T[n], anillos = v('champ'), fin = anillos + v('finals');
  const title = `${n}: #${f.rank} en el ranking de la mejor franquicia de la historia de la NBA`;
  const desc = `${cap(con(n))} ${sing ? 'suma' : 'suman'} ${f1(f.puntos)} puntos: ${anillos} ${anillos === 1 ? 'anillo' : 'anillos'}, ${fin} ${fin === 1 ? 'Final' : 'Finales'} de la NBA y playoffs en ${v('anos_po')} de ${v('anos')} temporadas. De dónde salen y qué necesita${sing ? '' : 'n'} para subir.`;
  const page = SITE + url(n), og = `${SITE}/api/og?${new URLSearchParams({ t: n })}`;
  const kpi = (val, lab, sub = '') => `<div class="kpi"><b>${val}</b><span>${lab}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const vec = [teams[f.rank - 2], teams[f.rank]].filter(Boolean);
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ranking', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: n, item: page }] };
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8">
<script>(function(){var t;try{t=localStorage.getItem('ag-theme')}catch(e){}document.documentElement.setAttribute('data-theme',t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));})();</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${page}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="icon" type="image/x-icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="Alejandro Gaitán · La otra NBA">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${page}">
<meta property="og:image" content="${esc(og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(og)}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-1DPQCDCPM1"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-1DPQCDCPM1');</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&amp;family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/franquicia.css"></head>
<body>
<header><div class="wrap top"><a class="back" href="/">← Ranking completo</a><button type="button" class="btn" id="tema" aria-label="Cambiar entre modo claro y oscuro">Tema</button></div>
<div class="wrap hero">${img(n, 96)}<div><p class="eye">#${f.rank} de ${teams.length} · Ranking histórico</p><h1>${esc(n)}</h1>
<p class="pts"><b>${f1(f.puntos)}</b> puntos${dif == null ? '' : ` <span class="dif ${Math.abs(dif) < .005 ? '' : dif > 0 ? 'up' : 'dn'}">${sgn(dif)} desde el 1 de julio</span>`}</p></div></div></header>
<main class="wrap">
<section class="kpis">${kpi(anillos, anillos === 1 ? 'anillo' : 'anillos')}${kpi(fin, fin === 1 ? 'Final jugada' : 'Finales jugadas', `${v('finals')} ${v('finals') === 1 ? 'perdida' : 'perdidas'}`)}${kpi(v('mvp'), 'MVP')}${kpi(f1(v('pct_po')) + ' %', 'años en playoffs', `${v('anos_po')} de ${v('anos')}`)}${t ? kpi(f1(t.p * 100) + ' %', 'victorias esta temporada', `${t.w}-${t.l} · #${modelo.puesto(n)} de su conferencia`) : ''}</section>
<section class="card"><h2>De dónde salen sus puntos</h2><p class="sub">Toca cada bloque para ver el detalle. El puesto compara ese bloque con el de las otras 29 franquicias.</p>${desgloseHTML(f, teams)}</section>
<section class="card"><h2>Su puesto en la historia</h2><p class="sub">Al final de cada temporada, entre las franquicias que existían ese año</p>${historia(f, D)}</section>
<section class="card"><h2>Últimos años</h2><p class="sub">Puntos y puesto al final de cada temporada y hoy (tramo discontinuo)</p>${evo.html}</section>
<section><h2>Sus rivales más cercanos</h2><div class="rivs">${vec.map(o => rival(f, o, modelo)).join('')}</div>${modelo ? `<p class="note">Cálculo con la temporada regular al ritmo actual y sin contar premios. <a href="/?tab=duelos">Prueba otros escenarios</a>.</p>` : ''}</section>
<aside class="cta"><img src="/la-otra-nba.png" alt="" width="64" height="64"><div><h2>Suscríbete a La otra NBA</h2><p>La newsletter de Alejandro Gaitán sobre la NBA en español. Gratis, en tu correo.</p></div><a href="https://alejandroggo.com/subscribe?utm_source=mejor-franquicia-nba&amp;utm_medium=web&amp;utm_campaign=franquicia" target="_blank" rel="noopener">Suscribirme</a></aside>
<nav aria-label="Todas las franquicias"><h2>Todas las franquicias</h2><div class="all">${teams.map(o => `<a href="${url(o.nombre)}"${o === f ? ' aria-current="page"' : ''}><span>#${o.rank}</span>${img(o.nombre, 24)}${esc(nick(o.nombre))}</a>`).join('')}</div></nav>
</main>
<footer><div class="wrap"><span>Datos a ${fecha(D.act)} · © Alejandro Gaitán</span><span><a href="https://x.com/alejandroggo">X</a><a href="https://bsky.app/profile/alejandroggo.com">Bluesky</a><a href="https://portfolio.alejandroggo.com/">Portfolio</a></span></div></footer>
<script>document.getElementById('tema').onclick=function(){var h=document.documentElement,t=h.dataset.theme==='dark'?'light':'dark';h.dataset.theme=t;try{localStorage.setItem('ag-theme',t)}catch(e){}};</script>
</body></html>`;
}

export function GET(req) {
  const u = new URL(req.url, SITE);
  const s = (u.searchParams.get('slug') || u.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
  const html = pagina(s);
  if (!html) return new Response(null, { status: 302, headers: { location: '/' } });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600' } });
}
