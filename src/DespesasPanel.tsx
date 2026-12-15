import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { useAuth } from './AuthContext'
import { useAccessibleFarms } from './useAccessibleFarms'
import { FarmSelector } from './FarmSelector'
import { formatCurrency, formatDate } from './format'

type ExpenseCategory = { id: string; name: string; active: boolean }

type Expense = {
  id: string
  farm_id: string
  category_id: string | null
  description: string
  expense_date: string
  supplier: string | null
  amount: number
  quantity: number
}

const NEW_CATEGORY_VALUE = '__new__'

export function DespesasPanel() {
  const { profile } = useAuth()
  const { farms, loading: farmsLoading } = useAccessibleFarms()

  const [farmId, setFarmId] = useState<string | null>(null)
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)

  // formulário
  const [categoryId, setCategoryId] = useState<string>('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [description, setDescription] = useState('')
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [supplier, setSupplier] = useState('')
  const [amount, setAmount] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formOk, setFormOk] = useState<string | null>(null)

  // lista + filtros
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [filterCategoryId, setFilterCategoryId] = useState<string>('')
  const [filterStart, setFilterStart] = useState<string>('')
  const [filterEnd, setFilterEnd] = useState<string>('')

  useEffect(() => {
    if (!farmId && farms.length > 0) setFarmId(farms[0].id)
  }, [farms, farmId])

  useEffect(() => {
    let cancelled = false
    async function loadCategories() {
      setCategoriesLoading(true)
      const { data } = await supabase
        .from('expense_categories')
        .select('id, name, active')
        .eq('active', true)
        .order('name')
      if (!cancelled) {
        setCategories((data ?? []) as ExpenseCategory[])
        setCategoriesLoading(false)
      }
    }
    loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  async function loadExpenses() {
    if (!farmId) {
      setExpenses([])
      return
    }
    setListLoading(true)
    let query = supabase
      .from('expenses')
      .select('id, farm_id, category_id, description, expense_date, supplier, amount, quantity')
      .eq('farm_id', farmId)
      .order('expense_date', { ascending: false })
    if (filterCategoryId) query = query.eq('category_id', filterCategoryId)
    if (filterStart) query = query.gte('expense_date', filterStart)
    if (filterEnd) query = query.lte('expense_date', filterEnd)
    const { data, error } = await query
    if (!error) setExpenses((data ?? []) as Expense[])
    setListLoading(false)
  }

  useEffect(() => {
    loadExpenses()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmId, filterCategoryId, filterStart, filterEnd])

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const cat of categories) map.set(cat.id, cat.name)
    return map
  }, [categories])

  const filterTotal = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount * e.quantity, 0),
    [expenses],
  )

  async function handleCreateCategoryInline(): Promise<string | null> {
    const name = newCategoryName.trim()
    if (!name) {
      setFormError('Digite o nome da nova categoria.')
      return null
    }
    const { data, error } = await supabase
      .from('expense_categories')
      .insert({ name })
      .select('id, name, active')
      .single()
    if (error || !data) {
      setFormError('Não foi possível criar a categoria (talvez já exista uma com esse nome).')
      return null
    }
    setCategories((prev) => [...prev, data as ExpenseCategory].sort((a, b) => a.name.localeCompare(b.name)))
    return data.id
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setFormOk(null)

    if (!farmId) {
      setFormError('Selecione a fazenda.')
      return
    }
    if (!description.trim()) {
      setFormError('Descreva a despesa.')
      return
    }
    const amountValue = Number(amount.replace(',', '.'))
    const quantityValue = Number(quantity.replace(',', '.'))
    if (!(amountValue > 0)) {
      setFormError('Informe um valor maior que zero.')
      return
    }
    if (!(quantityValue > 0)) {
      setFormError('Informe uma quantidade maior que zero.')
      return
    }

    setSubmitting(true)

    let finalCategoryId: string | null = categoryId || null
    if (categoryId === NEW_CATEGORY_VALUE) {
      finalCategoryId = await handleCreateCategoryInline()
      if (!finalCategoryId) {
        setSubmitting(false)
        return
      }
    }

    const { error } = await supabase.from('expenses').insert({
      farm_id: farmId,
      category_id: finalCategoryId,
      description: description.trim(),
      expense_date: expenseDate,
      supplier: supplier.trim() || null,
      amount: amountValue,
      quantity: quantityValue,
      created_by: profile?.id,
    })

    setSubmitting(false)

    if (error) {
      setFormError('Não foi possível salvar a despesa. Tente novamente.')
      return
    }

    setFormOk('Despesa lançada com sucesso.')
    setDescription('')
    setSupplier('')
    setAmount('')
    setQuantity('1')
    setCategoryId(finalCategoryId ?? '')
    setNewCategoryName('')
    await loadExpenses()
  }

  if (farmsLoading) return <p className="hint">Carregando fazendas…</p>
  if (farms.length === 0) {
    return <p className="hint">Nenhuma fazenda liberada para você ainda. Peça ao administrador.</p>
  }

  return (
    <section className="panel">
      <h2>Despesas</h2>

      <form className="form-card" onSubmit={handleSubmit}>
        <h3>Lançar despesa</h3>

        <FarmSelector farms={farms} selectedFarmId={farmId} onChange={setFarmId} />

        <label className="field">
          <span>Categoria</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={categoriesLoading || submitting}
          >
            <option value="">Sem categoria</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
            <option value={NEW_CATEGORY_VALUE}>+ Nova categoria…</option>
          </select>
        </label>

        {categoryId === NEW_CATEGORY_VALUE && (
          <label className="field">
            <span>Nome da nova categoria</span>
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="ex.: Ração, Sal mineral, Frete…"
              disabled={submitting}
            />
          </label>
        )}

        <label className="field">
          <span>Descrição</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span>Data da despesa</span>
          <input
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span>Fornecedor (opcional)</span>
          <input
            type="text"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span>Valor (R$)</span>
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span>Quantidade</span>
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={submitting}
          />
        </label>

        {formError && <p className="field-error">{formError}</p>}
        {formOk && <p className="field-ok">{formOk}</p>}

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Lançar despesa'}
        </button>
      </form>

      <div className="form-card">
        <h3>Despesas lançadas</h3>

        <label className="field">
          <span>Filtrar por categoria</span>
          <select value={filterCategoryId} onChange={(e) => setFilterCategoryId(e.target.value)}>
            <option value="">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>De</span>
          <input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} />
        </label>

        <label className="field">
          <span>Até</span>
          <input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} />
        </label>

        <p>
          Total do filtro atual: <strong>{formatCurrency(filterTotal)}</strong>
        </p>

        {listLoading ? (
          <p className="hint">Carregando despesas…</p>
        ) : expenses.length === 0 ? (
          <p className="hint">Nenhuma despesa encontrada para esse filtro.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Fornecedor</th>
                <th>Qtde.</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id}>
                  <td>{formatDate(expense.expense_date)}</td>
                  <td>{expense.description}</td>
                  <td>{expense.category_id ? categoryNameById.get(expense.category_id) ?? '—' : '—'}</td>
                  <td>{expense.supplier ?? '—'}</td>
                  <td>{expense.quantity}</td>
                  <td>{formatCurrency(expense.amount * expense.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}
