import { create } from 'zustand'
import { DEFAULT_CLASS_ID } from '@/engine/data/classes'
import {
  CURRENT_SAVE_VERSION,
  DEFAULT_HERO_NAME,
  LEGACY_SAVE_STORAGE_KEY,
  SLOT_INDEX_STORAGE_KEY,
  createSlotIndex,
  createSlotMeta,
  findLastActiveSlot,
  isSaveFile,
  migrateSave,
  parseSlotIndex,
  removeSlotFromIndex,
  slotStorageKey,
  sortSlotsByLastPlayed,
} from '@/engine/core/saveManager'
import type { EngineCommand, EngineEvent, EngineStatus } from '@/engine/types/protocol'
import type { SaveFile, SaveSlotIndex, SaveSlotMeta } from '@/engine/types/save'
import type { UiSnapshot } from '@/engine/types/snapshot'

const AUTOSAVE_INTERVAL_MS = 30_000

export type GameScreen = 'title' | 'heroSelect' | 'game'

export type CharacterPanelTab = 'info' | 'activeSkills' | 'passiveSkills'

export type WorldPanelTab = 'location' | 'actMap' | 'actList'

export type InventoryCategory = 'items' | 'skillRunes' | 'effectRunes' | 'upgrades'

let worker: Worker | null = null
let initialized = false

function generateSlotId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function writeSlotIndex(index: SaveSlotIndex): void {
  localStorage.setItem(SLOT_INDEX_STORAGE_KEY, JSON.stringify(index))
}

function readSlotIndex(): SaveSlotIndex | null {
  const raw = localStorage.getItem(SLOT_INDEX_STORAGE_KEY)
  if (raw === null) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    return parseSlotIndex(parsed)
  } catch {
    return null
  }
}

function migrateLegacySave(): SaveSlotIndex {
  const raw = localStorage.getItem(LEGACY_SAVE_STORAGE_KEY)
  if (raw === null) {
    return createSlotIndex()
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isSaveFile(parsed)) {
      const migrated = migrateSave(parsed)
      const slotId = generateSlotId()
      const baseMeta = createSlotMeta(
        { heroName: DEFAULT_HERO_NAME, classId: DEFAULT_CLASS_ID },
        slotId,
      )
      const meta: SaveSlotMeta = { ...baseMeta, lastPlayedEpochMs: migrated.savedAtEpochMs }
      localStorage.setItem(slotStorageKey(slotId), JSON.stringify(migrated))
      const index: SaveSlotIndex = {
        saveVersion: CURRENT_SAVE_VERSION,
        activeSlotId: slotId,
        slots: [meta],
      }
      localStorage.removeItem(LEGACY_SAVE_STORAGE_KEY)
      return index
    }
  } catch {
    // повреждённый legacy-сейв — удаляем
  }
  localStorage.removeItem(LEGACY_SAVE_STORAGE_KEY)
  return createSlotIndex()
}

function removeBrokenSlot(slotId: string): SaveSlotIndex {
  localStorage.removeItem(slotStorageKey(slotId))
  const index = removeSlotFromIndex(readSlotIndex() ?? createSlotIndex(), slotId)
  writeSlotIndex(index)
  return index
}

function persistActiveSlot(save: SaveFile): void {
  const { activeSlotId, slots } = useGameStore.getState()
  if (activeSlotId === null) {
    return
  }
  localStorage.setItem(slotStorageKey(activeSlotId), JSON.stringify(save))
  const nextSlots: SaveSlotMeta[] = slots.map((slot) =>
    slot.slotId === activeSlotId
      ? {
          ...slot,
          heroName: save.state.heroName,
          classId: save.state.classId,
          level: save.state.player.level,
          playtimeSeconds: save.state.elapsedSeconds,
          lastPlayedEpochMs: save.savedAtEpochMs,
        }
      : slot,
  )
  useGameStore.setState({ slots: nextSlots })
  writeSlotIndex({
    saveVersion: CURRENT_SAVE_VERSION,
    activeSlotId,
    slots: nextSlots,
  })
}

function handleEngineEvent(event: EngineEvent): void {
  switch (event.type) {
    case 'snapshot':
      useGameStore.setState({ snapshot: event.snapshot })
      break
    case 'status':
      useGameStore.setState({ status: event.status })
      break
    case 'saved':
      persistActiveSlot(event.save)
      break
  }
}

function getWorker(): Worker {
  if (worker !== null) {
    return worker
  }
  const created = new Worker(new URL('../worker/game.worker.ts', import.meta.url), {
    type: 'module',
  })
  created.addEventListener('message', (event: MessageEvent<EngineEvent>) => {
    handleEngineEvent(event.data)
  })
  created.addEventListener('error', (event: ErrorEvent) => {
    console.error('[game worker]', event.message, event.error)
    useGameStore.setState({ engineError: event.message || 'Ошибка загрузки игрового воркера' })
  })
  created.addEventListener('messageerror', () => {
    console.error('[game worker] messageerror')
    useGameStore.setState({ engineError: 'Ошибка чтения сообщения игрового воркера' })
  })
  worker = created
  return created
}

function loadSlotInternal(slotId: string): void {
  const raw = localStorage.getItem(slotStorageKey(slotId))
  let parsed: unknown = null
  if (raw !== null) {
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = null
    }
  }
  if (!isSaveFile(parsed)) {
    const index = removeBrokenSlot(slotId)
    useGameStore.setState({
      slots: sortSlotsByLastPlayed(index.slots),
      activeSlotId: index.activeSlotId,
    })
    return
  }
  const save: SaveFile = parsed
  const currentIndex = readSlotIndex() ?? createSlotIndex()
  const nextIndex: SaveSlotIndex = {
    ...currentIndex,
    activeSlotId: slotId,
    slots: currentIndex.slots.map((slot) =>
      slot.slotId === slotId ? { ...slot, lastPlayedEpochMs: Date.now() } : slot,
    ),
  }
  writeSlotIndex(nextIndex)
  useGameStore.setState({
    activeSlotId: slotId,
    slots: sortSlotsByLastPlayed(nextIndex.slots),
    screen: 'game',
    engineError: null,
  })
  const activeWorker = getWorker()
  activeWorker.postMessage({ type: 'load', save } satisfies EngineCommand)
  activeWorker.postMessage({ type: 'start' } satisfies EngineCommand)
}

function setupAutosave(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') {
      return
    }
    const { screen, activeSlotId } = useGameStore.getState()
    if (screen === 'game' && activeSlotId !== null) {
      useGameStore.getState().saveGame()
    }
  })
  window.setInterval(() => {
    const { screen, status, activeSlotId } = useGameStore.getState()
    if (screen === 'game' && status === 'running' && activeSlotId !== null) {
      useGameStore.getState().saveGame()
    }
  }, AUTOSAVE_INTERVAL_MS)
}

export interface GameStore {
  screen: GameScreen
  snapshot: UiSnapshot | null
  status: EngineStatus
  engineError: string | null
  slots: SaveSlotMeta[]
  activeSlotId: string | null
  init: () => void
  startNewGame: (heroName: string, classId: string) => void
  continueGame: () => void
  loadSlot: (slotId: string) => void
  deleteSlot: (slotId: string) => void
  exitToHeroSelect: () => void
  returnToTitle: () => void
  start: () => void
  pause: () => void
  reset: () => void
  saveGame: () => void
}

export const useGameStore = create<GameStore>(() => ({
  screen: 'title',
  snapshot: null,
  status: 'paused',
  engineError: null,
  slots: [],
  activeSlotId: null,
  init: () => {
    if (initialized) {
      return
    }
    initialized = true
    let index = readSlotIndex()
    if (index === null || index.slots.length === 0) {
      index = migrateLegacySave()
    }
    writeSlotIndex(index)
    useGameStore.setState({
      screen: 'title',
      slots: sortSlotsByLastPlayed(index.slots),
      activeSlotId: index.activeSlotId,
    })
    setupAutosave()
  },
  startNewGame: (heroName: string, classId: string) => {
    const trimmedName = heroName.trim()
    if (trimmedName.length === 0) {
      return
    }
    const slotId = generateSlotId()
    const currentIndex = readSlotIndex() ?? createSlotIndex()
    const meta = createSlotMeta({ heroName: trimmedName, classId }, slotId)
    const nextIndex: SaveSlotIndex = {
      ...currentIndex,
      activeSlotId: slotId,
      slots: [...currentIndex.slots, meta],
    }
    writeSlotIndex(nextIndex)
    useGameStore.setState({
      activeSlotId: slotId,
      slots: sortSlotsByLastPlayed(nextIndex.slots),
      screen: 'game',
      engineError: null,
    })
    getWorker().postMessage({
      type: 'newGame',
      heroName: trimmedName,
      classId,
    } satisfies EngineCommand)
  },
  continueGame: () => {
    const index: SaveSlotIndex = {
      saveVersion: CURRENT_SAVE_VERSION,
      activeSlotId: null,
      slots: useGameStore.getState().slots,
    }
    const slot = findLastActiveSlot(index)
    if (slot !== null) {
      loadSlotInternal(slot.slotId)
    }
  },
  loadSlot: (slotId: string) => {
    loadSlotInternal(slotId)
  },
  deleteSlot: (slotId: string) => {
    localStorage.removeItem(slotStorageKey(slotId))
    const index = removeSlotFromIndex(readSlotIndex() ?? createSlotIndex(), slotId)
    writeSlotIndex(index)
    useGameStore.setState({
      slots: sortSlotsByLastPlayed(index.slots),
      activeSlotId: index.activeSlotId,
    })
  },
  exitToHeroSelect: () => {
    const activeWorker = getWorker()
    activeWorker.postMessage({ type: 'save' } satisfies EngineCommand)
    activeWorker.postMessage({ type: 'pause' } satisfies EngineCommand)
    useGameStore.setState({ screen: 'heroSelect' })
  },
  returnToTitle: () => {
    useGameStore.setState({ screen: 'title' })
  },
  start: () => {
    getWorker().postMessage({ type: 'start' } satisfies EngineCommand)
  },
  pause: () => {
    getWorker().postMessage({ type: 'pause' } satisfies EngineCommand)
  },
  reset: () => {
    getWorker().postMessage({ type: 'reset' } satisfies EngineCommand)
  },
  saveGame: () => {
    getWorker().postMessage({ type: 'save' } satisfies EngineCommand)
  },
}))