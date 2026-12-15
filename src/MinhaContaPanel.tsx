import { useState, type FormEvent } from 'react'
import { changeOwnPassword } from './supabase'
import { useAuth } from './AuthContext'

export function MinhaContaPanel() {
  const { profile } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!profile) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    if (newPassword.length < 8) {
      setMessage({ type: 'error', text: 'A nova senha precisa ter pelo menos 8 caracteres.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'A confirmação não é igual à nova senha.' })
      return
    }
    setSubmitting(true)
    const { error } = await changeOwnPassword(profile!.username, currentPassword, newPassword)
    setSubmitting(false)
    if (error) {
      setMessage({ type: 'error', text: error.message || 'Não foi possível trocar a senha.' })
      return
    }
    setMessage({ type: 'ok', text: 'Senha alterada com sucesso.' })
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
  }

  return (
    <section className="panel">
      <h2>Minha conta</h2>
      <p>
        Usuário: <strong>{profile.username}</strong> ({profile.role === 'admin' ? 'administrador' : 'usuário'})
      </p>
      <form className="form-card" onSubmit={handleSubmit}>
        <h3>Trocar senha</h3>
        <label className="field">
          <span>Senha atual</span>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span>Nova senha</span>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span>Confirmar nova senha</span>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={submitting}
          />
        </label>
        {message && <p className={message.type === 'ok' ? 'field-ok' : 'field-error'}>{message.text}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Salvar nova senha'}
        </button>
      </form>
    </section>
  )
}
