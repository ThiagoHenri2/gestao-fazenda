// Edge Function: admin-create-user
// Cria uma conta de usuário nova (username + senha) com acesso a 1+ fazendas.
// Só quem já é admin pode chamar esta função — verificado abaixo via o JWT de quem chamou.
// Ver specs/01-dominio-autenticacao.md.
//
// Precisa criar uma linha em auth.users, o que exige o Admin API (service_role) — por isso
// esta é a única ação de administração de usuários que passa por Edge Function; editar o papel
// ou as fazendas de um usuário já existente é feito direto pelo cliente, protegido só por RLS.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const LOGIN_EMAIL_DOMAIN = 'gestaofazenda.app'

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '')
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não suportado.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Configuração do servidor incompleta.' }, 500)
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return jsonResponse({ error: 'Não autenticado.' }, 401)
  }

  // Cliente "do chamador": usa a anon key + o JWT de quem chamou, só para confirmar identidade e papel.
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })

  const {
    data: { user: callerUser },
    error: callerError,
  } = await callerClient.auth.getUser()
  if (callerError || !callerUser) {
    return jsonResponse({ error: 'Não autenticado.' }, 401)
  }

  const { data: callerProfile, error: callerProfileError } = await callerClient
    .from('profiles')
    .select('role')
    .eq('id', callerUser.id)
    .maybeSingle()
  if (callerProfileError || !callerProfile || callerProfile.role !== 'admin') {
    return jsonResponse({ error: 'Apenas administradores podem criar usuários.' }, 403)
  }

  let body: { username?: string; password?: string; role?: string; farmIds?: string[] }
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ error: 'Corpo da requisição inválido.' }, 400)
  }

  const username = normalizeUsername(body.username ?? '')
  const password = body.password ?? ''
  const role = body.role === 'admin' ? 'admin' : 'user'
  const farmIds = Array.isArray(body.farmIds) ? body.farmIds.filter((id) => typeof id === 'string') : []

  if (!username) {
    return jsonResponse({ error: 'Informe o usuário.' }, 400)
  }
  if (password.length < 8) {
    return jsonResponse({ error: 'A senha precisa ter pelo menos 8 caracteres.' }, 400)
  }
  if (farmIds.length === 0) {
    return jsonResponse({ error: 'Selecione ao menos uma fazenda.' }, 400)
  }

  // Cliente administrativo: só a partir daqui, com a service_role (nunca exposta ao frontend).
  const adminClient = createClient(supabaseUrl, serviceRoleKey)

  const { data: existingProfile } = await adminClient
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle()
  if (existingProfile) {
    return jsonResponse({ error: 'Já existe um usuário com esse nome.' }, 409)
  }

  const { data: validFarms, error: farmsError } = await adminClient
    .from('farms')
    .select('id')
    .in('id', farmIds)
    .eq('active', true)
  if (farmsError) {
    return jsonResponse({ error: 'Não foi possível validar as fazendas selecionadas.' }, 500)
  }
  const validFarmIds = new Set((validFarms ?? []).map((f) => f.id as string))
  const missingFarmIds = farmIds.filter((id) => !validFarmIds.has(id))
  if (missingFarmIds.length > 0) {
    return jsonResponse({ error: 'Uma ou mais fazendas selecionadas não existem ou estão inativas.' }, 400)
  }

  const internalEmail = `${username}@${LOGIN_EMAIL_DOMAIN}`
  const { data: createdUser, error: createUserError } = await adminClient.auth.admin.createUser({
    email: internalEmail,
    password,
    email_confirm: true,
  })
  if (createUserError || !createdUser.user) {
    return jsonResponse({ error: 'Não foi possível criar a conta. Tente outro nome de usuário.' }, 500)
  }

  const newUserId = createdUser.user.id

  const { error: profileError } = await adminClient
    .from('profiles')
    .insert({ id: newUserId, username, role })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(newUserId)
    return jsonResponse({ error: 'Não foi possível salvar o perfil do usuário.' }, 500)
  }

  const { error: grantsError } = await adminClient
    .from('user_farms')
    .insert(farmIds.map((farmId) => ({ user_id: newUserId, farm_id: farmId })))
  if (grantsError) {
    await adminClient.auth.admin.deleteUser(newUserId)
    return jsonResponse({ error: 'Não foi possível conceder acesso às fazendas selecionadas.' }, 500)
  }

  return jsonResponse({ ok: true, userId: newUserId, username }, 200)
})
