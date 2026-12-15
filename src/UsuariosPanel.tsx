import { useEffect, useState, type FormEvent } from 'react'
import { supabase, normalizeUsername } from './supabase'

type Role = 'admin' | 'user'
type FarmOption = { id: string; name: string }
type UserRow = {
  id: string
  username: string
  role: Role
  farms: FarmOption[]
}

type RawUserFarmJoin = { farm_id: string; farms: FarmOption | FarmOption[] | null }
type RawProfileRow = { id: string; username: string; role: Role; user_farms: RawUserFarmJoin[] | null }

function normalizeFarms(raw: RawUserFarmJoin[] | null): FarmOption[] {
  if (!raw) return []
  return raw
    .map((row) => (Array.isArray(row.farms) ? row.farms[0] : row.farms))
    .filter((farm): farm is FarmOption => Boolean(farm))
}

export function UsuariosPanel() {
  const [users, setUsers] = useState<UserRow[]>([])
  const [farmOptions, setFarmOptions] = useState<FarmOption[]>([])
  const [loading, setLoading] = useState(true)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('user')
  const [selectedFarmIds, setSelectedFarmIds] = useState<string[]>([])
  const [createError, setCreateError] = useState<string | null>(null)
  const [createOk, setCreateOk] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [editRole, setEditRole] = useState<Role>('user')
  const [editFarmIds, setEditFarmIds] = useState<string[]>([])
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  async function loadAll() {
    setLoading(true)
    const [{ data: farms }, { data: profiles }] = await Promise.all([
      supabase.from('farms').select('id, name').eq('active', true).order('name'),
      supabase.from('profiles').select('id, username, role, user_farms(farm_id, farms(id, name))').order('username'),
    ])
    setFarmOptions((farms ?? []) as FarmOption[])
    const rows = ((profiles ?? []) as unknown as RawProfileRow[]).map((row) => ({
      id: row.id,
      username: row.username,
      role: row.role,
      farms: normalizeFarms(row.user_farms),
    }))
    setUsers(rows)
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
  }, [])

  function toggleFarmId(list: string[], farmId: string): string[] {
    return list.includes(farmId) ? list.filter((id) => id !== farmId) : [...list, farmId]
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setCreateError(null)
    setCreateOk(null)
    const cleanUsername = normalizeUsername(username)
    if (!cleanUsername) {
      setCreateError('Informe o usuário.')
      return
    }
    if (password.length < 8) {
      setCreateError('A senha precisa ter pelo menos 8 caracteres.')
      return
    }
    if (selectedFarmIds.length === 0) {
      setCreateError('Selecione ao menos uma fazenda.')
      return
    }
    setCreating(true)
    const { data, error } = await supabase.functions.invoke('admin-create-user', {
      body: { username: cleanUsername, password, role, farmIds: selectedFarmIds },
    })
    setCreating(false)
    if (error || (data && (data as { error?: string }).error)) {
      const message = (data as { error?: string } | null)?.error ?? error?.message
      setCreateError(message || 'Não foi possível criar o usuário. Tente novamente.')
      return
    }
    setCreateOk(`Usuário "${cleanUsername}" criado com sucesso.`)
    setUsername('')
    setPassword('')
    setRole('user')
    setSelectedFarmIds([])
    await loadAll()
  }

  function startEdit(user: UserRow) {
    setEditingUserId(user.id)
    setEditRole(user.role)
    setEditFarmIds(user.farms.map((f) => f.id))
    setEditError(null)
  }

  async function handleSaveEdit(userId: string) {
    setSavingEdit(true)
    setEditError(null)
    const current = users.find((u) => u.id === userId)
    const currentFarmIds = current ? current.farms.map((f) => f.id) : []
    const toAdd = editFarmIds.filter((id) => !currentFarmIds.includes(id))
    const toRemove = currentFarmIds.filter((id) => !editFarmIds.includes(id))

    const { error: roleError } = await supabase.from('profiles').update({ role: editRole }).eq('id', userId)
    if (roleError) {
      setSavingEdit(false)
      setEditError('Não foi possível salvar o papel do usuário.')
      return
    }
    if (toAdd.length > 0) {
      const { error: insertError } = await supabase
        .from('user_farms')
        .insert(toAdd.map((farmId) => ({ user_id: userId, farm_id: farmId })))
      if (insertError) {
        setSavingEdit(false)
        setEditError('Não foi possível conceder acesso às novas fazendas selecionadas.')
        return
      }
    }
    if (toRemove.length > 0) {
      const { error: deleteError } = await supabase
        .from('user_farms')
        .delete()
        .eq('user_id', userId)
        .in('farm_id', toRemove)
      if (deleteError) {
        setSavingEdit(false)
        setEditError('Não foi possível remover o acesso das fazendas desmarcadas.')
        return
      }
    }
    setSavingEdit(false)
    setEditingUserId(null)
    await loadAll()
  }

  return (
    <section className="panel">
      <h2>Usuários</h2>

      <form className="form-card" onSubmit={handleCreate}>
        <h3>Criar usuário</h3>
        <label className="field">
          <span>Usuário</span>
          <input
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={creating}
          />
        </label>
        <label className="field">
          <span>Senha (mínimo 8 caracteres)</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={creating} />
        </label>
        <label className="field">
          <span>Papel</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={creating}>
            <option value="user">Usuário comum</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
        <div className="field">
          <span>Fazendas com acesso</span>
          {farmOptions.length === 0 ? (
            <p className="hint">Cadastre uma fazenda em "Fazendas" antes de criar usuários.</p>
          ) : (
            farmOptions.map((farm) => (
              <label key={farm.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 400 }}>
                <input
                  type="checkbox"
                  checked={selectedFarmIds.includes(farm.id)}
                  onChange={() => setSelectedFarmIds((prev) => toggleFarmId(prev, farm.id))}
                  disabled={creating}
                />
                {farm.name}
              </label>
            ))
          )}
        </div>
        {createError && <p className="field-error">{createError}</p>}
        {createOk && <p className="field-ok">{createOk}</p>}
        <button type="submit" className="btn-primary" disabled={creating}>
          {creating ? 'Criando…' : 'Criar usuário'}
        </button>
      </form>

      {loading ? (
        <p className="hint">Carregando usuários…</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Papel</th>
              <th>Fazendas</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.username}</td>
                <td>
                  {editingUserId === user.id ? (
                    <select value={editRole} onChange={(e) => setEditRole(e.target.value as Role)}>
                      <option value="user">Usuário comum</option>
                      <option value="admin">Administrador</option>
                    </select>
                  ) : user.role === 'admin' ? (
                    'Administrador'
                  ) : (
                    'Usuário comum'
                  )}
                </td>
                <td>
                  {editingUserId === user.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {farmOptions.map((farm) => (
                        <label key={farm.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input
                            type="checkbox"
                            checked={editFarmIds.includes(farm.id)}
                            onChange={() => setEditFarmIds((prev) => toggleFarmId(prev, farm.id))}
                          />
                          {farm.name}
                        </label>
                      ))}
                    </div>
                  ) : user.farms.length > 0 ? (
                    user.farms.map((f) => f.name).join(', ')
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {editingUserId === user.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {editError && <span className="field-error">{editError}</span>}
                      <button className="btn-link" onClick={() => handleSaveEdit(user.id)} disabled={savingEdit}>
                        {savingEdit ? 'Salvando…' : 'Salvar'}
                      </button>
                      <button className="btn-link" onClick={() => setEditingUserId(null)} disabled={savingEdit}>
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button className="btn-link" onClick={() => startEdit(user)}>
                      Editar acesso
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
