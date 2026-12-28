import type Decimal from 'break_eternity.js'
import type { HeroClassId } from '../../data/classes'

export type PrimaryStatId =
  | 'strength'
  | 'intelligence'
  | 'endurance'
  | 'dexterity'
  | 'vitality'
  | 'recovery'

export type DamageTypeStatId =
  | 'physicalDamage'
  | 'fireDamage'
  | 'coldDamage'
  | 'poisonDamage'
  | 'undeadDamage'
  | 'chaosDamage'
  | 'bleedDamage'
  | 'divineDamage'

export type PercentStatId =
  | 'critChance'
  | 'critMultiplier'
  | 'defensePercent'
  | 'evasionPercent'
  | 'fireResistance'
  | 'coldResistance'
  | 'poisonResistance'
  | 'bleedResistance'
  | 'undeadResistance'
  | 'divineResistance'
  | 'chaosResistance'

export type RateStatId = 'runSpeed' | 'hpRegenPerSecond' | 'mpRegenPerSecond'

export type SecondaryStatId =
  | 'maxHealth'
  | 'maxMana'
  | 'totalDamage'
  | 'physicalAccuracy'
  | DamageTypeStatId

export type StatId = PrimaryStatId | SecondaryStatId | PercentStatId | RateStatId

export type DecimalStatId = Exclude<StatId, PercentStatId | RateStatId>

export type StatModifierKind = 'flat' | 'increasedPercent' | 'more' | 'override'

export interface StatModifier {
  readonly stat: StatId
  readonly kind: StatModifierKind
  readonly value: Decimal
}

export interface StatModifierTemplate {
  readonly stat: StatId
  readonly kind: StatModifierKind
  readonly value: number
}

export interface CharacterStats {
  readonly decimal: Readonly<Record<DecimalStatId, Decimal>>
  readonly percent: Readonly<Record<PercentStatId, number>>
  readonly rate: Readonly<Record<RateStatId, number>>
}

export interface CharacterStatistics {
  monstersKilled: Decimal
  highestDamageDealt: Decimal
  highestDamageTaken: Decimal
  locationsCleared: number
}

export interface StatComputeInput {
  readonly classId: HeroClassId
  readonly level: number
  readonly modifiers: readonly StatModifier[]
}