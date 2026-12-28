import { decimalToString } from '../../math/decimal'
import type { UiStats } from '../../types/snapshot'
import { DECIMAL_STAT_IDS } from './calculator'
import type { CharacterStats, DecimalStatId } from './types'

export { aggregateStats } from './aggregation'
export { computeStats, DECIMAL_STAT_IDS, StatCalculator } from './calculator'
export type {
  CharacterStatistics,
  CharacterStats,
  DamageTypeStatId,
  DecimalStatId,
  PercentStatId,
  PrimaryStatId,
  RateStatId,
  SecondaryStatId,
  StatComputeInput,
  StatId,
  StatModifier,
  StatModifierKind,
  StatModifierTemplate,
} from './types'

export function serializeStats(stats: CharacterStats): UiStats {
  const decimal = {} as Record<DecimalStatId, string>
  for (const stat of DECIMAL_STAT_IDS) {
    decimal[stat] = decimalToString(stats.decimal[stat])
  }
  return {
    decimal,
    percent: { ...stats.percent },
    rate: { ...stats.rate },
  }
}