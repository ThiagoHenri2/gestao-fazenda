import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import type { Farm } from './types'

export function FazendasPanel() {
  const [farms, setFarms] = useState<Farm[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  async function loadFarms() {
    setLoading(true)
    const { data, error: loadError } = await supabase.from('farms').select('id, name, active').order('name')
    if (!loadError) setFarms((data ?? []) as Farm[])
    setLoading(false)
  }

  useEffect(() => {
    loadFarms()
  }, [])

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Informe o nome da fazenda.')
      return
    }
    setSubmitting(true)
    const { error: insertError } = await supabase.from('farms').insert({ name: trimmed })
    setSubmitting(false)
    if (insertError) {
      setError('Não foi possível criar a fazenda. Tente novamente.')
      return
    }
    setName('')
    await loadFarms()
  }

  async function handleToggle(farm: Farm) {
    setTogglingId(farm.id)
    await supabase.from('farms').update({ active: !farm.active }).eq('id', farm.id)
    setTogglingId(null)
    await loadFarms()
  }

  return (
    <section className="panel">
      <h2>Fazendas</h2>

      <form className="form-card" onSubmit={handleCreate}>
        <h3>Nova fazenda</h3>
        <label className="field">
          <span>Nome</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} disabled={submitting} />
        </label>
        {error && <p className="field-error">{error}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Criar fazenda'}
        </button>
      </form>

      {loading ? (
        <p className="hint">Carregando fazendas…</p>
      ) : farms.length === 0 ? (
        <p className="hint">Nenhuma fazenda cadastrada ainda.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {farms.map((farm) => (
              <tr key={farm.id}>
                <td>{farm.name}</td>
                <td>{farm.active ? 'Ativa' : 'Inativa'}</td>
                <td>
                  <button className="btn-link" onClick={() => handleToggle(farm)} disabled={togglingId === farm.id}>
                    {togglingId === farm.id ? 'Salvando…' : farm.active ? 'Desativar' : 'Ativar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
