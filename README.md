# tute-cabrero

Tute cabrero, version argentina, 3 a 5 jugadores.

Reglas acordadas: [especificación](https://claude.ai/artifact/TJjJrURJPTeQwwvrTcdBVA) sobre el [reglamento](https://tute.com.ar/reglamento.html).

## Comandos

```sh
npm install
npm run dev     # la aplicación en local
npm test        # pruebas del motor (Vitest)
npm run build   # chequeo de tipos y compilación
npm run e2e     # Playwright, en tamaño celular y computadora
```

## Jugar con amigos en local

```sh
npm run servidor                                  # en una terminal
VITE_SERVIDOR=ws://localhost:8787 npm run dev     # en otra
```

La pantalla "Jugar en línea" muestra además salas abiertas de 3, 4 y 5: la lista la lleva
`src/red/vestibulo.ts` (un Durable Object aparte) y se pide en `/salas`.

Se publica solo al actualizar `main`, si el repositorio tiene los secretos
`CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`. Sin ellos el botón no aparece.

## Estructura

- `src/motor/`: las reglas. TypeScript puro, sin pantalla ni rivales. Se importa desde `src/motor` (su `index.ts`).
- `src/rivales/`: los rivales del sistema.
- `src/app/`: la aplicación React: pantallas, mesa y cartas. El asiento 0 es la persona.
  `Practica.tsx` es el tutorial (cartas preparadas sobre la mesa real) y `Reglas.tsx`, el reglamento.
- `src/red/`: jugar con amigos. `sala.ts` decide todo (lugares, turnos, relojes) sin nada de red.
- `servidor/`: el servidor en Cloudflare (un Durable Object por mesa).
- `e2e/`: pruebas de Playwright, comentadas para quien no lo conoce. Empezar por `partida.spec.ts`.

## Interfaz del motor

```ts
import { aplicar, crearPartido, jugadasLegales, vistaDe } from './motor';

let estado = crearPartido({ jugadores: 4, derrotas: 4 }, semilla);
estado = aplicar(estado, jugadasLegales(estado)[0]!);
const vista = vistaDe(estado, 0); // lo que ve el asiento 0
```

- **Asientos:** `0..n-1`. El turno pasa de `i` a `i + 1`; en pantalla ese es el de la derecha (sentido antihorario).
- **Cartas:** texto `palo-numero` (`oro-1`, `copa-12`). `paloDe`, `numeroDe`, `fuerza`, `puntos`.
- **Estado:** JSON plano, así que se guarda tal cual en el navegador. `aplicar` no modifica el que recibe y lanza `JugadaInvalida` si la jugada no vale.
- **Jugadas:** `jugar`, `cantar` y `repartir` (la mano siguiente, en fase `fin-mano`).
- **Fases:** `jugando` → `fin-mano` → `jugando`, o `fin-partido` con `ganadores`.
- **Animaciones y avisos:** `estado.eventos` dice qué pasó con la última jugada (reparto, cambio, carta, canto, baza, fin de mano, fin de partido). La baza se resuelve en el acto: la pantalla la muestra a partir del evento `baza`.
- **Cantos:** quien gana una baza queda con el turno y puede cantar (`cantosLegales`) o salir directamente.

### Para los rivales

Reciben **solo** una `Vista`, nunca el `Estado`. La vista trae `cartasJugables`, `cantosPosibles` y la historia pública de la mano.

- `cartasNoVistas(vista)`: lo que no se sabe dónde está.
- `cartasSabidas(vista)`: lo que se sabe que tiene cada asiento (cantos, cambios, muestra).
- `estadoSupuesto(vista, cartas, sobrante)`: un estado para simular con `aplicar` hasta el fin de la mano.

### Para la pantalla

También conviene dibujar a partir de `vistaDe(estado, asientoHumano)`. La especificación pide no mostrar los puntos durante la mano y dejar ver solo la última baza, aunque la vista traiga todas (un jugador las vio pasar).
