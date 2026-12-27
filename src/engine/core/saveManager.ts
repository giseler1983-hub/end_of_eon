import { BALANCE } from '../data/balance'
import { STARTER_ENEMY } from '../data/enemies'
import { Decimal, decimalToString, stringToDecimal } from '../math/decimal'
import type { GameState } from '../types/game'
import type { SaveFile, SerializedGameState } from '../types/save'

export const CURRENT_SAVE_VERSION = 1

export function createInitialState(): GameState {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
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

type SaveMigration = (save: SaveFile) => SaveFile

const saveMigrations = new Map<number, SaveMigration>()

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