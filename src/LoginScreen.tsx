import { useState, type FormEvent } from 'react'
import { signInWithUsername } from './supabase'

export function LoginScreen() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('Preencha usuário e senha.')
      return
    }
    setSubmitting(true)
    setError(null)
    const { error: signInError } = await signInWithUsername(username, password)
    setSubmitting(false)
    if (signInError) setError('Usuário ou senha incorretos.')
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Gestão de Fazenda</h1>
        <p className="login-subtitle">Entre com o usuário e a senha cadastrados pelo administrador.</p>
        <label className="field">
          <span>Usuário</span>
          <input
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span>Senha</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
          />
        </label>
        {error && <p className="field-error">{error}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
