import Decimal from 'break_eternity.js'

export { Decimal }

export function stringToDecimal(value: string): Decimal {
  return new Decimal(value)
}

export function decimalToString(value: Decimal): string {
  return value.toString()
}