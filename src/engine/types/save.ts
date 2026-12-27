export interface SerializedPlayerState {
  level: number
  exp: string
  gold: string
}

export interface SerializedGameState {
  elapsedSeconds: number
  kills: number
  enemyHp: string
  player: SerializedPlayerState
}

export interface SaveFile {
  saveVersion: number
  savedAtEpochMs: number
  state: SerializedGameState
}