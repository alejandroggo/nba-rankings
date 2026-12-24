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
