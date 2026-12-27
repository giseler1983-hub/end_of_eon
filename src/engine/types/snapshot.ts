export interface PlayerSnapshot {
  level: number
  exp: string
  gold: string
}

export interface UiSnapshot {
  elapsedSeconds: number
  kills: number
  enemyHp: string
  player: PlayerSnapshot
}