import { DEFAULT_CLASS_ID } from '../data/classes'
import type { HeroClassId } from '../data/classes'
import { BALANCE } from '../data/balance'
import { STARTER_ENEMY } from '../data/enemies'
import { Decimal, decimalToString, stringToDecimal } from '../math/decimal'
import { computeStats } from '../systems/stats'
import type { CharacterStatistics } from '../systems/stats/types'
import type { GameState } from '../types/game'
import type {
  SaveFile,
  SaveSlotIndex,
  SaveSlotMeta,
  SerializedCharacterStatistics,
  SerializedGameState,
} from '../types/save'

export const CURRENT_SAVE_VERSION = 3

export const SLOT_INDEX_STORAGE_KEY = 'endofeon:slots'
export const LEGACY_SAVE_STORAGE_KEY = 'endofeon:save'

const SLOT_KEY_PREFIX = 'endofeon:slot:'

export const DEFAULT_HERO_NAME = 'Странник'

export function slotStorageKey(slotId: string): string {
  return `${SLOT_KEY_PREFIX}${slotId}`
}

export interface NewHeroInput {
  readonly heroName: string
  readonly classId: HeroClassId
}

function createZeroStatistics(): CharacterStatistics {
  return {
    monstersKilled: new Decimal(0),
    highestDamageDealt: new Decimal(0),
    highestDamageTaken: new Decimal(0),
    locationsCleared: 0,
  }
}

function statisticsToSerialized(statistics: CharacterStatistics): SerializedCharacterStatistics {
  return {
    monstersKilled: decimalToString(statistics.monstersKilled),
    highestDamageDealt: decimalToString(statistics.highestDamageDealt),
    highestDamageTaken: decimalToString(statistics.highestDamageTaken),
    locationsCleared: statistics.locationsCleared,
  }
}

function statisticsFromSerialized(raw: SerializedCharacterStatistics): CharacterStatistics {
  return {
    monstersKilled: stringToDecimal(raw.monstersKilled),
    highestDamageDealt: stringToDecimal(raw.highestDamageDealt),
    highestDamageTaken: stringToDecimal(raw.highestDamageTaken),
    locationsCleared: raw.locationsCleared,
  }
}

function computeFullVitals(classId: HeroClassId, level: number): { hp: Decimal; mp: Decimal } {
  const stats = computeStats({ classId, level, modifiers: [] })
  return { hp: stats.decimal.maxHealth, mp: stats.decimal.maxMana }
}

export function createInitialState(hero: NewHeroInput): GameState {
  const vitals = computeFullVitals(hero.classId, BALANCE.player.startingLevel)
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    heroName: hero.heroName,
    classId: hero.classId,
    elapsedSeconds: 0,
    statistics: createZeroStatistics(),
    enemyHp: new Decimal(STARTER_ENEMY.baseHp),
    player: {
      level: BALANCE.player.startingLevel,
      exp: new Decimal(0),
      gold: new Decimal(0),
      hp: vitals.hp,
      mp: vitals.mp,
    },
    playerAttackProgress: 0,
    enemyAttackProgress: 0,
    respawnSecondsLeft: 0,
  }
}

export function serializeState(state: GameState): SerializedGameState {
  return {
    heroName: state.heroName,
    classId: state.classId,
    elapsedSeconds: state.elapsedSeconds,
    statistics: statisticsToSerialized(state.statistics),
    enemyHp: decimalToString(state.enemyHp),
    player: {
      level: state.player.level,
      exp: decimalToString(state.player.exp),
      gold: decimalToString(state.player.gold),
    },
  }
}

export function deserializeState(raw: SerializedGameState): GameState {
  const vitals = computeFullVitals(raw.classId, raw.player.level)
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    heroName: raw.heroName,
    classId: raw.classId,
    elapsedSeconds: raw.elapsedSeconds,
    statistics: statisticsFromSerialized(raw.statistics),
    enemyHp: stringToDecimal(raw.enemyHp),
    player: {
      level: raw.player.level,
      exp: stringToDecimal(raw.player.exp),
      gold: stringToDecimal(raw.player.gold),
      hp: vitals.hp,
      mp: vitals.mp,
    },
    playerAttackProgress: 0,
    enemyAttackProgress: 0,
    respawnSecondsLeft: 0,
  }
}

export function createSaveFile(state: GameState): SaveFile {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    savedAtEpochMs: Date.now(),
    state: serializeState(state),
  }
}

export function isSaveFile(value: unknown): value is SaveFile {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    typeof record['saveVersion'] === 'number' &&
    typeof record['savedAtEpochMs'] === 'number' &&
    typeof record['state'] === 'object' &&
    record['state'] !== null
  )
}

type SaveMigration = (save: SaveFile) => SaveFile

const saveMigrations = new Map<number, SaveMigration>()

saveMigrations.set(1, (save) => ({
  ...save,
  saveVersion: 2,
  state: {
    ...save.state,
    heroName: DEFAULT_HERO_NAME,
    classId: DEFAULT_CLASS_ID,
  },
}))

function readLegacyKills(value: unknown): number {
  if (typeof value !== 'object' || value === null) {
    return 0
  }
  const record = value as Record<string, unknown>
  return typeof record['kills'] === 'number' ? record['kills'] : 0
}

saveMigrations.set(2, (save) => {
  const legacyKills = readLegacyKills(save.state)
  return {
    ...save,
    saveVersion: CURRENT_SAVE_VERSION,
    state: {
      heroName: save.state.heroName,
      classId: save.state.classId,
      elapsedSeconds: save.state.elapsedSeconds,
      statistics: {
        monstersKilled: new Decimal(legacyKills).toString(),
        highestDamageDealt: new Decimal(0).toString(),
        highestDamageTaken: new Decimal(0).toString(),
        locationsCleared: 0,
      },
      enemyHp: save.state.enemyHp,
      player: save.state.player,
    },
  }
})

export function migrateSave(save: SaveFile): SaveFile {
  let current = save
  while (current.saveVersion < CURRENT_SAVE_VERSION) {
    const migration = saveMigrations.get(current.saveVersion)
    if (!migration) {
      break
    }
    current = migration(current)
  }
  return current
}

export function createSlotIndex(): SaveSlotIndex {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    activeSlotId: null,
    slots: [],
  }
}

export function createSlotMeta(hero: NewHeroInput, slotId: string): SaveSlotMeta {
  const now = Date.now()
  return {
    slotId,
    heroName: hero.heroName,
    classId: hero.classId,
    level: BALANCE.player.startingLevel,
    createdAtEpochMs: now,
    lastPlayedEpochMs: now,
    playtimeSeconds: 0,
  }
}

export function sortSlotsByLastPlayed(slots: readonly SaveSlotMeta[]): SaveSlotMeta[] {
  return [...slots].sort((a, b) => b.lastPlayedEpochMs - a.lastPlayedEpochMs)
}

export function findLastActiveSlot(index: SaveSlotIndex): SaveSlotMeta | null {
  if (index.slots.length === 0) {
    return null
  }
  return sortSlotsByLastPlayed(index.slots)[0]
}

export function upsertSlotMeta(index: SaveSlotIndex, meta: SaveSlotMeta): SaveSlotIndex {
  const withoutCurrent = index.slots.filter((slot) => slot.slotId !== meta.slotId)
  return {
    ...index,
    slots: [...withoutCurrent, meta],
  }
}

export function removeSlotFromIndex(index: SaveSlotIndex, slotId: string): SaveSlotIndex {
  return {
    ...index,
    activeSlotId: index.activeSlotId === slotId ? null : index.activeSlotId,
    slots: index.slots.filter((slot) => slot.slotId !== slotId),
  }
}

function isSaveSlotMeta(value: unknown): value is SaveSlotMeta {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    typeof record['slotId'] === 'string' &&
    typeof record['heroName'] === 'string' &&
    typeof record['classId'] === 'string' &&
    typeof record['level'] === 'number' &&
    typeof record['createdAtEpochMs'] === 'number' &&
    typeof record['lastPlayedEpochMs'] === 'number' &&
    typeof record['playtimeSeconds'] === 'number'
  )
}

export function parseSlotIndex(raw: unknown): SaveSlotIndex | null {
  if (typeof raw !== 'object' || raw === null) {
    return null
  }
  const record = raw as Record<string, unknown>
  if (typeof record['saveVersion'] !== 'number' || !Array.isArray(record['slots'])) {
    return null
  }
  const slots = record['slots'].filter(isSaveSlotMeta)
  const rawActive = record['activeSlotId']
  const activeSlotId =
    typeof rawActive === 'string' && slots.some((slot) => slot.slotId === rawActive)
      ? rawActive
      : null
  return {
    saveVersion: record['saveVersion'],
    activeSlotId,
    slots,
  }
}