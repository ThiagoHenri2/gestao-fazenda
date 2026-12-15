import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { useAuth } from './AuthContext'
import { useAccessibleFarms } from './useAccessibleFarms'
import { FarmSelector } from './FarmSelector'
import { formatCurrency, formatDate, formatNumber } from './format'
import { findWeightRange, type WeightRange } from './calculations'

type WeightCategoryRow = {
  id: string
  label: string
  min_kg: number
  max_kg: number | null
  price_per_arroba: number
  dressing_pct: number
  price_source: 'manual' | 'auto'
  price_updated_at: string | null
}

type StockWeighingRow = {
  id: string
  farm_id: string
  animal_weight_kg: number
  weigh_date: string
  category_id: string | null
}

function toWeightRanges(rows: WeightCategoryRow[]): WeightRange[] {
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    minKg: r.min_kg,
    maxKg: r.max_kg,
    pricePerArroba: r.price_per_arroba,
    dressingPct: r.dressing_pct,
  }))
}

export function PesagemEstoquePanel() {
  const { profile } = useAuth()
  const { farms, loading: farmsLoading } = useAccessibleFarms()

  const [categories, setCategories] = useState<WeightCategoryRow[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [updatingCategoryId, setUpdatingCategoryId] = useState<string | null>(null)
  const [priceNotice, setPriceNotice] = useState<{ id: string; text: string } | null>(null)
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})

  const [newLabel, setNewLabel] = useState('')
  const [newMinKg, setNewMinKg] = useState('')
  const [newMaxKg, setNewMaxKg] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newDressing, setNewDressing] = useState('0.5')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [newCategoryError, setNewCategoryError] = useState<string | null>(null)

  const [farmId, setFarmId] = useState<string>('')
  const [animalWeightKg, setAnimalWeightKg] = useState('')
  const [weighDate, setWeighDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [savingWeighing, setSavingWeighing] = useState(false)
  const [weighingError, setWeighingError] = useState<string | null>(null)

  const [weighings, setWeighings] = useState<StockWeighingRow[]>([])
  const [weighingsLoading, setWeighingsLoading] = useState(false)

  const weightRanges = useMemo(() => toWeightRanges(categories), [categories])

  async function loadCategories() {
    setCategoriesLoading(true)
    const { data, error } = await supabase.from('weight_categories').select('*').order('min_kg')
    if (error) {
      setCategoryError('Não foi possível carregar as categorias de peso.')
    } else {
      setCategories((data ?? []) as WeightCategoryRow[])
      setCategoryError(null)
    }
    setCategoriesLoading(false)
  }

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    if (farms.length > 0 && !farmId) setFarmId(farms[0].id)
  }, [farms, farmId])

  async function loadWeighings(targetFarmId: string) {
    if (!targetFarmId) {
      setWeighings([])
      return
    }
    setWeighingsLoading(true)
    const { data } = await supabase
      .from('stock_weighings')
      .select('id, farm_id, animal_weight_kg, weigh_date, category_id')
      .eq('farm_id', targetFarmId)
      .order('weigh_date', { ascending: false })
      .limit(50)
    setWeighings((data ?? []) as StockWeighingRow[])
    setWeighingsLoading(false)
  }

  useEffect(() => {
    if (farmId) loadWeighings(farmId)
  }, [farmId])

  async function handleCreateCategory(event: FormEvent) {
    event.preventDefault()
    setNewCategoryError(null)
    const minKg = Number(newMinKg)
    const maxKg = newMaxKg.trim() === '' ? null : Number(newMaxKg)
    const price = Number(newPrice)
    const dressing = Number(newDressing)
    if (!newLabel.trim() || Number.isNaN(minKg) || Number.isNaN(price) || Number.isNaN(dressing)) {
      setNewCategoryError('Preencha nome, peso mínimo, preço e rendimento corretamente.')
      return
    }
    if (dressing <= 0 || dressing > 1) {
      setNewCategoryError('Rendimento de carcaça deve ser entre 0 e 1 (ex.: 0.52 para 52%).')
      return
    }
    setCreatingCategory(true)
    const { error } = await supabase.from('weight_categories').insert({
      label: newLabel.trim(),
      min_kg: minKg,
      max_kg: maxKg,
      price_per_arroba: price,
      dressing_pct: dressing,
      price_source: 'manual',
    })
    setCreatingCategory(false)
    if (error) {
      setNewCategoryError('Não foi possível salvar a categoria.')
      return
    }
    setNewLabel('')
    setNewMinKg('')
    setNewMaxKg('')
    setNewPrice('')
    setNewDressing('0.5')
    await loadCategories()
  }

  async function handleManualPriceSave(category: WeightCategoryRow) {
    const draft = priceDrafts[category.id]
    if (draft === undefined) return
    const price = Number(draft)
    if (!draft || Number.isNaN(price) || price <= 0) return
    await supabase
      .from('weight_categories')
      .update({ price_per_arroba: price, price_source: 'manual', price_updated_at: new Date().toISOString() })
      .eq('id', category.id)
    setPriceDrafts((prev) => {
      const next = { ...prev }
      delete next[category.id]
      return next
    })
    await loadCategories()
  }

  async function handleFetchMarketPrice(category: WeightCategoryRow) {
    setUpdatingCategoryId(category.id)
    setPriceNotice(null)
    try {
      const { data, error } = await supabase.functions.invoke('fetch-market-price', {
        body: { label: category.label, minKg: category.min_kg, maxKg: category.max_kg },
      })
      const price = data && !error ? Number(data.price) : NaN
      if (error || !data || data.error || Number.isNaN(price) || price <= 0) {
        setPriceNotice({ id: category.id, text: 'Não foi possível buscar agora — edite manualmente.' })
        return
      }
      await supabase
        .from('weight_categories')
        .update({ price_per_arroba: price, price_source: 'auto', price_updated_at: new Date().toISOString() })
        .eq('id', category.id)
      await loadCategories()
    } catch {
      setPriceNotice({ id: category.id, text: 'Não foi possível buscar agora — edite manualmente.' })
    } finally {
      setUpdatingCategoryId(null)
    }
  }

  const weightPreviewKg = Number(animalWeightKg)
  const previewRange =
    !Number.isNaN(weightPreviewKg) && weightPreviewKg > 0 ? findWeightRange(weightPreviewKg, weightRanges) : null
  const previewArrobas = previewRange ? (weightPreviewKg * previewRange.dressingPct) / 15 : null
  const previewValue = previewRange && previewArrobas !== null ? previewArrobas * previewRange.pricePerArroba : null

  async function handleSaveWeighing(event: FormEvent) {
    event.preventDefault()
    setWeighingError(null)
    const weightKg = Number(animalWeightKg)
    if (!farmId) {
      setWeighingError('Selecione a fazenda.')
      return
    }
    if (Number.isNaN(weightKg) || weightKg <= 0) {
      setWeighingError('Informe um peso válido.')
      return
    }
    if (!profile) return
    setSavingWeighing(true)
    const range = findWeightRange(weightKg, weightRanges)
    const { error } = await supabase.from('stock_weighings').insert({
      farm_id: farmId,
      animal_weight_kg: weightKg,
      weigh_date: weighDate,
      category_id: range?.id ?? null,
      created_by: profile.id,
    })
    setSavingWeighing(false)
    if (error) {
      setWeighingError('Não foi possível salvar a pesagem.')
      return
    }
    setAnimalWeightKg('')
    await loadWeighings(farmId)
  }

  function categoryLabel(categoryId: string | null) {
    if (!categoryId) return 'Fora das faixas cadastradas'
    return categories.find((c) => c.id === categoryId)?.label ?? 'Fora das faixas cadastradas'
  }

  const selectedFarmName = farms.find((f) => f.id === farmId)?.name

  return (
    <section className="panel">
      <h2>Pesagem de estoque</h2>

      <div className="form-card">
        <h3>Categorias de peso</h3>
        {categoriesLoading ? (
          <p className="hint">Carregando categorias…</p>
        ) : categoryError ? (
          <p className="field-error">{categoryError}</p>
        ) : categories.length === 0 ? (
          <p className="hint">Nenhuma categoria cadastrada ainda — cadastre a primeira abaixo.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Faixa (kg)</th>
                <th>Rendimento</th>
                <th>Preço/@</th>
                <th>Origem</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>{cat.label}</td>
                  <td>
                    {formatNumber(cat.min_kg)} – {cat.max_kg === null ? '∞' : formatNumber(cat.max_kg)}
                  </td>
                  <td>{formatNumber(cat.dressing_pct * 100, '%')}</td>
                  <td>
                    <input
                      type="number"
                      step="0.01"
                      style={{ width: 90 }}
                      value={priceDrafts[cat.id] ?? String(cat.price_per_arroba)}
                      onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [cat.id]: e.target.value }))}
                      onBlur={() => handleManualPriceSave(cat)}
                    />
                  </td>
                  <td>{cat.price_source === 'auto' ? 'Mercado' : 'Manual'}</td>
                  <td>
                    <button
                      className="btn-link"
                      type="button"
                      onClick={() => handleFetchMarketPrice(cat)}
                      disabled={updatingCategoryId === cat.id}
                    >
                      {updatingCategoryId === cat.id ? 'Buscando…' : 'Atualizar preço de mercado'}
                    </button>
                    {priceNotice?.id === cat.id && (
                      <p className="hint" style={{ margin: '4px 0 0' }}>
                        {priceNotice.text}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3 style={{ marginTop: 20 }}>Nova categoria de peso</h3>
        <form onSubmit={handleCreateCategory}>
          <label className="field">
            <span>Nome (ex.: Garrote)</span>
            <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} disabled={creatingCategory} />
          </label>
          <label className="field">
            <span>Peso mínimo (kg)</span>
            <input type="number" step="0.1" value={newMinKg} onChange={(e) => setNewMinKg(e.target.value)} disabled={creatingCategory} />
          </label>
          <label className="field">
            <span>Peso máximo (kg) — deixe em branco para sem teto</span>
            <input type="number" step="0.1" value={newMaxKg} onChange={(e) => setNewMaxKg(e.target.value)} disabled={creatingCategory} />
          </label>
          <label className="field">
            <span>Preço por arroba (R$)</span>
            <input type="number" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} disabled={creatingCategory} />
          </label>
          <label className="field">
            <span>Rendimento de carcaça (ex.: 0.52 para 52%)</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max="1"
              value={newDressing}
              onChange={(e) => setNewDressing(e.target.value)}
              disabled={creatingCategory}
            />
          </label>
          {newCategoryError && <p className="field-error">{newCategoryError}</p>}
          <button type="submit" className="btn-primary" disabled={creatingCategory}>
            {creatingCategory ? 'Salvando…' : 'Cadastrar categoria'}
          </button>
        </form>
      </div>

      <div className="form-card">
        <h3>Nova pesagem</h3>
        <form onSubmit={handleSaveWeighing}>
          <FarmSelector farms={farms} selectedFarmId={farmId || null} onChange={setFarmId} loading={farmsLoading} />
          <label className="field">
            <span>Peso do animal (kg)</span>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={animalWeightKg}
              onChange={(e) => setAnimalWeightKg(e.target.value)}
              disabled={savingWeighing}
            />
          </label>
          <label className="field">
            <span>Data da pesagem</span>
            <input type="date" value={weighDate} onChange={(e) => setWeighDate(e.target.value)} disabled={savingWeighing} />
          </label>

          {animalWeightKg && (
            <p className="hint">
              Categoria: <strong>{previewRange ? previewRange.label : 'Fora das faixas cadastradas'}</strong>
              {previewValue !== null && (
                <>
                  {' '}
                  — valor estimado: <strong>{formatCurrency(previewValue)}</strong> ({formatNumber(previewArrobas)} @)
                </>
              )}
            </p>
          )}

          {weighingError && <p className="field-error">{weighingError}</p>}
          <button type="submit" className="btn-primary" disabled={savingWeighing || !farmId}>
            {savingWeighing ? 'Salvando…' : 'Salvar pesagem'}
          </button>
        </form>
      </div>

      <div className="form-card">
        <h3>Pesagens recentes{selectedFarmName ? ` — ${selectedFarmName}` : ''}</h3>
        {weighingsLoading ? (
          <p className="hint">Carregando…</p>
        ) : weighings.length === 0 ? (
          <p className="hint">Nenhuma pesagem registrada ainda para esta fazenda.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Peso (kg)</th>
                <th>Categoria</th>
              </tr>
            </thead>
            <tbody>
              {weighings.map((w) => (
                <tr key={w.id}>
                  <td>{formatDate(w.weigh_date)}</td>
                  <td>{formatNumber(w.animal_weight_kg, ' kg')}</td>
                  <td>{categoryLabel(w.category_id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}
