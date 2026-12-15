import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { useAuth } from './AuthContext'
import { useAccessibleFarms } from './useAccessibleFarms'
import { FarmSelector } from './FarmSelector'
import { cattleLotFinancials, cattleSaleGain } from './calculations'
import { formatCurrency, formatDate, formatDays, formatNumber } from './format'

type PurchaseOption = { id: string; entry_date: string; lot_weight_arrobas: number; lot_identifier: string }

type CattleSaleRow = {
  id: string
  buyer: string
  exit_date: string
  quantity: number
  lot_weight_arrobas: number
  price_per_arroba: number
  total_value: number
  period_days: number | null
  arroba_gain: number | null
  daily_gain_arrobas: number | null
  gain_value: number | null
}

export function VendasPanel() {
  const { profile } = useAuth()
  const { farms, loading: farmsLoading } = useAccessibleFarms()

  const [farmId, setFarmId] = useState<string | null>(null)
  const [buyer, setBuyer] = useState('')
  const [exitDate, setExitDate] = useState('')
  const [quantity, setQuantity] = useState('')
  const [lotWeightArrobas, setLotWeightArrobas] = useState('')
  const [pricePerArroba, setPricePerArroba] = useState('')
  const [purchaseLotId, setPurchaseLotId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [purchaseOptions, setPurchaseOptions] = useState<PurchaseOption[]>([])
  const [sales, setSales] = useState<CattleSaleRow[]>([])
  const [loadingSales, setLoadingSales] = useState(false)

  useEffect(() => {
    setPurchaseLotId('')
    if (!farmId) {
      setPurchaseOptions([])
      setSales([])
      return
    }
    let cancelled = false
    async function loadPurchases() {
      const { data } = await supabase
        .from('cattle_purchases')
        .select('id, entry_date, lot_weight_arrobas, lot_identifier')
        .eq('farm_id', farmId)
        .order('entry_date', { ascending: false })
      if (!cancelled) setPurchaseOptions((data ?? []) as PurchaseOption[])
    }
    loadPurchases()
    return () => {
      cancelled = true
    }
  }, [farmId])

  useEffect(() => {
    if (!farmId) return
    let cancelled = false
    async function loadSales() {
      setLoadingSales(true)
      const { data } = await supabase
        .from('cattle_sales')
        .select(
          'id, buyer, exit_date, quantity, lot_weight_arrobas, price_per_arroba, total_value, period_days, arroba_gain, daily_gain_arrobas, gain_value',
        )
        .eq('farm_id', farmId)
        .order('exit_date', { ascending: false })
      if (!cancelled) {
        setSales((data ?? []) as CattleSaleRow[])
        setLoadingSales(false)
      }
    }
    loadSales()
    return () => {
      cancelled = true
    }
  }, [farmId, success])

  const quantityNum = Number(quantity)
  const lotWeightNum = Number(lotWeightArrobas)
  const priceNum = Number(pricePerArroba)
  const hasValidPreview = buyer.trim().length > 0 && exitDate.length > 0 && quantityNum > 0 && lotWeightNum > 0 && priceNum > 0

  const previewFinancials = hasValidPreview ? cattleLotFinancials(quantityNum, lotWeightNum, priceNum) : null
  const selectedPurchase = purchaseOptions.find((p) => p.id === purchaseLotId) ?? null
  const previewGain =
    hasValidPreview && selectedPurchase
      ? cattleSaleGain(
          { entryDate: selectedPurchase.entry_date, lotWeightArrobas: selectedPurchase.lot_weight_arrobas },
          { exitDate, lotWeightArrobas: lotWeightNum, pricePerArroba: priceNum },
        )
      : null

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
      setError('Preencha comprador, data, quantidade, peso do lote e valor da arroba corretamente.')
      return
    }
    setSubmitting(true)
    const gain = previewGain ?? { periodDays: null, arrobaGain: null, dailyGainArrobas: null, gainValue: null }
    const { error: insertError } = await supabase.from('cattle_sales').insert({
      farm_id: farmId,
      buyer: buyer.trim(),
      exit_date: exitDate,
      quantity: quantityNum,
      lot_weight_arrobas: lotWeightNum,
      price_per_arroba: priceNum,
      purchase_lot_id: purchaseLotId || null,
      avg_weight_per_head_arrobas: previewFinancials.avgWeightPerHeadArrobas,
      avg_value_per_head: previewFinancials.avgValuePerHead,
      total_value: previewFinancials.totalValue,
      period_days: gain.periodDays,
      arroba_gain: gain.arrobaGain,
      daily_gain_arrobas: gain.dailyGainArrobas,
      gain_value: gain.gainValue,
      created_by: profile.id,
    })
    setSubmitting(false)
    if (insertError) {
      setError('Não foi possível salvar a venda. Confira os dados e tente novamente.')
      return
    }
    setBuyer('')
    setExitDate('')
    setQuantity('')
    setLotWeightArrobas('')
    setPricePerArroba('')
    setPurchaseLotId('')
    setSuccess('Venda salva com sucesso.')
  }

  return (
    <section className="panel">
      <h2>Venda de bovinos</h2>
      <form className="form-card" onSubmit={handleSubmit}>
        <h3>Nova venda</h3>
        <FarmSelector farms={farms} selectedFarmId={farmId} onChange={setFarmId} loading={farmsLoading} />
        <label className="field">
          <span>Comprador</span>
          <input type="text" value={buyer} onChange={(e) => setBuyer(e.target.value)} disabled={submitting} />
        </label>
        <label className="field">
          <span>Data de saída</span>
          <input type="date" value={exitDate} onChange={(e) => setExitDate(e.target.value)} disabled={submitting} />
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
        <label className="field">
          <span>Lote de entrada de referência (opcional)</span>
          <select value={purchaseLotId} onChange={(e) => setPurchaseLotId(e.target.value)} disabled={submitting || !farmId}>
            <option value="">Sem lote vinculado</option>
            {purchaseOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.lot_identifier}
              </option>
            ))}
          </select>
        </label>

        {previewFinancials && (
          <div className="form-card" style={{ background: '#f4f7f5', marginBottom: 16 }}>
            <h3>Prévia</h3>
            <p>Peso médio/cabeça: {formatNumber(previewFinancials.avgWeightPerHeadArrobas, ' @')}</p>
            <p>Valor médio/cabeça: {formatCurrency(previewFinancials.avgValuePerHead)}</p>
            <p>Valor total do lote: {formatCurrency(previewFinancials.totalValue)}</p>
            <p>Dias entre entrada e saída: {previewGain ? formatDays(previewGain.periodDays) : '—'}</p>
            <p>Ganho em arrobas: {previewGain ? formatNumber(previewGain.arrobaGain, ' @') : '—'}</p>
            <p>GMD: {previewGain ? formatNumber(previewGain.dailyGainArrobas, ' @/dia') : '—'}</p>
            <p>Valorização do ganho: {previewGain ? formatCurrency(previewGain.gainValue) : '—'}</p>
          </div>
        )}

        {error && <p className="field-error">{error}</p>}
        {success && <p className="field-ok">{success}</p>}
        <button type="submit" className="btn-primary" disabled={submitting || !farmId}>
          {submitting ? 'Salvando…' : 'Salvar venda'}
        </button>
      </form>

      {farmId && (
        <>
          <h3>Vendas desta fazenda</h3>
          {loadingSales && <p className="hint">Carregando…</p>}
          {!loadingSales && sales.length === 0 && <p className="hint">Nenhuma venda ainda.</p>}
          {!loadingSales && sales.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Comprador</th>
                  <th>Qtde.</th>
                  <th>Peso lote (@)</th>
                  <th>Valor total</th>
                  <th>Dias</th>
                  <th>Ganho (@)</th>
                  <th>GMD (@/dia)</th>
                  <th>Valorização</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDate(s.exit_date)}</td>
                    <td>{s.buyer}</td>
                    <td>{s.quantity}</td>
                    <td>{formatNumber(s.lot_weight_arrobas)}</td>
                    <td>{formatCurrency(s.total_value)}</td>
                    <td>{formatDays(s.period_days)}</td>
                    <td>{formatNumber(s.arroba_gain)}</td>
                    <td>{formatNumber(s.daily_gain_arrobas)}</td>
                    <td>{formatCurrency(s.gain_value)}</td>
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
