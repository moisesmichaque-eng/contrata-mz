import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function normalizarTelefone(value: unknown) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('258')) return `+${digits}`;
  if (digits.length === 9) return `+258${digits}`;
  return `+${digits}`;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Método não permitido.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Configuração de autenticação indisponível.' }, 500);
  }

  let body: { telefone?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Pedido inválido.' }, 400);
  }

  const telefone = normalizarTelefone(body.telefone);
  const password = String(body.password || '');
  if (!telefone || !password) return jsonResponse({ error: 'Telefone e palavra-passe são obrigatórios.' }, 400);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: perfil, error: perfilError } = await admin
    .from('perfis')
    .select('email')
    .eq('telefone', telefone)
    .maybeSingle();

  if (perfilError) return jsonResponse({ error: 'Não foi possível iniciar sessão.' }, 500);
  if (!perfil?.email) return jsonResponse({ error: 'Credenciais inválidas.' }, 401);

  const auth = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await auth.auth.signInWithPassword({ email: perfil.email, password });
  if (error || !data.session) return jsonResponse({ error: 'Credenciais inválidas.' }, 401);

  return jsonResponse({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
