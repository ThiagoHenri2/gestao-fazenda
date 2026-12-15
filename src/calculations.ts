// Regras de negócio puras (sem I/O) — ver specs/02, specs/03, specs/04, specs/05.
// Nenhuma função aqui chama Supabase; isso permite testar a matemática isoladamente
// antes de ligar a qualquer tela (CLAUDE.md: "funções puras testadas antes de qualquer tela usar o número").

const ARROBA_KG = 15

// --- Aquisição e venda de lotes (specs/02) ---

/** Identificador de lote: vendedor-data_entrada-quantidade-peso_em_arroba_do_lote. */
export function cattleLotIdentifier(seller: string, entryDate: string, quantity: number, lotWeightArrobas: number): string {
  return [seller.trim(), entryDate, String(quantity), String(lotWeightArrobas)].join('-')
}

export function averageWeightPerHeadArrobas(lotWeightArrobas: number, quantity: number): number {
  return lotWeightArrobas / quantity
}

export function averageValuePerHead(avgWeightArrobasPerHead: number, pricePerArroba: number): number {
  return avgWeightArrobasPerHead * pricePerArroba
}

export function lotTotalValue(lotWeightArrobas: number, pricePerArroba: number): number {
  return lotWeightArrobas * pricePerArroba
}

export type CattleLotFinancials = { avgWeightPerHeadArrobas: number; avgValuePerHead: number; totalValue: number }

/** Peso médio/cabeça, valor médio/cabeça e valor total de um lote de compra ou venda. */
export function cattleLotFinancials(quantity: number, lotWeightArrobas: number, pricePerArroba: number): CattleLotFinancials {
  const avgWeightPerHeadArrobas = averageWeightPerHeadArrobas(lotWeightArrobas, quantity)
  return {
    avgWeightPerHeadArrobas,
    avgValuePerHead: averageValuePerHead(avgWeightPerHeadArrobas, pricePerArroba),
    totalValue: lotTotalValue(lotWeightArrobas, pricePerArroba),
  }
}

export type SaleGainResult = {
  periodDays: number | null
  arrobaGain: number | null
  dailyGainArrobas: number | null
  gainValue: number | null
}

/**
 * Ganho entre a compra e a venda de um mesmo lote, em arrobas (nível de lote).
 * Tudo null sem lote de compra vinculado ou quando a data de saída não é posterior à de entrada —
 * nunca inventa zero (CLAUDE.md).
 */
export function cattleSaleGain(
  purchase: { entryDate: string; lotWeightArrobas: number } | null,
  sale: { exitDate: string; lotWeightArrobas: number; pricePerArroba: number },
): SaleGainResult {
  if (!purchase) return { periodDays: null, arrobaGain: null, dailyGainArrobas: null, gainValue: null }
  const periodDays = (new Date(sale.exitDate).getTime() - new Date(purchase.entryDate).getTime()) / 86_400_000
  if (periodDays <= 0) return { periodDays: null, arrobaGain: null, dailyGainArrobas: null, gainValue: null }
  const arrobaGain = sale.lotWeightArrobas - purchase.lotWeightArrobas
  const dailyGainArrobas = arrobaGain / periodDays
  const gainValue = arrobaGain * sale.pricePerArroba
  return { periodDays, arrobaGain, dailyGainArrobas, gainValue }
}

// --- Categorias de peso e pesagem individual de estoque (specs/04) ---

export type WeightRange = {
  id: string
  label: string
  minKg: number
  maxKg: number | null
  pricePerArroba: number
  dressingPct: number
}

/** Faixa cujo [minKg, maxKg) contém o peso; maxKg null = sem teto. Null se nenhuma faixa cobrir o peso. */
export function findWeightRange(weightKg: number, ranges: WeightRange[]): WeightRange | null {
  const sorted = [...ranges].sort((a, b) => a.minKg - b.minKg)
  return sorted.find((range) => weightKg >= range.minKg && (range.maxKg === null || weightKg < range.maxKg)) ?? null
}

export type StockWeighingEntry = { farmId: string; animalWeightKg: number; weighDate: string }

export type StockCategorySummary = {
  label: string
  headCount: number
  totalArrobas: number
  totalValue: number
  avgValuePerHead: number
}

/** Resume pesagens individuais em categorias de peso (cabeças, arrobas e valor). */
export function stockWeightSummary(entries: StockWeighingEntry[], ranges: WeightRange[]): StockCategorySummary[] {
  const byLabel = new Map<string, { headCount: number; totalArrobas: number; totalValue: number }>()
  for (const entry of entries) {
    const range = findWeightRange(entry.animalWeightKg, ranges)
    const label = range?.label ?? 'Fora das faixas cadastradas'
    const existing = byLabel.get(label) ?? { headCount: 0, totalArrobas: 0, totalValue: 0 }
    existing.headCount += 1
    if (range) {
      const arrobas = (entry.animalWeightKg * range.dressingPct) / ARROBA_KG
      existing.totalArrobas += arrobas
      existing.totalValue += arrobas * range.pricePerArroba
    }
    byLabel.set(label, existing)
  }
  return [...byLabel.entries()]
    .map(([label, v]) => ({
      label,
      headCount: v.headCount,
      totalArrobas: v.totalArrobas,
      totalValue: v.totalValue,
      avgValuePerHead: v.headCount ? v.totalValue / v.headCount : 0,
    }))
    .sort((a, b) => b.headCount - a.headCount)
}

/** Mantém, por fazenda, só as pesagens da data mais recente — o retrato do estoque atual (specs/05). */
export function latestStockWeighingsByFarm(entries: StockWeighingEntry[]): StockWeighingEntry[] {
  const latestDateByFarm = new Map<string, string>()
  for (const entry of entries) {
    const current = latestDateByFarm.get(entry.farmId)
    if (!current || entry.weighDate > current) latestDateByFarm.set(entry.farmId, entry.weighDate)
  }
  return entries.filter((entry) => entry.weighDate === latestDateByFarm.get(entry.farmId))
}

// --- Despesas (specs/03, specs/05) ---

export type ExpenseRecord = { category: string | null; amount: number | null }
export type ExpenseCategoryTotal = { category: string; total: number }

export function topExpenseCategories(records: ExpenseRecord[], limit = 6): ExpenseCategoryTotal[] {
  const byCategory = new Map<string, number>()
  for (const record of records) {
    if (record.amount === null) continue
    const category = record.category?.trim() || 'Sem categoria'
    byCategory.set(category, (byCategory.get(category) ?? 0) + Math.abs(record.amount))
  }
  return [...byCategory.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit)
}
