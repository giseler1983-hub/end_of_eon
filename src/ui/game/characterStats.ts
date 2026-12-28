import type {
  DecimalStatId,
  PercentStatId,
  RateStatId,
} from '@/engine/systems/stats/types'

export type StatRowDef =
  | { readonly key: DecimalStatId; readonly label: string; readonly format: 'decimal' }
  | { readonly key: PercentStatId; readonly label: string; readonly format: 'percent' }
  | { readonly key: RateStatId; readonly label: string; readonly format: 'rate' }
  | { readonly key: 'health' | 'mana'; readonly label: string; readonly format: 'vital' }

export interface StatSectionRows {
  readonly left: readonly StatRowDef[]
  readonly right: readonly StatRowDef[]
}

export const PRIMARY_STAT_ROWS: StatSectionRows = {
  left: [
    { key: 'health', label: 'Здоровье', format: 'vital' },
    { key: 'strength', label: 'Сила', format: 'decimal' },
    { key: 'intelligence', label: 'Интеллект', format: 'decimal' },
    { key: 'endurance', label: 'Выносливость', format: 'decimal' },
    { key: 'dexterity', label: 'Ловкость', format: 'decimal' },
    { key: 'vitality', label: 'Живучесть', format: 'decimal' },
  ],
  right: [
    { key: 'mana', label: 'Мана', format: 'vital' },
    { key: 'recovery', label: 'Восстановление', format: 'decimal' },
    { key: 'runSpeed', label: 'Скорость бега', format: 'rate' },
    { key: 'hpRegenPerSecond', label: 'Скорость регенерации HP', format: 'rate' },
    { key: 'mpRegenPerSecond', label: 'Скорость регенерации MP', format: 'rate' },
  ],
}

export const ATTACK_STAT_ROWS: StatSectionRows = {
  left: [
    { key: 'physicalAccuracy', label: 'Точность', format: 'decimal' },
    { key: 'physicalDamage', label: 'Урон (физ.)', format: 'decimal' },
    { key: 'fireDamage', label: 'Урон (огонь)', format: 'decimal' },
    { key: 'coldDamage', label: 'Урон (холод)', format: 'decimal' },
    { key: 'poisonDamage', label: 'Урон (яд)', format: 'decimal' },
    { key: 'undeadDamage', label: 'Урон (нежить)', format: 'decimal' },
  ],
  right: [
    { key: 'critChance', label: 'Шанс крит. удара', format: 'percent' },
    { key: 'critMultiplier', label: 'Крит. урон', format: 'percent' },
    { key: 'chaosDamage', label: 'Урон (хаос)', format: 'decimal' },
    { key: 'bleedDamage', label: 'Урон (кровотеч.)', format: 'decimal' },
    { key: 'divineDamage', label: 'Урон (свет)', format: 'decimal' },
  ],
}

export const DEFENSE_STAT_ROWS: StatSectionRows = {
  left: [
    { key: 'defensePercent', label: 'Защита', format: 'percent' },
    { key: 'evasionPercent', label: 'Уклонение', format: 'percent' },
    { key: 'fireResistance', label: 'Сопротивление огню', format: 'percent' },
    { key: 'coldResistance', label: 'Сопротивление холоду', format: 'percent' },
    { key: 'poisonResistance', label: 'Сопротивление яду', format: 'percent' },
  ],
  right: [
    { key: 'bleedResistance', label: 'Сопротивление кровотеч.', format: 'percent' },
    { key: 'undeadResistance', label: 'Сопротивление нежити', format: 'percent' },
    { key: 'divineResistance', label: 'Сопротивление свету', format: 'percent' },
    { key: 'chaosResistance', label: 'Сопротивление хаосу', format: 'percent' },
  ],
}

export type StatisticRowKey =
  | 'monstersKilled'
  | 'highestDamageDealt'
  | 'highestDamageTaken'
  | 'locationsCleared'

export interface StatisticsRowDef {
  readonly key: StatisticRowKey
  readonly label: string
}

export const CHARACTER_STATISTICS_ROWS: readonly StatisticsRowDef[] = [
  { key: 'monstersKilled', label: 'Убито монстров' },
  { key: 'highestDamageDealt', label: 'Самый большой нанесённый урон' },
  { key: 'highestDamageTaken', label: 'Самый большой полученный урон' },
  { key: 'locationsCleared', label: 'Пройдено локаций' },
]