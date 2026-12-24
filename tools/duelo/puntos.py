#!/usr/bin/env python3
"""Imagen de los tuits de PUNTOS del ranking de la mejor franquicia de la historia.

Dos modos:
    python puntos.py duelo Raptors Clippers [--dias 3]
        Dos equipos, su distancia hoy y cómo ha cambiado en los últimos días
        (sirve para el duelo más ajustado, un cambio de puesto o la carrera por el #1).
    python puntos.py temporada [--n 5]
        Los que más puntos suman y más restan esta temporada.

Opciones comunes: --titulo, --subtitulo, --json (rankings.json local), --out.
Para comparar con días anteriores usa el historial de git del repo (o la API de GitHub si no hay repo).
"""
import argparse, json, os, subprocess, sys, urllib.request, datetime
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.patches import FancyBboxPatch
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from duelo import EQ, cargar, buscar, fmt, AQUI, FUENTE

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
API = 'https://api.github.com/repos/alejandroggo/nba-rankings/commits?path=rankings.json&per_page=1&until='
RAW = 'https://raw.githubusercontent.com/alejandroggo/nba-rankings/{}/rankings.json'
TXT='#191919'; SUB='#555555'; CARD='#f4f4f4'; VERDE='#1f8a4c'; ROJO='#c0392b'; GRIS='#9a9a9a'
MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']

def get(url):
    try:
        with urllib.request.urlopen(url, timeout=20) as r: return r.read()
    except Exception:
        return subprocess.run(['curl','-sf','-m','20',url],capture_output=True,check=True).stdout

def json_de(fecha):
    """rankings.json tal como estaba al final del día `fecha` (hora UTC)."""
    hasta = f'{fecha.isoformat()}T23:59:59Z'
    try:
        sha = subprocess.run(['git','-C',RAIZ,'log','-1',f'--until={hasta}','--format=%H','--','rankings.json'],
                             capture_output=True,text=True,check=True).stdout.strip()
        if sha:
            return json.loads(subprocess.run(['git','-C',RAIZ,'show',f'{sha}:rankings.json'],capture_output=True,check=True).stdout)
    except Exception:
        pass
    sha = json.loads(get(API+hasta))[0]['sha']
    return json.loads(get(RAW.format(sha)))

def por_nombre(D): return {x['nombre'].strip():x for x in D['franquicias']}
def puestos(d): return {n:i+1 for i,n in enumerate(sorted(d, key=lambda n:-d[n]['puntos']))}
def fecha_de(D):
    return datetime.datetime.fromisoformat(D['actualizado'].replace('Z','+00:00')).astimezone(
        datetime.timezone(datetime.timedelta(hours=-5))).date()
def fecha_txt(f): return f'{f.day} {MESES[f.month-1]} {f.year}'
def pts(v, d=None):
    a = abs(v)
    if d is None: d = 3 if a < 0.1 else 2 if a < 1 else 1
    return fmt(v, d)

def lienzo(titulo, subtitulo, nota):
    for f in os.listdir(os.path.join(AQUI,'fuentes')):
        if f.endswith('.otf'): fm.fontManager.addfont(os.path.join(AQUI,'fuentes',f))
    plt.rcParams.update({'font.family':'Inter'})
    fig = plt.figure(figsize=(16,9),dpi=100,facecolor='white')
    ax = fig.add_axes([0,0,1,1]); ax.set_xlim(0,16); ax.set_ylim(0,9); ax.axis('off')
    ax.text(0.8,7.75,titulo,fontsize=34,fontweight='bold',color=TXT,va='bottom')
    ax.text(0.8,7.25,subtitulo,fontsize=19,color=SUB,va='bottom')
    lax = fig.add_axes([0.875,0.785,0.09,0.15]); lax.imshow(Image.open(os.path.join(AQUI,'logo-la-otra-nba.png'))); lax.axis('off')
    ax.text(0.8,0.55,nota,fontsize=12,color=SUB)
    return fig, ax

def escudo(ax, n, cx, cy, maxw=1.5, maxh=1.15):
    ruta = os.path.join(AQUI,'logos',EQ[n][0].lower()+'.png')
    im = Image.open(ruta).convert('RGBA'); w,h = im.size; k = min(maxw/w, maxh/h)
    ax.imshow(im, extent=(cx-w*k/2,cx+w*k/2,cy-h*k/2,cy+h*k/2), zorder=5, interpolation='lanczos')
    ax.set_xlim(0,16); ax.set_ylim(0,9); ax.set_aspect('auto')

def guardar(fig, out):
    if os.path.dirname(out): os.makedirs(os.path.dirname(out), exist_ok=True)
    fig.savefig(out, facecolor='white'); print('PNG:', out)

def modo_duelo(o, D, now):
    hoy = fecha_de(D); antes = hoy - datetime.timedelta(days=o.dias)
    old = por_nombre(json_de(antes))
    n1 = buscar(o.equipo1, now); n2 = buscar(o.equipo2, now)
    B, A = (n1,n2) if now[n1]['puntos'] > now[n2]['puntos'] else (n2,n1)   # B arriba
    p, p0 = puestos(now), puestos(old)
    gap = now[B]['puntos']-now[A]['puntos']; gap0 = old[B]['puntos']-old[A]['puntos']
    cambio = gap0 < 0
    print(f'{B} #{p[B]} {now[B]["puntos"]:.3f} · {A} #{p[A]} {now[A]["puntos"]:.3f} · distancia {gap:.3f} (hace {o.dias} días {gap0:.3f})')

    sa, sb = EQ[A][1], EQ[B][1]
    titulo = o.titulo or (f'Duelo por el #{p[B]}' if p[A]==p[B]+1 else f'{sb} contra {sa}')
    nota = f'Comparado con el {fecha_txt(antes)}. Datos del {fecha_txt(hoy)}. Fuente: {FUENTE}'
    fig, ax = lienzo(titulo, o.subtitulo or 'Ranking de la mejor franquicia de la historia de la NBA', nota)

    def card(y, n):
        ax.add_patch(FancyBboxPatch((0.8,y),8.2,1.5,boxstyle='round,pad=0,rounding_size=0.18',fc=CARD,ec='none'))
        ax.add_patch(FancyBboxPatch((0.8,y),0.22,1.5,boxstyle='round,pad=0,rounding_size=0.1',fc=EQ[n][3],ec='none'))
        ax.text(1.85,y+0.75,f'#{p[n]}',fontsize=36,fontweight='bold',color=TXT,va='center',ha='center')
        escudo(ax,n,3.25,y+0.75)
        ax.text(4.1,y+0.95,n,fontsize=23,fontweight='bold',color=TXT,va='center')
        ax.text(4.1,y+0.42,f'{fmt(now[n]["puntos"])} pts',fontsize=18,color=SUB,va='center')
        d = now[n]['puntos']-old[n]['puntos']
        txt = '=' if abs(d) < 0.0005 else f'{"+" if d>0 else "−"}{pts(abs(d))}'
        ax.text(8.7,y+0.75,txt,fontsize=20,fontweight='bold',
                color=SUB if txt=='=' else VERDE if d>0 else ROJO,va='center',ha='right')
    card(4.9,B); card(2.3,A)
    ax.text(8.7,6.65,f'En {o.dias} días',fontsize=14,fontweight='bold',color=SUB,ha='right',va='center')

    # caja de la distancia
    col = VERDE
    ax.add_patch(FancyBboxPatch((10.2,2.3),5.2,4.1,boxstyle='round,pad=0,rounding_size=0.18',fc='white',ec=col,lw=2.5))
    ax.text(10.55,5.85,'Distancia',fontsize=20,fontweight='bold',color=col,va='center')
    ax.text(10.55,4.75,f'{pts(gap)} pts',fontsize=48,fontweight='bold',color=TXT,va='center')
    if cambio:
        linea = f'Hace {o.dias} días iban por delante\nlos {sa} ({pts(-gap0)} pts)'
    else:
        verbo = 'se acortan' if abs(gap) < abs(gap0) else 'se alargan' if abs(gap) > abs(gap0) else 'sigue igual'
        linea = f'Hace {o.dias} días: {pts(gap0)} pts\nLa distancia ' + {'se acortan':'se acorta','se alargan':'se alarga','sigue igual':'sigue igual'}[verbo]
    ax.text(10.55,3.35,linea,fontsize=17,fontweight='bold',color=SUB,va='center',linespacing=1.5)
    base = por_nombre(json.load(open(os.path.join(AQUI,'base_temporada.json'),encoding='utf-8')))
    def pct(n):
        w = now[n]['wins']-base[n]['wins']; l = now[n]['loses']-base[n]['loses']; return round(100*w/(w+l)) if w+l else 0
    ax.text(0.8,1.3,f'Esta temporada: {sb} {pct(B)}% de victorias · {sa} {pct(A)}%',fontsize=17,fontweight='bold',color=TXT)
    guardar(fig, o.out or f'puntos-{EQ[A][0]}-{EQ[B][0]}-{hoy.isoformat()}.png')

def modo_temporada(o, D, now):
    hoy = fecha_de(D)
    base = por_nombre(json.load(open(os.path.join(AQUI,'base_temporada.json'),encoding='utf-8')))
    delta = {n: now[n]['puntos']-base[n]['puntos'] for n in now}
    copa = {n: (now[n].get('copa') or 0)-(base[n].get('copa') or 0) for n in now}
    orden = sorted(now, key=lambda n:-delta[n])
    suben, bajan = orden[:o.n], orden[::-1][:o.n]
    for n in suben+bajan: print(f'{n:24} {delta[n]:+.3f}' + (' (Copa)' if copa[n] else ''))
    titulo = o.titulo or 'Quién sube y quién baja esta temporada'
    nota = f'Puntos ganados o perdidos desde el inicio de la temporada 2026-27. Datos del {fecha_txt(hoy)}. Fuente: {FUENTE}'
    fig, ax = lienzo(titulo, o.subtitulo or 'Ranking de la mejor franquicia de la historia de la NBA', nota)
    alto = 0.86; paso = 0.98 if o.n <= 5 else 4.9/o.n
    hay_copa = False
    for col,(lista,cab,color,x0) in enumerate([(suben,'Los que más suben',VERDE,0.8),(bajan,'Los que más bajan',ROJO,8.4)]):
        ax.text(x0,6.65,cab,fontsize=20,fontweight='bold',color=color,va='center')
        for i,n in enumerate(lista):
            y = 6.0-i*paso
            ax.add_patch(FancyBboxPatch((x0,y-alto/2),6.8,alto,boxstyle='round,pad=0,rounding_size=0.14',fc=CARD,ec='none'))
            escudo(ax,n,x0+0.6,y,maxw=0.85,maxh=0.68)
            star = '*' if copa[n] else ''
            hay_copa |= bool(copa[n])
            ax.text(x0+1.25,y,EQ[n][1]+star,fontsize=19,fontweight='bold',color=TXT,va='center')
            d = delta[n]
            ax.text(x0+6.55,y,f'{"+" if d>=0 else "−"}{pts(abs(d),2)} pts',fontsize=19,fontweight='bold',
                    color=VERDE if d>0 else ROJO,va='center',ha='right')
    if hay_copa:
        ax.text(0.8,1.15,'* Incluye la Copa NBA (1 punto)',fontsize=14,fontweight='bold',color=SUB)
    guardar(fig, o.out or f'puntos-temporada-{hoy.isoformat()}.png')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('modo', choices=['duelo','temporada'])
    ap.add_argument('equipo1', nargs='?'); ap.add_argument('equipo2', nargs='?')
    ap.add_argument('--dias', type=int, default=3); ap.add_argument('--n', type=int, default=5)
    ap.add_argument('--titulo'); ap.add_argument('--subtitulo'); ap.add_argument('--json'); ap.add_argument('--out')
    o = ap.parse_args()
    D = cargar(o.json); now = por_nombre(D)
    if o.modo == 'duelo':
        if not (o.equipo1 and o.equipo2): sys.exit('El modo duelo necesita dos equipos')
        modo_duelo(o, D, now)
    else:
        modo_temporada(o, D, now)

if __name__ == '__main__': main()
