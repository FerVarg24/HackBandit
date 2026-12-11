// Agente D — mensajes de push con features de Claude.
import { FALLBACK_FEATURES } from '../shared/contract';

/** "Luis subió login con Google 🚀" — rota features para no repetir. */
export function pushMessage(name: string, features: string[], pushCount: number): string {
  const list = features.length ? features : FALLBACK_FEATURES;
  return `${name} subió ${list[pushCount % list.length]} 🚀`;
}
