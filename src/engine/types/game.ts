import type Decimal from 'break_eternity.js'

export interface PlayerState {
  level: number
  exp: Decimal
  gold: Decimal
}

export interface GameState {
  saveVersion: number
  elapsedSeconds: number
  kills: number
  enemyHp: Decimal
  player: PlayerState
}