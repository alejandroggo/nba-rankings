#!/usr/bin/env python3
"""Tarjeta de duelo del ranking de la mejor franquicia de la historia de la NBA.

Uso básico (dos equipos, en cualquier orden; vale nombre, apodo o siglas):
    python3 duelo.py Spurs Warriors

Opciones:
    --ronda-a R      ronda fija para el que persigue (fuera, playin, 1R, semis, finalconf, finales, anillo)
    --ronda-b R      hasta dónde llega como mucho el de arriba (por defecto, según su puesto de conferencia hoy)
    --premio-a T:N   premio para el que persigue, p. ej. MVP:Wembanyama (repetible)
    --premio-b T:N   premio para el de arriba (repetible). Tipos: MVP DPOY ROY COY ALLNBA ALLSTAR
    --titulo TXT     cambia el título
    --json RUTA      usa un rankings.json local en vez del de GitHub
    --out RUTA       dónde guardar el PNG (por defecto duelo-AAA-BBB-fecha.png en la carpeta actual)

Sin --ronda-a, busca la ronda más baja que le basta al que persigue. Si no le basta ni el anillo
con el de arriba en su sitio, prueba con el de arriba cayendo antes.
"""
import argparse, json, os, subprocess, sys, urllib.request, datetime
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Circle
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
URL = 'https://raw.githubusercontent.com/alejandroggo/nba-rankings/main/rankings.json'
FUENTE = 'mejor-franquicia-nba.alejandroggo.com'

# nombre: (siglas, apodo, artículo, color)
EQ = {
 'Atlanta Hawks':('ATL','Hawks','los','#E03A3E'), 'Boston Celtics':('BOS','Celtics','los','#007A33'),
 'Brooklyn Nets':('BKN','Nets','los','#000000'), 'Charlotte Hornets':('CHA','Hornets','los','#1D1160'),
 'Chicago Bulls':('CHI','Bulls','los','#CE1141'), 'Cleveland Cavaliers':('CLE','Cavaliers','los','#860038'),
 'Dallas Mavericks':('DAL','Mavericks','los','#00538C'), 'Denver Nuggets':('DEN','Nuggets','los','#0E2240'),
 'Detroit Pistons':('DET','Pistons','los','#C8102E'), 'Golden State Warriors':('GSW','Warriors','los','#1D428A'),
 'Houston Rockets':('HOU','Rockets','los','#CE1141'), 'Indiana Pacers':('IND','Pacers','los','#002D62'),
 'Los Angeles Clippers':('LAC','Clippers','los','#C8102E'), 'Los Angeles Lakers':('LAL','Lakers','los','#552583'),
 'Memphis Grizzlies':('MEM','Grizzlies','los','#5D76A9'), 'Miami Heat':('MIA','Heat','el','#98002E'),
 'Milwaukee Bucks':('MIL','Bucks','los','#00471B'), 'Minnesota Timberwolves':('MIN','Timberwolves','los','#0C2340'),
 'New Orleans Pelicans':('NOP','Pelicans','los','#0C2340'), 'New York Knicks':('NYK','Knicks','los','#006BB6'),
 'Oklahoma City Thunder':('OKC','Thunder','el','#007AC1'), 'Orlando Magic':('ORL','Magic','el','#0077C0'),
 'Philadelphia 76ers':('PHI','76ers','los','#006BB6'), 'Phoenix Suns':('PHX','Suns','los','#1D1160'),
 'Portland Trail Blazers':('POR','Trail Blazers','los','#E03A3E'), 'Sacramento Kings':('SAC','Kings','los','#5A2D81'),
 'San Antonio Spurs':('SAS','Spurs','los','#1a1a1a'), 'Toronto Raptors':('TOR','Raptors','los','#CE1141'),
 'Utah Jazz':('UTA','Jazz','el','#002B5C'), 'Washington Wizards':('WAS','Wizards','los','#002B5C'),
}
ESTE = {'ATL','BOS','BKN','CHA','CHI','CLE','DET','IND','MIA','MIL','NYK','ORL','PHI','TOR','WAS'}

# Fórmula de cierre (igual que escenarios.py)
RONDAS = ['fuera','playin','1R','semis','finalconf','finales','anillo']
RONDA = {'fuera':-0.5,'playin':0.5,'1R':2,'semis':5,'finalconf':7,'finales':10,'anillo':15}
PO = {'fuera':(0,0),'playin':(0,0),'1R':(2,4),'semis':(6,6),'finalconf':(10,8),'finales':(14,10),'anillo':(16,6)}
PREMIOS = {'MVP':3,'DPOY':1,'ROY':1,'COY':1,'ALLNBA':0.4,'ALLSTAR':0.1}
def tramo(p): return 5 if p>=.8 else 3 if p>=.7 else 1 if p>=.5 else -0.5 if p<.2 else 0
def tramo_txt(p): return 'tramo del 80%' if p>=.8 else 'tramo del 70%' if p>=.7 else 'tramo del 50%' if p>=.5 else 'tramo de menos del 20%' if p<.2 else 'sin tramo'

def cargar(ruta):
    if ruta: return json.load(open(ruta,encoding='utf-8'))
    try:
        with urllib.request.urlopen(URL, timeout=20) as r: return json.loads(r.read())
    except Exception:
        return json.loads(subprocess.run(['curl','-sf','-m','20',URL],capture_output=True,check=True).stdout)

def buscar(txt, nombres):
    t = txt.lower().strip()
    for n in nombres:
        a,ap,_,_ = EQ[n]
        if t in (n.lower(), a.lower(), ap.lower()): return n
    hits = [n for n in nombres if t in n.lower()]
    if len(hits)==1: return hits[0]
    sys.exit(f'No reconozco el equipo «{txt}»')

def fmt(v, d=1): return f'{v:.{d}f}'.replace('.',',')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('equipo1'); ap.add_argument('equipo2')
    ap.add_argument('--ronda-a', choices=RONDAS); ap.add_argument('--ronda-b', choices=RONDAS)
    ap.add_argument('--premio-a', action='append', default=[]); ap.add_argument('--premio-b', action='append', default=[])
    ap.add_argument('--titulo'); ap.add_argument('--json'); ap.add_argument('--out')
    o = ap.parse_args()

    D = cargar(o.json)
    now = {x['nombre'].strip():x for x in D['franquicias']}
    base = {x['nombre'].strip():x for x in json.load(open(os.path.join(AQUI,'base_temporada.json'),encoding='utf-8'))['franquicias']}
    fecha = datetime.datetime.fromisoformat(D['actualizado'].replace('Z','+00:00')).astimezone(datetime.timezone(datetime.timedelta(hours=-5))).date()

    def temp(n):
        w = now[n]['wins']-base[n]['wins']; l = now[n]['loses']-base[n]['loses']; return w,l
    def pct(n):
        w,l = temp(n); return w/(w+l) if w+l else 0.5
    orden = sorted(now, key=lambda n:-now[n]['puntos']); pos = {n:i+1 for i,n in enumerate(orden)}
    def semilla(n):
        conf = [m for m in now if (EQ[m][0] in ESTE)==(EQ[n][0] in ESTE)]
        return sorted(conf, key=lambda m:-pct(m)).index(n)+1
    def ronda_defecto(n):
        s = semilla(n); return '1R' if s<=6 else 'playin' if s<=10 else 'fuera'

    def premios(lista):
        out = []
        for p in lista:
            t,_,quien = p.partition(':'); t = t.upper().replace('-','')
            if t not in PREMIOS: sys.exit(f'Premio desconocido: {t}')
            out.append((t,quien.strip()))
        return out
    def cierre(n, ronda, extra=0):
        x = now[n]; w,l = temp(n); p = pct(n); rem = 82-w-l
        fw = rem*p; fl = rem*(1-p); W = x['wins']+fw; L = x['loses']+fl
        reg = 0.01*fw-0.01*fl+10*(W/(W+L)-x['wl_pct'])
        pw,pl = PO[ronda]; PW = x['WINS']+pw; PL = x['LOSES']+pl
        po = 0.02*pw-0.02*pl+10*(PW/(PW+PL)-x['W-L%'])
        return x['puntos']+reg+tramo(p)+RONDA[ronda]+po+extra

    n1 = buscar(o.equipo1, now); n2 = buscar(o.equipo2, now)
    A,B = (n1,n2) if now[n1]['puntos']<now[n2]['puntos'] else (n2,n1)   # A persigue a B
    pa, pb = premios(o.premio_a), premios(o.premio_b)
    ea, eb = sum(PREMIOS[t] for t,_ in pa), sum(PREMIOS[t] for t,_ in pb)

    rb_def = o.ronda_b or ronda_defecto(B)
    def busca(rb):
        if o.ronda_a: return o.ronda_a if cierre(A,o.ronda_a,ea)>cierre(B,rb,eb) else None
        for r in RONDAS:
            if cierre(A,r,ea)>cierre(B,rb,eb): return r
        return None
    rb = rb_def; ra = busca(rb); posible = ra is not None
    if not posible and not o.ronda_b:
        for r2 in reversed(RONDAS[:RONDAS.index(rb_def)]):
            if busca(r2): rb, ra = r2, busca(r2); posible = True; break
    if not posible:
        ra = o.ronda_a or 'anillo'; rb = rb_def if o.ronda_b else 'fuera'
    ca, cb = cierre(A,ra,ea), cierre(B,rb,eb)

    sa, sb = EQ[A][1], EQ[B][1]
    def de(n): return ('del ' if EQ[n][2]=='el' else 'de los ')+EQ[n][1]
    LA = {'fuera':f'{sa} al ritmo actual','playin':f'{sa} en el play-in','1R':f'{sa} en playoffs',
          'semis':f'{sa} en semifinales\nde conferencia','finalconf':f'{sa} en la final\nde conferencia',
          'finales':f'{sa} en las Finales','anillo':f'Anillo {de(A)}'}
    LB = {'fuera':f'{sb} fuera\ndel play-in','playin':f'{sb} sin pasar\ndel play-in','1R':f'{sb} sin pasar\nde 1.ª ronda',
          'semis':f'{sb} sin pasar\nde semifinales','finalconf':f'{sb} sin pasar de la\nfinal de conferencia',
          'finales':f'{sb} sin ganar\nel anillo','anillo':None}
    NOMBRE_P = {'MVP':'MVP','DPOY':'DPOY','ROY':'ROY','COY':'COY','ALLNBA':'All-NBA','ALLSTAR':'All-Star'}
    items = [(LA[ra],True)] + [(f'{NOMBRE_P[t]} de {q}' if q else f'{NOMBRE_P[t]} {de(A)}',True) for t,q in pa]
    items += [(f'{NOMBRE_P[t]} de {q}' if q else f'{NOMBRE_P[t]} {de(B)}',False) for t,q in pb]
    if LB[rb]: items.append((LB[rb],False))

    # Resumen por consola
    print(f'{A} #{pos[A]} {now[A]["puntos"]:.2f} ({temp(A)[0]}-{temp(A)[1]}, {pct(A):.3f}, {tramo_txt(pct(A))}, semilla {semilla(A)})')
    print(f'{B} #{pos[B]} {now[B]["puntos"]:.2f} ({temp(B)[0]}-{temp(B)[1]}, {pct(B):.3f}, {tramo_txt(pct(B))}, semilla {semilla(B)})')
    print(f'Escenario: {A} {ra} +{ea} / {B} {rb} +{eb} -> {ca:.2f} vs {cb:.2f} ({"pasa" if ca>cb else "NO pasa"})')
    print('Qué tiene que pasar: ' + ' · '.join(t.replace(chr(10),' ') for t,_ in items))
    for n in (A,B):
        p = pct(n)
        if any(abs(p-c)<0.02 for c in (.8,.7,.5)): print(f'  Ojo: {n} está a menos de 2 puntos de % de un corte de tramo ({p:.3f})')

    # ---- Dibujo ----
    for f in os.listdir(os.path.join(AQUI,'fuentes')):          # Inter incluida, por si el equipo no la tiene
        if f.endswith('.otf'): fm.fontManager.addfont(os.path.join(AQUI,'fuentes',f))
    plt.rcParams.update({'font.family':'Inter'})
    TXT='#191919'; SUB='#555555'; CARD='#f4f4f4'
    OK = '#1f8a4c' if posible else '#9a9a9a'
    fig = plt.figure(figsize=(16,9),dpi=100,facecolor='white')
    ax = fig.add_axes([0,0,1,1]); ax.set_xlim(0,16); ax.set_ylim(0,9); ax.axis('off')
    pueden = 'Puede' if EQ[A][2]=='el' else 'Pueden'
    titulo = o.titulo or (f'¿{pueden} {EQ[A][2]} {sa} subir al #{pos[B]}?' if pos[A]==pos[B]+1
                          else f'¿{pueden} {EQ[A][2]} {sa} adelantar a {EQ[B][2]} {sb}?')
    ax.text(0.8,7.75,titulo,fontsize=34,fontweight='bold',color=TXT,va='bottom')
    ax.text(0.8,7.25,'Ranking de la mejor franquicia de la historia de la NBA',fontsize=19,color=SUB,va='bottom')
    logo = Image.open(os.path.join(AQUI,'logo-la-otra-nba.png'))
    lax = fig.add_axes([0.875,0.785,0.09,0.15]); lax.imshow(logo); lax.axis('off')

    def escudo(n, cx, cy, maxw=1.5, maxh=1.15):
        ruta = os.path.join(AQUI,'logos',EQ[n][0].lower()+'.png')
        if os.path.exists(ruta):
            im = Image.open(ruta).convert('RGBA'); w,h = im.size; k = min(maxw/w, maxh/h)
            ax.imshow(im, extent=(cx-w*k/2,cx+w*k/2,cy-h*k/2,cy+h*k/2), zorder=5, interpolation='lanczos')
        else:
            ax.add_patch(Circle((cx,cy),0.52,fc=EQ[n][3],ec='none'))
            ax.text(cx,cy,EQ[n][0],fontsize=15,fontweight='bold',color='white',va='center',ha='center')
    def card(y, n):
        col = EQ[n][3]
        ax.add_patch(FancyBboxPatch((0.8,y),7.6,1.5,boxstyle='round,pad=0,rounding_size=0.18',fc=CARD,ec='none'))
        ax.add_patch(FancyBboxPatch((0.8,y),0.22,1.5,boxstyle='round,pad=0,rounding_size=0.1',fc=col,ec='none'))
        ax.text(1.85,y+0.75,f'#{pos[n]}',fontsize=36,fontweight='bold',color=TXT,va='center',ha='center')
        escudo(n,3.25,y+0.75)
        ax.text(4.1,y+0.95,n,fontsize=23,fontweight='bold',color=TXT,va='center')
        ax.text(4.1,y+0.42,f'{fmt(now[n]["puntos"])} pts',fontsize=18,color=SUB,va='center')
    card(4.9,B); card(2.3,A)
    ax.set_xlim(0,16); ax.set_ylim(0,9); ax.set_aspect('auto')
    ax.add_patch(FancyArrowPatch((8.7,3.05),(8.7,5.65),connectionstyle='arc3,rad=-0.45',
                 arrowstyle='-|>,head_length=0.9,head_width=0.55',lw=7,color=OK,mutation_scale=22))
    ax.text(9.25,4.35,f'{fmt(now[B]["puntos"]-now[A]["puntos"])} puntos\nde distancia',fontsize=15,fontweight='bold',color=SUB,va='center',ha='left',linespacing=1.4)

    alto = max(4.1, 1.45+1.0*len(items)); top = 2.3+alto
    ax.add_patch(FancyBboxPatch((10.9,2.3),4.5,alto,boxstyle='round,pad=0,rounding_size=0.18',fc='white',ec=OK,lw=2.5))
    ni = 'Ni así le alcanza' if EQ[A][2]=='el' else 'Ni así les alcanza'
    ax.text(11.25,top-0.55,'Qué tiene que pasar' if posible else ni,fontsize=20,fontweight='bold',color=OK,va='center')
    hueco = (alto-1.1) - 1.0*len(items)          # aire que sobra bajo la cabecera
    for i,(t,big) in enumerate(items):
        yy = top-1.45-hueco/3-i*1.0
        ax.add_patch(Circle((11.55,yy),0.26,fc=OK if big else 'white',ec=OK,lw=2))
        ax.text(11.55,yy-0.02,'✓',fontsize=15,fontweight='bold',color='white' if big else OK,ha='center',va='center',family='DejaVu Sans')
        ax.text(12.05,yy,t,fontsize=18 if big else 15.5,fontweight='bold',color=TXT if big else SUB,va='center',linespacing=1.2)

    ax.text(0.8,1.3,f'Al cierre: {sa} {fmt(ca)} – {sb} {fmt(cb)}',fontsize=17,fontweight='bold',color=TXT)
    meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']
    nota = (f'Temporada regular al ritmo actual ({sa} {round(100*pct(A))}% de victorias, {tramo_txt(pct(A))}). '
            f'Datos del {fecha.day} {meses[fecha.month-1]} {fecha.year}. Fuente: {FUENTE}')
    ax.text(0.8,0.55,nota,fontsize=12,color=SUB)

    out = o.out or f'duelo-{EQ[A][0]}-{EQ[B][0]}-{fecha.isoformat()}.png'
    if os.path.dirname(out): os.makedirs(os.path.dirname(out), exist_ok=True)
    fig.savefig(out, facecolor='white'); print('PNG:', out)

if __name__ == '__main__': main()
