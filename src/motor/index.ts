/** Motor de reglas del Tute Cabrero. Todo lo de afuera importa desde acá. */
export * from './cartas';
export * from './tipos';
export { cartasJugables, jugadaGanadora } from './bazas';
export { cantosDisponibles, puntosDeCanto } from './cantos';
export { contarPuntos } from './puntaje';
export { aplicar, cantosLegales, cartasLegales, crearPartido, jugadasLegales, JugadaInvalida } from './partido';
export { cartasNoVistas, cartasSabidas, estadoSupuesto, vistaDe, type Vista } from './vista';
