import Decimal from 'break_eternity.js'

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.floor(totalSeconds)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  const pad = (value: number): string => value.toString().padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(rest)}`
}

export function formatDecimal(value: string): string {
  const numeric = new Decimal(value).toNumber()
  if (!Number.isFinite(numeric)) {
    return value
  }
  return numeric.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
}

export function formatPercent(value: number): string {
  return `${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%`
}

export function formatRate(value: number): string {
  return `${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} /сек`
}