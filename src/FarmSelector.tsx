import type { Farm } from './types'

type Props = {
  farms: Farm[]
  selectedFarmId: string | null
  onChange: (farmId: string) => void
  loading?: boolean
}

/** Seletor de fazenda único, usado nos formulários de lançamento (specs/02, 03, 04). */
export function FarmSelector({ farms, selectedFarmId, onChange, loading }: Props) {
  if (loading) return <p className="hint">Carregando fazendas…</p>
  if (farms.length === 0) {
    return <p className="hint">Nenhuma fazenda liberada para você ainda. Peça ao administrador.</p>
  }
  return (
    <label className="field">
      <span>Fazenda</span>
      <select value={selectedFarmId ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>
          Selecione a fazenda
        </option>
        {farms.map((farm) => (
          <option key={farm.id} value={farm.id}>
            {farm.name}
          </option>
        ))}
      </select>
    </label>
  )
}
