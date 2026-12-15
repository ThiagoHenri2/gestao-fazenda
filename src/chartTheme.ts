// Paleta e convenções de gráficos — ver skill "dataviz" (ordem categórica fixa, nunca ciclada).
export const CATEGORICAL_COLORS = [
  '#257de0', // 1 azul
  '#f47230', // 2 laranja
  '#00b894', // 3 água
  '#f2a600', // 4 amarelo
  '#ee7fac', // 5 magenta
  '#008a17', // 6 verde
  '#6a4ce2', // 7 violeta
  '#ec4647', // 8 vermelho
]

export const CHART_INK = {
  primary: '#191919',
  secondary: '#666666',
  grid: '#e7e7e7',
  baseline: '#c2c2c2',
}

export const CHART_BRAND = '#1f6f4a'

export const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7)
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-')
  return `${MONTHS_PT[Number(month) - 1] ?? month}/${year.slice(2)}`
}

export function groupMonthly<T>(rows: T[], dateField: (row: T) => string, valueField: (row: T) => number) {
  const totals = new Map<string, number>()
  for (const row of rows) {
    const key = monthKey(dateField(row))
    totals.set(key, (totals.get(key) ?? 0) + valueField(row))
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => ({ month: monthLabel(key), value }))
}
