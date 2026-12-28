import type Decimal from 'break_eternity.js'
import type { HeroClassId } from '../data/classes'
import type { CharacterStatistics } from '../systems/stats/types'

export interface PlayerState {
  level: number
  exp: Decimal
  gold: Decimal
  hp: Decimal
  mp: Decimal
}

export interface GameState {
  saveVersion: number
  heroName: string
  classId: HeroClassId
  elapsedSeconds: number
  statistics: CharacterStatistics
  enemyHp: Decimal
  player: PlayerState
  playerAttackProgress: number
  enemyAttackProgress: number
  respawnSecondsLeft: number
}