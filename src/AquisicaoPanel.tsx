import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { useAuth } from './AuthContext'
import { useAccessibleFarms } from './useAccessibleFarms'
import { FarmSelector } from './FarmSelector'
import { cattleLotIdentifier, cattleLotFinancials } from './calculations'
import { formatCurrency, formatDate, formatNumber } from './format'

type CattlePurchaseRow = {
  id: string
  seller: string
  entry_date: string
  quantity: number
  lot_weight_arrobas: number
  price_per_arroba: number
  lot_identifier: string
  avg_weight_per_head_arrobas: number
  avg_value_per_head: number
  total_value: number
}

export function AquisicaoPanel() {
  const { profile } = useAuth()
  const { farms, loading: farmsLoading } = useAccessibleFarms()

  const [farmId, setFarmId] = useState<string | null>(null)
  const [seller, setSeller] = useState('')
  const [entryDate, setEntryDate] = useState('')
  const [quantity, setQuantity] = useState('')
  const [lotWeightArrobas, setLotWeightArrobas] = useState('')
  const [pricePerArroba, setPricePerArroba] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [purchases, setPurchases] = useState<CattlePurchaseRow[]>([])
  const [loadingPurchases, setLoadingPurchases] = useState(false)

  useEffect(() => {
    if (!farmId) {
      setPurchases([])
      return
    }
    let cancelled = false
    async function load() {
      setLoadingPurchases(true)
      const { data } = await supabase
        .from('cattle_purchases')
        .select(
          'id, seller, entry_date, quantity, lot_weight_arrobas, price_per_arroba, lot_identifier, avg_weight_per_head_arrobas, avg_value_per_head, total_value',
        )
        .eq('farm_id', farmId)
        .order('entry_date', { ascending: false })
      if (!cancelled) {
        setPurchases((data ?? []) as CattlePurchaseRow[])
        setLoadingPurchases(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [farmId, success])

  const quantityNum = Number(quantity)
  const lotWeightNum = Number(lotWeightArrobas)
  const priceNum = Number(pricePerArroba)
  const hasValidPreview =
    seller.trim().length > 0 &&
    entryDate.length > 0 &&
    quantityNum > 0 &&
    lotWeightNum > 0 &&
    priceNum > 0

  const previewIdentifier = hasValidPreview
    ? cattleLotIdentifier(seller, entryDate, quantityNum, lotWeightNum)
    : null
  const previewFinancials = hasValidPreview ? cattleLotFinancials(quantityNum, lotWeightNum, priceNum) : null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    if (!profile) return
    if (!farmId) {
      setError('Selecione a fazenda.')
      return
    }
    if (!hasValidPreview || !previewFinancials) {
      setError('Preencha vendedor, data, quantidade, peso do lote e valor da arroba corretamente.')
      return
    }
    setSubmitting(true)
    const { error: insertError } = await supabase.from('cattle_purchases').insert({
      farm_id: farmId,
      seller: seller.trim(),
      entry_date: entryDate,
      quantity: quantityNum,
      lot_weight_arrobas: lotWeightNum,
      price_per_arroba: priceNum,
      avg_weight_per_head_arrobas: previewFinancials.avgWeightPerHeadArrobas,
      avg_value_per_head: previewFinancials.avgValuePerHead,
      total_value: previewFinancials.totalValue,
      created_by: profile.id,
    })
    setSubmitting(false)
    if (insertError) {
      setError('Não foi possível salvar a aquisição. Confira os dados e tente novamente.')
      return
    }
    setSeller('')
    setEntryDate('')
    setQuantity('')
    setLotWeightArrobas('')
    setPricePerArroba('')
    setSuccess('Aquisição salva com sucesso.')
  }

  return (
    <section className="panel">
      <h2>Aquisição de bovinos</h2>
      <form className="form-card" onSubmit={handleSubmit}>
        <h3>Novo lote de entrada</h3>
        <FarmSelector farms={farms} selectedFarmId={farmId} onChange={setFarmId} loading={farmsLoading} />
        <label className="field">
          <span>Vendedor</span>
          <input type="text" value={seller} onChange={(e) => setSeller(e.target.value)} disabled={submitting} />
        </label>
        <label className="field">
          <span>Data de entrada</span>
          <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} disabled={submitting} />
        </label>
        <label className="field">
          <span>Quantidade de bovinos</span>
          <input
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span>Peso em arroba do lote (@)</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={lotWeightArrobas}
            onChange={(e) => setLotWeightArrobas(e.target.value)}
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span>Valor da arroba (R$)</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={pricePerArroba}
            onChange={(e) => setPricePerArroba(e.target.value)}
            disabled={submitting}
          />
        </label>

        {previewIdentifier && previewFinancials && (
          <div className="form-card" style={{ background: '#f4f7f5', marginBottom: 16 }}>
            <h3>Prévia</h3>
            <p>
              Identificador do lote: <strong>{previewIdentifier}</strong>
            </p>
            <p>Peso médio/cabeça: {formatNumber(previewFinancials.avgWeightPerHeadArrobas, ' @')}</p>
            <p>Valor médio/cabeça: {formatCurrency(previewFinancials.avgValuePerHead)}</p>
            <p>Valor total do lote: {formatCurrency(previewFinancials.totalValue)}</p>
          </div>
        )}

        {error && <p className="field-error">{error}</p>}
        {success && <p className="field-ok">{success}</p>}
        <button type="submit" className="btn-primary" disabled={submitting || !farmId}>
          {submitting ? 'Salvando…' : 'Salvar aquisição'}
        </button>
      </form>

      {farmId && (
        <>
          <h3>Lotes de entrada desta fazenda</h3>
          {loadingPurchases && <p className="hint">Carregando…</p>}
          {!loadingPurchases && purchases.length === 0 && <p className="hint">Nenhum lote de entrada ainda.</p>}
          {!loadingPurchases && purchases.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Vendedor</th>
                  <th>Qtde.</th>
                  <th>Peso lote (@)</th>
                  <th>Valor/@</th>
                  <th>Valor total</th>
                  <th>Identificador</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <td>{formatDate(p.entry_date)}</td>
                    <td>{p.seller}</td>
                    <td>{p.quantity}</td>
                    <td>{formatNumber(p.lot_weight_arrobas)}</td>
                    <td>{formatCurrency(p.price_per_arroba)}</td>
                    <td>{formatCurrency(p.total_value)}</td>
                    <td>{p.lot_identifier}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  )
}
