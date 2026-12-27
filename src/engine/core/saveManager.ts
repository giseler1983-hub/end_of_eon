import { DEFAULT_CLASS_ID } from '../data/classes'
import type { HeroClassId } from '../data/classes'
import { BALANCE } from '../data/balance'
import { STARTER_ENEMY } from '../data/enemies'
import { Decimal, decimalToString, stringToDecimal } from '../math/decimal'
import type { GameState } from '../types/game'
import type {
  SaveFile,
  SaveSlotIndex,
  SaveSlotMeta,
  SerializedGameState,
} from '../types/save'

export const CURRENT_SAVE_VERSION = 2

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

export function createInitialState(hero: NewHeroInput): GameState {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    heroName: hero.heroName,
    classId: hero.classId,
    elapsedSeconds: 0,
    kills: 0,
    enemyHp: new Decimal(STARTER_ENEMY.baseHp),
    player: {
      level: BALANCE.player.startingLevel,
      exp: new Decimal(0),
      gold: new Decimal(0),
    },
  }
}

export function serializeState(state: GameState): SerializedGameState {
  return {
    heroName: state.heroName,
    classId: state.classId,
    elapsedSeconds: state.elapsedSeconds,
    kills: state.kills,
    enemyHp: decimalToString(state.enemyHp),
    player: {
      level: state.player.level,
      exp: decimalToString(state.player.exp),
      gold: decimalToString(state.player.gold),
    },
  }
}

export function deserializeState(raw: SerializedGameState): GameState {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    heroName: raw.heroName,
    classId: raw.classId,
    elapsedSeconds: raw.elapsedSeconds,
    kills: raw.kills,
    enemyHp: stringToDecimal(raw.enemyHp),
    player: {
      level: raw.player.level,
      exp: stringToDecimal(raw.player.exp),
      gold: stringToDecimal(raw.player.gold),
    },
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
  saveVersion: CURRENT_SAVE_VERSION,
  state: {
    ...save.state,
    heroName: DEFAULT_HERO_NAME,
    classId: DEFAULT_CLASS_ID,
  },
}))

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