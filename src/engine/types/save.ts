import type { HeroClassId } from '../data/classes'

export interface SerializedPlayerState {
  level: number
  exp: string
  gold: string
}

export interface SerializedCharacterStatistics {
  monstersKilled: string
  highestDamageDealt: string
  highestDamageTaken: string
  locationsCleared: number
}

export interface SerializedGameState {
  heroName: string
  classId: HeroClassId
  elapsedSeconds: number
  statistics: SerializedCharacterStatistics
  enemyHp: string
  player: SerializedPlayerState
}

export interface SaveFile {
  saveVersion: number
  savedAtEpochMs: number
  state: SerializedGameState
}

export interface SaveSlotMeta {
  slotId: string
  heroName: string
  classId: HeroClassId
  level: number
  createdAtEpochMs: number
  lastPlayedEpochMs: number
  playtimeSeconds: number
}

export interface SaveSlotIndex {
  saveVersion: number
  activeSlotId: string | null
  slots: SaveSlotMeta[]
}