import type Decimal from 'break_eternity.js'
import type { HeroClassId } from '../data/classes'

export interface PlayerState {
  level: number
  exp: Decimal
  gold: Decimal
}

export interface GameState {
  saveVersion: number
  heroName: string
  classId: HeroClassId
  elapsedSeconds: number
  kills: number
  enemyHp: Decimal
  player: PlayerState
}