import { describe, expect, it } from 'vitest'
import {
  cattleLotIdentifier,
  cattleLotFinancials,
  cattleSaleGain,
  findWeightRange,
  stockWeightSummary,
  latestStockWeighingsByFarm,
  topExpenseCategories,
  type WeightRange,
} from './calculations'

describe('cattleLotIdentifier', () => {
  it('concatena vendedor-data-quantidade-peso separados por hífen', () => {
    expect(cattleLotIdentifier('João da Silva', '2026-12-01', 50, 600)).toBe('João da Silva-2026-12-01-50-600')
  })
})

describe('cattleLotFinancials', () => {
  it('calcula peso médio/cab., valor médio/cab. e valor total do lote', () => {
    const result = cattleLotFinancials(50, 600, 300)
    expect(result.avgWeightPerHeadArrobas).toBe(12)
    expect(result.avgValuePerHead).toBe(3600)
    expect(result.totalValue).toBe(180000)
  })
})

describe('cattleSaleGain', () => {
  it('retorna tudo null sem lote de compra vinculado', () => {
    const result = cattleSaleGain(null, { exitDate: '2026-12-10', lotWeightArrobas: 650, pricePerArroba: 310 })
    expect(result).toEqual({ periodDays: null, arrobaGain: null, dailyGainArrobas: null, gainValue: null })
  })

  it('retorna tudo null quando a data de saída não é posterior à de entrada', () => {
    const result = cattleSaleGain(
      { entryDate: '2026-12-10', lotWeightArrobas: 600 },
      { exitDate: '2026-12-10', lotWeightArrobas: 650, pricePerArroba: 310 },
    )
    expect(result.periodDays).toBeNull()
  })

  it('calcula dias, ganho em arrobas, GMD em @/dia e valorização quando há lote vinculado', () => {
    const result = cattleSaleGain(
      { entryDate: '2026-11-10', lotWeightArrobas: 600 },
      { exitDate: '2026-12-10', lotWeightArrobas: 650, pricePerArroba: 310 },
    )
    expect(result.periodDays).toBe(30)
    expect(result.arrobaGain).toBe(50)
    expect(result.dailyGainArrobas).toBeCloseTo(1.6667, 3)
    expect(result.gainValue).toBe(15500)
  })

  it('aceita ganho negativo (prejuízo de peso) sem transformar em zero', () => {
    const result = cattleSaleGain(
      { entryDate: '2026-11-10', lotWeightArrobas: 600 },
      { exitDate: '2026-12-10', lotWeightArrobas: 580, pricePerArroba: 310 },
    )
    expect(result.arrobaGain).toBe(-20)
    expect(result.gainValue).toBe(-6200)
  })
})

const ranges: WeightRange[] = [
  { id: '1', label: 'Bezerro', minKg: 0, maxKg: 240, pricePerArroba: 320, dressingPct: 0.5 },
  { id: '2', label: 'Garrote', minKg: 240, maxKg: 375, pricePerArroba: 300, dressingPct: 0.52 },
  { id: '3', label: 'Boi magro', minKg: 375, maxKg: null, pricePerArroba: 290, dressingPct: 0.54 },
]

describe('findWeightRange', () => {
  it('encontra a faixa correta pelo peso', () => {
    expect(findWeightRange(200, ranges)?.label).toBe('Bezerro')
    expect(findWeightRange(300, ranges)?.label).toBe('Garrote')
    expect(findWeightRange(500, ranges)?.label).toBe('Boi magro')
  })

  it('retorna null quando nenhuma faixa cobre o peso', () => {
    expect(findWeightRange(-10, ranges)).toBeNull()
  })
})

describe('stockWeightSummary', () => {
  it('agrupa pesagens por categoria com cabeças, arrobas e valor', () => {
    const summary = stockWeightSummary(
      [
        { farmId: 'f1', animalWeightKg: 300, weighDate: '2026-12-01' },
        { farmId: 'f1', animalWeightKg: 320, weighDate: '2026-12-01' },
      ],
      ranges,
    )
    const garrote = summary.find((s) => s.label === 'Garrote')
    expect(garrote?.headCount).toBe(2)
    expect(garrote?.totalArrobas).toBeCloseTo((300 * 0.52) / 15 + (320 * 0.52) / 15, 5)
  })

  it('agrupa pesos fora das faixas cadastradas sem quebrar', () => {
    const summary = stockWeightSummary([{ farmId: 'f1', animalWeightKg: -5, weighDate: '2026-12-01' }], ranges)
    expect(summary[0].label).toBe('Fora das faixas cadastradas')
    expect(summary[0].totalValue).toBe(0)
  })
})

describe('latestStockWeighingsByFarm', () => {
  it('mantém só a pesagem mais recente de cada fazenda', () => {
    const entries = [
      { farmId: 'f1', animalWeightKg: 300, weighDate: '2026-11-01' },
      { farmId: 'f1', animalWeightKg: 320, weighDate: '2026-12-01' },
      { farmId: 'f2', animalWeightKg: 280, weighDate: '2026-12-05' },
    ]
    const latest = latestStockWeighingsByFarm(entries)
    expect(latest).toHaveLength(2)
    expect(latest.find((e) => e.farmId === 'f1')?.animalWeightKg).toBe(320)
  })
})

describe('topExpenseCategories', () => {
  it('soma por categoria e ordena do maior para o menor', () => {
    const totals = topExpenseCategories([
      { category: 'Ração', amount: 100 },
      { category: 'Ração', amount: 50 },
      { category: 'Sal mineral', amount: 30 },
      { category: null, amount: 10 },
    ])
    expect(totals[0]).toEqual({ category: 'Ração', total: 150 })
    expect(totals.find((t) => t.category === 'Sem categoria')?.total).toBe(10)
  })
})
