import { describe, expect, it } from 'vitest';
import { FALLBACK_FEATURES } from '../shared/contract';
import { parseFeatures } from './parseFeatures';
import { pushMessage } from './pushMessage';

describe('features', () => {
  it('uses_fallback_features_when_list_is_empty', () => {
    expect(pushMessage('Ana', [], 0)).toBe(`Ana subió ${FALLBACK_FEATURES[0]} 🚀`);
  });

  it('rotates_features_across_pushes', () => {
    const feats = ['login', 'dark mode', 'chat'];
    const seen = [0, 1, 2].map((n) => pushMessage('Ana', feats, n));
    expect(new Set(seen).size).toBe(3);
    expect(pushMessage('Ana', feats, 3)).toBe(seen[0]);
  });

  it('parses_feature_list_from_claude_text', () => {
    const text = 'Claro, aquí van:\n```json\n["login con GitHub", " modo oscuro ", "", 42, "chat en vivo"]\n```';
    expect(parseFeatures(text)).toEqual(['login con GitHub', 'modo oscuro', 'chat en vivo']);
    expect(parseFeatures('sin json')).toEqual([]);
    const many = JSON.stringify(Array.from({ length: 12 }, (_, i) => `f${i}`));
    expect(parseFeatures(many)).toHaveLength(8);
  });
});
