import type { HeroClassId } from '../data/classes'
import type {
  DecimalStatId,
  PercentStatId,
  RateStatId,
} from '../systems/stats/types'

export interface UiStats {
  decimal: Record<DecimalStatId, string>
  percent: Record<PercentStatId, number>
  rate: Record<RateStatId, number>
}

export interface UiStatistics {
  monstersKilled: string
  highestDamageDealt: string
  highestDamageTaken: string
  locationsCleared: number
}

export interface PlayerSnapshot {
  level: number
  exp: string
  gold: string
  hp: string
  hpMax: string
  mp: string
  mpMax: string
}

export interface UiSnapshot {
  heroName: string
  classId: HeroClassId
  elapsedSeconds: number
  enemyHp: string
  player: PlayerSnapshot
  stats: UiStats
  statistics: UiStatistics
}