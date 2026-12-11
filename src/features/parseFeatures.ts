// Agente D — extrae la lista de features del texto que devuelve Claude (sin dependencias: lo usa la Edge Function).
export const MAX_FEATURES = 8;

/** Primer arreglo JSON del texto → strings no vacíos, recortados, máx MAX_FEATURES. [] si no hay. */
export function parseFeatures(text: string): string[] {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start < 0 || end <= start) return [];
  try {
    const raw: unknown = JSON.parse(text.slice(start, end + 1));
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((f): f is string => typeof f === 'string')
      .map((f) => f.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, MAX_FEATURES);
  } catch {
    return [];
  }
}
