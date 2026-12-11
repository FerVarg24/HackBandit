// Agente D — Edge Function: { playerId } → GitHub (repo más reciente, README + árbol) → Claude → players.features
// Secrets: GITHUB_TOKEN, ANTHROPIC_API_KEY (+ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ya vienen en el runtime)
Deno.serve(() => new Response(JSON.stringify({ todo: true }), { headers: { 'content-type': 'application/json' } }));
