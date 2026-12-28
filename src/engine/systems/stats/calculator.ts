import { BALANCE } from '../../data/balance'
import { getHeroClass } from '../../data/classes'
import { Decimal } from '../../math/decimal'
import { aggregateStats } from './aggregation'
import type {
  CharacterStats,
  DamageTypeStatId,
  DecimalStatId,
  PercentStatId,
  PrimaryStatId,
  RateStatId,
  StatComputeInput,
  StatId,
  StatModifier,
} from './types'

const PRIMARY_STAT_IDS: readonly PrimaryStatId[] = [
  'strength',
  'intelligence',
  'endurance',
  'dexterity',
  'vitality',
  'recovery',
]

const DAMAGE_TYPE_STAT_IDS = [
  'physicalDamage',
  'fireDamage',
  'coldDamage',
  'poisonDamage',
  'undeadDamage',
  'chaosDamage',
  'bleedDamage',
  'divineDamage',
] as const

const PERCENT_STAT_IDS: readonly PercentStatId[] = [
  'critChance',
  'critMultiplier',
  'defensePercent',
  'evasionPercent',
  'fireResistance',
  'coldResistance',
  'poisonResistance',
  'bleedResistance',
  'undeadResistance',
  'divineResistance',
  'chaosResistance',
]

const RATE_STAT_IDS: readonly RateStatId[] = ['runSpeed', 'hpRegenPerSecond', 'mpRegenPerSecond']

export const DECIMAL_STAT_IDS: readonly DecimalStatId[] = [
  ...PRIMARY_STAT_IDS,
  ...DAMAGE_TYPE_STAT_IDS,
  'maxHealth',
  'maxMana',
  'totalDamage',
  'physicalAccuracy',
]

function aggregate(
  base: Decimal,
  stat: StatId,
  modifiers: readonly StatModifier[],
): Decimal {
  return aggregateStats({
    base,
    modifiers: modifiers.filter((modifier) => modifier.stat === stat),
  })
}

export function computeStats(input: StatComputeInput): CharacterStats {
  const heroClass = getHeroClass(input.classId)
  const level = input.level
  const modifiers = [...heroClass.startingStatModifiers, ...input.modifiers]

  const primaryBases = {} as Record<PrimaryStatId, Decimal>
  for (const stat of PRIMARY_STAT_IDS) {
    primaryBases[stat] = new Decimal(heroClass.startingAttributes[stat]).add(
      new Decimal(BALANCE.attributes.growthPerLevel[stat]).mul(level - 1),
    )
  }

  const strength = aggregate(primaryBases.strength, 'strength', modifiers)
  const intelligence = aggregate(primaryBases.intelligence, 'intelligence', modifiers)
  const endurance = aggregate(primaryBases.endurance, 'endurance', modifiers)
  const dexterity = aggregate(primaryBases.dexterity, 'dexterity', modifiers)
  const vitality = aggregate(primaryBases.vitality, 'vitality', modifiers)
  const recovery = aggregate(primaryBases.recovery, 'recovery', modifiers)

  const physicalBase = new Decimal(BALANCE.player.baseDamage)
    .mul(new Decimal(BALANCE.player.damageGrowthPerLevel).pow(level - 1))
    .add(strength.mul(BALANCE.attributes.strengthToPhysicalDamage))

  const physicalDamage = aggregate(physicalBase, 'physicalDamage', modifiers)
  const fireDamage = aggregate(new Decimal(0), 'fireDamage', modifiers)
  const coldDamage = aggregate(new Decimal(0), 'coldDamage', modifiers)
  const poisonDamage = aggregate(new Decimal(0), 'poisonDamage', modifiers)
  const undeadDamage = aggregate(new Decimal(0), 'undeadDamage', modifiers)
  const chaosDamage = aggregate(new Decimal(0), 'chaosDamage', modifiers)
  const bleedDamage = aggregate(new Decimal(0), 'bleedDamage', modifiers)
  const divineDamage = aggregate(new Decimal(0), 'divineDamage', modifiers)

  const damageByType: Record<DamageTypeStatId, Decimal> = {
    physicalDamage,
    fireDamage,
    coldDamage,
    poisonDamage,
    undeadDamage,
    chaosDamage,
    bleedDamage,
    divineDamage,
  }

  let totalDamage = new Decimal(0)
  for (const stat of DAMAGE_TYPE_STAT_IDS) {
    totalDamage = totalDamage.add(damageByType[stat])
  }

  const maxHealth = aggregate(
    new Decimal(BALANCE.player.baseHealth)
      .add(new Decimal(BALANCE.player.healthGrowthPerLevel).mul(level - 1))
      .add(vitality.mul(BALANCE.attributes.vitalityToHealth)),
    'maxHealth',
    modifiers,
  )

  const maxMana = aggregate(
    new Decimal(BALANCE.player.baseMana)
      .add(new Decimal(BALANCE.player.manaGrowthPerLevel).mul(level - 1))
      .add(intelligence.mul(BALANCE.attributes.intelligenceToMana)),
    'maxMana',
    modifiers,
  )

  const physicalAccuracy = aggregate(
    dexterity.mul(BALANCE.attributes.dexterityToAccuracy),
    'physicalAccuracy',
    modifiers,
  )

  const decimal: Record<DecimalStatId, Decimal> = {
    strength,
    intelligence,
    endurance,
    dexterity,
    vitality,
    recovery,
    maxHealth,
    maxMana,
    totalDamage,
    physicalAccuracy,
    ...damageByType,
  }

  const percentBases: Record<PercentStatId, Decimal> = {
    critChance: new Decimal(0),
    critMultiplier: new Decimal(BALANCE.combat.baseCritMultiplierPercent),
    defensePercent: strength.mul(BALANCE.attributes.strengthToDefensePercent),
    evasionPercent: dexterity.mul(BALANCE.attributes.dexterityToEvasionPercent),
    fireResistance: new Decimal(0),
    coldResistance: new Decimal(0),
    poisonResistance: new Decimal(0),
    bleedResistance: new Decimal(0),
    undeadResistance: new Decimal(0),
    divineResistance: new Decimal(0),
    chaosResistance: new Decimal(0),
  }

  const percent = {} as Record<PercentStatId, number>
  for (const stat of PERCENT_STAT_IDS) {
    percent[stat] = aggregate(percentBases[stat], stat, modifiers).toNumber()
  }

  const rateBases: Record<RateStatId, Decimal> = {
    runSpeed: new Decimal(BALANCE.attributes.runSpeedBase).add(
      endurance.mul(BALANCE.attributes.enduranceToRunSpeed),
    ),
    hpRegenPerSecond: recovery.mul(BALANCE.attributes.recoveryToHpRegenPerSecond),
    mpRegenPerSecond: recovery.mul(BALANCE.attributes.recoveryToMpRegenPerSecond),
  }

  const rate = {} as Record<RateStatId, number>
  for (const stat of RATE_STAT_IDS) {
    rate[stat] = aggregate(rateBases[stat], stat, modifiers).toNumber()
  }

  return { decimal, percent, rate }
}

export class StatCalculator {
  private input: StatComputeInput
  private cached: CharacterStats | null = null
  private dirty = true

  constructor(input: StatComputeInput) {
    this.input = input
  }

  setInput(input: StatComputeInput): void {
    this.input = input
    this.dirty = true
  }

  addModifier(modifier: StatModifier): void {
    this.input = { ...this.input, modifiers: [...this.input.modifiers, modifier] }
    this.dirty = true
  }

  markDirty(): void {
    this.dirty = true
  }

  getStats(): CharacterStats {
    if (this.dirty || this.cached === null) {
      this.cached = computeStats(this.input)
      this.dirty = false
    }
    return this.cached
  }
}