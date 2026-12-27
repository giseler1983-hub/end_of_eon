import { Decimal } from '../math/decimal'

export type StatKey = 'damage' | 'maxHp' | 'attackSpeed' | 'critChance'

export type StatModifierKind = 'flat' | 'increasedPercent' | 'more'

export interface StatModifierTemplate {
  readonly stat: StatKey
  readonly kind: StatModifierKind
  readonly value: number
}

export interface StatModifier {
  readonly kind: StatModifierKind
  readonly value: Decimal
}

export interface StatAggregationInput {
  readonly base: Decimal
  readonly modifiers: readonly StatModifier[]
  readonly override?: Decimal
}

export function aggregateStats(input: StatAggregationInput): Decimal {
  if (input.override !== undefined) {
    return input.override
  }
  let flat = new Decimal(0)
  let increasedPercent = new Decimal(0)
  let more = new Decimal(1)
  for (const modifier of input.modifiers) {
    if (modifier.kind === 'flat') {
      flat = flat.add(modifier.value)
    } else if (modifier.kind === 'increasedPercent') {
      increasedPercent = increasedPercent.add(modifier.value)
    } else {
      more = more.mul(modifier.value)
    }
  }
  return input.base
    .add(flat)
    .mul(new Decimal(1).add(increasedPercent.div(100)))
    .mul(more)
}