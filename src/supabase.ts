import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

// Supabase Auth exige e-mail; o produto só pede usuário+senha (ver specs/01-dominio-autenticacao.md).
// Esse domínio é só um detalhe técnico interno — nunca exibido na UI nem usado para enviar e-mails reais.
const LOGIN_EMAIL_DOMAIN = 'gestaofazenda.app'

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '')
}

export function usernameToInternalEmail(username: string): string {
  return `${normalizeUsername(username)}@${LOGIN_EMAIL_DOMAIN}`
}

export type Profile = { id: string; username: string; role: 'admin' | 'user' }

export async function signInWithUsername(username: string, password: string) {
  return supabase.auth.signInWithPassword({ email: usernameToInternalEmail(username), password })
}

export async function fetchOwnProfile(): Promise<Profile | null> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, role')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (error || !data) return null
  return data as Profile
}

/** Troca a própria senha: reautentica com a senha atual antes de aceitar a nova (specs/01). */
export async function changeOwnPassword(username: string, currentPassword: string, newPassword: string) {
  const { error: reauthError } = await signInWithUsername(username, currentPassword)
  if (reauthError) return { error: new Error('Senha atual incorreta.') }
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  return { error }
}
