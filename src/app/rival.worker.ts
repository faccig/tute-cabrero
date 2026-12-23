/** Los rivales piensan en segundo plano para no trabar la pantalla. */
import type { Vista } from '../motor';
import { elegirJugada } from '../rivales';

self.onmessage = (e: MessageEvent<Vista>) => {
  self.postMessage(elegirJugada(e.data));
};
