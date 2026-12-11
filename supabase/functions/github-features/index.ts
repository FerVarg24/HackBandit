// Agente D — Edge Function: { playerId } → GitHub (repo más reciente, README + árbol) → Claude → players.features
// Secrets: GITHUB_TOKEN, ANTHROPIC_API_KEY (+ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ya vienen en el runtime)
// Nunca deja features_status en 'pending': cualquier fallo termina en FALLBACK_FEATURES + 'fallback'.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { FALLBACK_FEATURES } from '../../../src/shared/contract.ts';
import { parseFeatures } from '../../../src/features/parseFeatures.ts';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
};
const GITHUB_USER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

async function gh(path: string, raw = false): Promise<Response> {
  const token = Deno.env.get('GITHUB_TOKEN');
  return await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
      'user-agent': 'merge-conflict-game',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(8_000),
  });
}

/** README (recortado) + árbol del repo público más reciente; null si no hay usuario o repo. */
async function repoContext(user: string): Promise<string | null> {
  const res = await gh(`/users/${user}/repos?sort=pushed&per_page=10&type=owner`);
  if (!res.ok) return null;
  const repos = (await res.json()) as { name: string; fork: boolean; description: string | null; default_branch: string }[];
  const repo = repos.find((r) => !r.fork) ?? repos[0];
  if (!repo) return null;
  const [readme, tree] = await Promise.all([
    gh(`/repos/${user}/${repo.name}/readme`, true).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
    gh(`/repos/${user}/${repo.name}/git/trees/${repo.default_branch}?recursive=1`)
      .then((r) => (r.ok ? r.json() : { tree: [] }))
      .then((t: { tree?: { path: string }[] }) => (t.tree ?? []).slice(0, 80).map((n) => n.path).join('\n'))
      .catch(() => ''),
  ]);
  if (!readme && !tree) return null;
  return `Repo: ${repo.name}\nDescripción: ${repo.description ?? '-'}\n\nREADME:\n${readme.slice(0, 4_000)}\n\nÁrbol:\n${tree}`;
}

async function askClaude(name: string, context: string | null): Promise<string[]> {
  const client = new Anthropic({ timeout: 25_000, maxRetries: 1 });
  const task = context
    ? `Lee este repo de GitHub y escribe entre 5 y 8 features que este proyecto tiene o podría tener.\n\n${context}`
    : `${name} no tiene repos públicos. Inventa entre 5 y 8 features absurdas y graciosas de un proyecto de hackathon.`;
  const msg = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 1_024,
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: 'Generas textos para un juego de hackathon. Cada feature: español, máximo 6 palabras, sin punto final. ' +
      'Responde SOLO con un arreglo JSON de strings, sin texto alrededor.',
    messages: [{ role: 'user', content: task }],
  } as Parameters<typeof client.beta.messages.create>[0]);
  if (msg.stop_reason === 'refusal') return [];
  const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
  return parseFeatures(text);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const { playerId } = await req.json().catch(() => ({} as { playerId?: string }));
  if (typeof playerId !== 'string' || !playerId) return json({ error: 'playerId required' }, 400);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: player, error } = await db.from('players').select('id, name, github').eq('id', playerId).single();
  if (error || !player) return json({ error: 'player not found' }, 404);

  let features: string[] = [];
  try {
    const user = typeof player.github === 'string' ? player.github.trim().replace(/^@/, '') : '';
    const context = GITHUB_USER.test(user) ? await repoContext(user).catch(() => null) : null;
    features = await askClaude(player.name, context);
  } catch (e) {
    console.error('github-features failed', e instanceof Error ? e.message : e);
  }

  const ok = features.length >= 3;
  const result = ok ? features : FALLBACK_FEATURES;
  const status = ok ? 'ready' : 'fallback';
  await db.from('players').update({ features: result, features_status: status }).eq('id', playerId);
  return json({ features: result, features_status: status });
});
