import type { HeroClassId } from '../data/classes'

export interface PlayerSnapshot {
  level: number
  exp: string
  gold: string
}

export interface UiSnapshot {
  heroName: string
  classId: HeroClassId
  elapsedSeconds: number
  kills: number
  enemyHp: string
  player: PlayerSnapshot
}