import { Decimal } from '../../math/decimal'
import type { StatModifier } from './types'

export interface StatAggregationInput {
  readonly base: Decimal
  readonly modifiers: readonly StatModifier[]
}

export function aggregateStats(input: StatAggregationInput): Decimal {
  let flat = new Decimal(0)
  let increasedPercent = new Decimal(0)
  let more = new Decimal(1)
  let override: Decimal | null = null
  for (const modifier of input.modifiers) {
    if (modifier.kind === 'flat') {
      flat = flat.add(modifier.value)
    } else if (modifier.kind === 'increasedPercent') {
      increasedPercent = increasedPercent.add(modifier.value)
    } else if (modifier.kind === 'more') {
      more = more.mul(modifier.value)
    } else {
      override = modifier.value
    }
  }
  if (override !== null) {
    return override
  }
  return input.base
    .add(flat)
    .mul(new Decimal(1).add(increasedPercent.div(100)))
    .mul(more)
}