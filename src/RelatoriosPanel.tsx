import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { useAccessibleFarms } from './useAccessibleFarms'
import { formatCurrency, formatDate, formatDays, formatNumber } from './format'
import {
  latestStockWeighingsByFarm,
  stockWeightSummary,
  topExpenseCategories,
  type StockWeighingEntry,
  type WeightRange,
} from './calculations'

type ReportTab = 'estoque' | 'despesas' | 'vendas' | 'entradas'

type ExpenseRow = {
  id: string
  description: string
  expense_date: string
  supplier: string | null
  amount: number
  quantity: number
  expense_categories: { name: string } | { name: string }[] | null
}

type SaleRow = {
  id: string
  exit_date: string
  buyer: string
  quantity: number
  lot_weight_arrobas: number
  price_per_arroba: number
  total_value: number
  period_days: number | null
  arroba_gain: number | null
  daily_gain_arrobas: number | null
  gain_value: number | null
}

type PurchaseRow = {
  id: string
  entry_date: string
  seller: string
  quantity: number
  lot_weight_arrobas: number
  price_per_arroba: number
  avg_weight_per_head_arrobas: number
  avg_value_per_head: number
  total_value: number
  lot_identifier: string
}

function categoryName(value: ExpenseRow['expense_categories']): string | null {
  if (!value) return null
  return Array.isArray(value) ? value[0]?.name ?? null : value.name
}

export function RelatoriosPanel() {
  const [tab, setTab] = useState<ReportTab>('estoque')
  const { farms, loading: farmsLoading } = useAccessibleFarms()
  const [farmId, setFarmId] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const farmIds = useMemo(() => farms.map((f) => f.id), [farms])
  const selectedFarmIds = farmId === 'all' ? farmIds : [farmId]

  return (
    <section className="panel">
      <h2>Relatórios</h2>

      <nav className="sub-nav">
        <button className={tab === 'estoque' ? 'active' : ''} onClick={() => setTab('estoque')}>
          Estoque
        </button>
        <button className={tab === 'despesas' ? 'active' : ''} onClick={() => setTab('despesas')}>
          Despesas destrinchadas
        </button>
        <button className={tab === 'vendas' ? 'active' : ''} onClick={() => setTab('vendas')}>
          Vendas destrinchadas
        </button>
        <button className={tab === 'entradas' ? 'active' : ''} onClick={() => setTab('entradas')}>
          Entradas destrinchadas
        </button>
      </nav>

      <div className="form-card" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <label className="field" style={{ minWidth: 180, marginBottom: 0 }}>
          <span>Fazenda</span>
          <select value={farmId} onChange={(e) => setFarmId(e.target.value)} disabled={farmsLoading}>
            <option value="all">Todas as liberadas</option>
            {farms.map((farm) => (
              <option key={farm.id} value={farm.id}>
                {farm.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ minWidth: 150, marginBottom: 0 }}>
          <span>De</span>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </label>
        <label className="field" style={{ minWidth: 150, marginBottom: 0 }}>
          <span>Até</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </label>
      </div>

      {farmsLoading ? (
        <p className="hint">Carregando fazendas…</p>
      ) : farms.length === 0 ? (
        <p className="hint">Nenhuma fazenda liberada para você ainda. Peça ao administrador.</p>
      ) : (
        <>
          {tab === 'estoque' && <EstoqueTab farmIds={selectedFarmIds} dateFrom={dateFrom} dateTo={dateTo} />}
          {tab === 'despesas' && <DespesasTab farmIds={selectedFarmIds} dateFrom={dateFrom} dateTo={dateTo} />}
          {tab === 'vendas' && <VendasTab farmIds={selectedFarmIds} dateFrom={dateFrom} dateTo={dateTo} />}
          {tab === 'entradas' && <EntradasTab farmIds={selectedFarmIds} dateFrom={dateFrom} dateTo={dateTo} />}
        </>
      )}
    </section>
  )
}

type TabProps = { farmIds: string[]; dateFrom: string; dateTo: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyDateRange(query: any, column: string, dateFrom: string, dateTo: string) {
  let q = query
  if (dateFrom) q = q.gte(column, dateFrom)
  if (dateTo) q = q.lte(column, dateTo)
  return q
}

function EstoqueTab({ farmIds, dateFrom, dateTo }: TabProps) {
  const [entries, setEntries] = useState<StockWeighingEntry[]>([])
  const [ranges, setRanges] = useState<WeightRange[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (farmIds.length === 0) {
        setEntries([])
        setLoading(false)
        return
      }
      setLoading(true)
      setErrorMsg(null)
      const [weighingsRes, categoriesRes] = await Promise.all([
        applyDateRange(
          supabase.from('stock_weighings').select('farm_id, animal_weight_kg, weigh_date').in('farm_id', farmIds),
          'weigh_date',
          dateFrom,
          dateTo,
        ),
        supabase.from('weight_categories').select('id, label, min_kg, max_kg, price_per_arroba, dressing_pct'),
      ])
      if (cancelled) return
      if (weighingsRes.error || categoriesRes.error) {
        setErrorMsg('Não foi possível carregar o estoque agora. Tente novamente em instantes.')
        setEntries([])
        setRanges([])
      } else {
        setEntries(
          (weighingsRes.data ?? []).map((row: any) => ({
            farmId: row.farm_id,
            animalWeightKg: row.animal_weight_kg,
            weighDate: row.weigh_date,
          })),
        )
        setRanges(
          (categoriesRes.data ?? []).map((row: any) => ({
            id: row.id,
            label: row.label,
            minKg: row.min_kg,
            maxKg: row.max_kg,
            pricePerArroba: row.price_per_arroba,
            dressingPct: row.dressing_pct,
          })),
        )
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [farmIds.join(','), dateFrom, dateTo])

  if (loading) return <p className="hint">Carregando estoque…</p>
  if (errorMsg) return <p className="field-error">{errorMsg}</p>

  const latest = latestStockWeighingsByFarm(entries)
  const summary = stockWeightSummary(latest, ranges)
  const totalHead = summary.reduce((sum, s) => sum + s.headCount, 0)
  const totalArrobas = summary.reduce((sum, s) => sum + s.totalArrobas, 0)
  const totalValue = summary.reduce((sum, s) => sum + s.totalValue, 0)

  if (latest.length === 0) {
    return <p className="hint">Nenhuma pesagem de estoque lançada ainda para esse filtro.</p>
  }

  return (
    <div>
      <div className="summary-cards">
        <div className="summary-card">
          <div className="value">{formatNumber(totalHead)}</div>
          <div className="label">Quantidade de animais</div>
        </div>
        <div className="summary-card">
          <div className="value">{formatNumber(totalArrobas, ' @')}</div>
          <div className="label">Total de arrobas em estoque</div>
        </div>
        <div className="summary-card">
          <div className="value">{formatCurrency(totalValue)}</div>
          <div className="label">Valor total de arrobas</div>
        </div>
      </div>

      <table style={{ marginBottom: 16 }}>
        <thead>
          <tr>
            <th>Categoria de peso</th>
            <th>Qtde. de animais</th>
            <th>Valor médio por animal</th>
          </tr>
        </thead>
        <tbody>
          {summary.map((row) => (
            <tr key={row.label}>
              <td>{row.label}</td>
              <td>{formatNumber(row.headCount)}</td>
              <td>{formatCurrency(row.avgValuePerHead)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DespesasTab({ farmIds, dateFrom, dateTo }: TabProps) {
  const [rows, setRows] = useState<ExpenseRow[]>([])
  const [categoryFilter, setCategoryFilter] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (farmIds.length === 0) {
        setRows([])
        setLoading(false)
        return
      }
      setLoading(true)
      setErrorMsg(null)
      let query = supabase
        .from('expenses')
        .select('id, description, expense_date, supplier, amount, quantity, expense_categories(name)')
        .in('farm_id', farmIds)
        .order('expense_date', { ascending: false })
      query = applyDateRange(query, 'expense_date', dateFrom, dateTo)
      if (supplierFilter.trim()) query = query.ilike('supplier', `%${supplierFilter.trim()}%`)
      const { data, error } = await query
      if (cancelled) return
      if (error) {
        setErrorMsg('Não foi possível carregar as despesas agora. Tente novamente em instantes.')
        setRows([])
      } else {
        setRows((data ?? []) as unknown as ExpenseRow[])
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [farmIds.join(','), dateFrom, dateTo, supplierFilter])

  if (loading) return <p className="hint">Carregando despesas…</p>
  if (errorMsg) return <p className="field-error">{errorMsg}</p>

  const filtered = categoryFilter
    ? rows.filter((row) => (categoryName(row.expense_categories) ?? 'Sem categoria') === categoryFilter)
    : rows
  const categories = [...new Set(rows.map((row) => categoryName(row.expense_categories) ?? 'Sem categoria'))].sort()
  const total = filtered.reduce((sum, row) => sum + row.amount * row.quantity, 0)
  const topCategories = topExpenseCategories(
    filtered.map((row) => ({ category: categoryName(row.expense_categories), amount: row.amount * row.quantity })),
  )

  return (
    <div>
      <div className="form-card" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <label className="field" style={{ minWidth: 180, marginBottom: 0 }}>
          <span>Categoria</span>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">Todas</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ minWidth: 180, marginBottom: 0 }}>
          <span>Fornecedor</span>
          <input
            type="text"
            placeholder="Buscar fornecedor…"
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
          />
        </label>
      </div>

      <p>
        Total do filtro atual: <strong>{formatCurrency(total)}</strong>
      </p>

      {filtered.length === 0 ? (
        <p className="hint">Nenhuma despesa lançada ainda para esse filtro.</p>
      ) : (
        <table style={{ marginBottom: 20 }}>
          <thead>
            <tr>
              <th>Descrição</th>
              <th>Data</th>
              <th>Categoria</th>
              <th>Fornecedor</th>
              <th>Qtde.</th>
              <th>Valor</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td>{row.description}</td>
                <td>{formatDate(row.expense_date)}</td>
                <td>{categoryName(row.expense_categories) ?? 'Sem categoria'}</td>
                <td>{row.supplier ?? '—'}</td>
                <td>{formatNumber(row.quantity)}</td>
                <td>{formatCurrency(row.amount * row.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {topCategories.length > 0 && (
        <>
          <h3 style={{ color: 'var(--green-700)' }}>Maiores categorias de gasto</h3>
          <table>
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {topCategories.map((row) => (
                <tr key={row.category}>
                  <td>{row.category}</td>
                  <td>{formatCurrency(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}

function VendasTab({ farmIds, dateFrom, dateTo }: TabProps) {
  const [rows, setRows] = useState<SaleRow[]>([])
  const [buyerFilter, setBuyerFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (farmIds.length === 0) {
        setRows([])
        setLoading(false)
        return
      }
      setLoading(true)
      setErrorMsg(null)
      let query = supabase
        .from('cattle_sales')
        .select(
          'id, exit_date, buyer, quantity, lot_weight_arrobas, price_per_arroba, total_value, period_days, arroba_gain, daily_gain_arrobas, gain_value',
        )
        .in('farm_id', farmIds)
        .order('exit_date', { ascending: false })
      query = applyDateRange(query, 'exit_date', dateFrom, dateTo)
      if (buyerFilter.trim()) query = query.ilike('buyer', `%${buyerFilter.trim()}%`)
      const { data, error } = await query
      if (cancelled) return
      if (error) {
        setErrorMsg('Não foi possível carregar as vendas agora. Tente novamente em instantes.')
        setRows([])
      } else {
        setRows((data ?? []) as unknown as SaleRow[])
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [farmIds.join(','), dateFrom, dateTo, buyerFilter])

  if (loading) return <p className="hint">Carregando vendas…</p>
  if (errorMsg) return <p className="field-error">{errorMsg}</p>

  return (
    <div>
      <div className="form-card" style={{ maxWidth: 320 }}>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>Comprador</span>
          <input
            type="text"
            placeholder="Buscar comprador…"
            value={buyerFilter}
            onChange={(e) => setBuyerFilter(e.target.value)}
          />
        </label>
      </div>

      {rows.length === 0 ? (
        <p className="hint">Nenhuma venda lançada ainda para esse filtro.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Comprador</th>
              <th>Qtde.</th>
              <th>Peso do lote</th>
              <th>Valor/@</th>
              <th>Valor total</th>
              <th>Dias até venda</th>
              <th>Ganho (@)</th>
              <th>GMD (@/dia)</th>
              <th>Valorização</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatDate(row.exit_date)}</td>
                <td>{row.buyer}</td>
                <td>{formatNumber(row.quantity)}</td>
                <td>{formatNumber(row.lot_weight_arrobas, ' @')}</td>
                <td>{formatCurrency(row.price_per_arroba)}</td>
                <td>{formatCurrency(row.total_value)}</td>
                <td>{formatDays(row.period_days)}</td>
                <td>{formatNumber(row.arroba_gain, ' @')}</td>
                <td>{formatNumber(row.daily_gain_arrobas)}</td>
                <td>{formatCurrency(row.gain_value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function EntradasTab({ farmIds, dateFrom, dateTo }: TabProps) {
  const [rows, setRows] = useState<PurchaseRow[]>([])
  const [sellerFilter, setSellerFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (farmIds.length === 0) {
        setRows([])
        setLoading(false)
        return
      }
      setLoading(true)
      setErrorMsg(null)
      let query = supabase
        .from('cattle_purchases')
        .select(
          'id, entry_date, seller, quantity, lot_weight_arrobas, price_per_arroba, avg_weight_per_head_arrobas, avg_value_per_head, total_value, lot_identifier',
        )
        .in('farm_id', farmIds)
        .order('entry_date', { ascending: false })
      query = applyDateRange(query, 'entry_date', dateFrom, dateTo)
      if (sellerFilter.trim()) query = query.ilike('seller', `%${sellerFilter.trim()}%`)
      const { data, error } = await query
      if (cancelled) return
      if (error) {
        setErrorMsg('Não foi possível carregar as entradas agora. Tente novamente em instantes.')
        setRows([])
      } else {
        setRows((data ?? []) as unknown as PurchaseRow[])
      }
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [farmIds.join(','), dateFrom, dateTo, sellerFilter])

  if (loading) return <p className="hint">Carregando entradas…</p>
  if (errorMsg) return <p className="field-error">{errorMsg}</p>

  return (
    <div>
      <div className="form-card" style={{ maxWidth: 320 }}>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>Vendedor</span>
          <input
            type="text"
            placeholder="Buscar vendedor…"
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value)}
          />
        </label>
      </div>

      {rows.length === 0 ? (
        <p className="hint">Nenhuma entrada lançada ainda para esse filtro.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Vendedor</th>
              <th>Qtde.</th>
              <th>Peso do lote</th>
              <th>Valor/@</th>
              <th>Peso médio/cab.</th>
              <th>Valor médio/cab.</th>
              <th>Valor total</th>
              <th>Identificador do lote</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatDate(row.entry_date)}</td>
                <td>{row.seller}</td>
                <td>{formatNumber(row.quantity)}</td>
                <td>{formatNumber(row.lot_weight_arrobas, ' @')}</td>
                <td>{formatCurrency(row.price_per_arroba)}</td>
                <td>{formatNumber(row.avg_weight_per_head_arrobas, ' @')}</td>
                <td>{formatCurrency(row.avg_value_per_head)}</td>
                <td>{formatCurrency(row.total_value)}</td>
                <td>{row.lot_identifier}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
