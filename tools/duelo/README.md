# Tarjeta de duelo del ranking

Genera la tarjeta 16:9 de un duelo del ranking de la mejor franquicia de la historia: dos equipos, la distancia en puntos y qué tiene que pasar para que el de abajo adelante al de arriba al cierre de la temporada. Lleva los logos de los equipos y el de La otra NBA.

    python tools/duelo/duelo.py Spurs Warriors --premio-a MVP:Wembanyama
    python tools/duelo/duelo.py Raptors Nets --out C:\ruta\tarjeta.png

- Equipos en cualquier orden (nombre, apodo o siglas). Datos: `rankings.json` de la rama main en GitHub (`--json` para usar uno local).
- `--ronda-a` / `--ronda-b`: fuera, playin, 1R, semis, finalconf, finales, anillo. `--premio-a` / `--premio-b`: MVP, DPOY, ROY, COY, ALLNBA, ALLSTAR (repetibles, `TIPO:Jugador`).
- Sin `--ronda-a` busca la ronda más baja que le basta al de abajo. El de arriba llega como mucho a lo que le da su puesto de conferencia hoy; si no basta, prueba con él cayendo antes. Si nada basta, la tarjeta sale en gris.
- La consola imprime el escenario y la lista «Qué tiene que pasar», para que el texto del tuit diga lo mismo que la tarjeta.
- Cuentas: temporada regular al ritmo actual con su tramo (80/70/50%), ronda de playoffs (anillo 15, Finales 10, final de conferencia 7, semis 5, 1.ª ronda 2, play-in 0,5, fuera -0,5) más 0,02 por victoria de playoffs y -0,02 por derrota, y premios (MVP 3, DPOY/ROY/COY 1, All-NBA 0,4, All-Star 0,1). La temporada se cuenta desde `base_temporada.json` (rankings del 10 jul 2026).
- Necesita Python con `matplotlib` y `pillow`. La fuente Inter va en `fuentes/` (licencia OFL).
- Logos de equipo: PNG sacados de los SVG de gtkacz/nba-logo-api (MIT). Esta carpeta no se publica en la web (`.vercelignore`).

## Imagen de los tuits de puntos (`puntos.py`)

    python tools/duelo/puntos.py duelo Raptors Clippers [--dias 3]
    python tools/duelo/puntos.py temporada [--n 5]

- `duelo`: dos equipos, la distancia hoy y cómo ha cambiado en los últimos días (duelo más ajustado, cambio de puesto o carrera por el #1), con el % de victorias de esta temporada de cada uno.
- `temporada`: los que más puntos suman y los que más restan desde el inicio de la temporada; la Copa NBA se marca con *.
- `--titulo` y `--subtitulo` para que la imagen diga lo mismo que el tuit. Para comparar con días anteriores usa el historial de git del repo (hace falta el historial completo, no un clon superficial) o, si no hay repo, la API de GitHub.

## Escenarios en la web

La pestaña «Duelos» y las páginas `/franquicia/…` usan las mismas cuentas, en `modelo.js` (raíz del repo). Si cambia una fórmula aquí, hay que cambiarla allí.

Al empezar cada temporada hay que renovar `base_temporada.json` de esta carpeta y el de la raíz. El de la raíz lleva el año en que termina la temporada y, por equipo, `[victorias, derrotas, años, años en playoffs, temporadas de +50/70/80%]`. Mientras no se renueve, o cuando los tramos y rondas del curso ya estén sumados en el Sheet, la web oculta los escenarios sola.

## Histórico desde 1947

`historico.json` lleva los puntos y el puesto de cada franquicia al final de cada temporada desde 1947, y `historico_detalle.csv`, el desglose completo (lo lee la pestaña «Histórico» del Sheet con IMPORTDATA). Al cerrar cada temporada hay que añadir el año nuevo a los dos. `sinEquipo` marca a los Hornets en 2003 y 2004. Criterios: All-Star con el equipo del día del partido; liguilla de 1954 = primera ronda; los desempates de liga regular no son playoffs, salvo el de los Knicks de 1956, que cuenta como primera ronda perdida.

El selector de temporada de la pestaña Ranking sale de los dos archivos: los años, de `historico.json`; el desglose, de `historico_detalle.csv`, que solo se descarga al elegir uno. Enlace directo: `/?ano=1998` (temporada 1997-98).
