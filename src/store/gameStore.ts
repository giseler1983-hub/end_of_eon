import { create } from 'zustand'
import type {
  EngineCommand,
  EngineEvent,
  EngineStatus,
} from '@/engine/types/protocol'
import type { SaveFile } from '@/engine/types/save'
import type { UiSnapshot } from '@/engine/types/snapshot'

const SAVE_STORAGE_KEY = 'endofeon:save'

let worker: Worker | null = null
let initialized = false

function isSaveFile(value: unknown): value is SaveFile {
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

function handleEngineEvent(event: EngineEvent): void {
  switch (event.type) {
    case 'snapshot':
      useGameStore.setState({ snapshot: event.snapshot })
      break
    case 'status':
      useGameStore.setState({ status: event.status })
      break
    case 'saved':
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(event.save))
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
  worker = created
  return created
}

export interface GameStore {
  snapshot: UiSnapshot | null
  status: EngineStatus
  init: () => void
  start: () => void
  pause: () => void
  reset: () => void
  saveGame: () => void
}

export const useGameStore = create<GameStore>(() => ({
  snapshot: null,
  status: 'paused',
  init: () => {
    if (initialized) {
      return
    }
    initialized = true
    const activeWorker = getWorker()
    const rawSave = localStorage.getItem(SAVE_STORAGE_KEY)
    if (rawSave !== null) {
      try {
        const parsed: unknown = JSON.parse(rawSave)
        if (isSaveFile(parsed)) {
          activeWorker.postMessage({ type: 'load', save: parsed })
        }
      } catch {
        localStorage.removeItem(SAVE_STORAGE_KEY)
      }
    }
    activeWorker.postMessage({ type: 'start' })
  },
  start: () => {
    getWorker().postMessage({ type: 'start' } satisfies EngineCommand)
  },
  pause: () => {
    getWorker().postMessage({ type: 'pause' } satisfies EngineCommand)
  },
  reset: () => {
    localStorage.removeItem(SAVE_STORAGE_KEY)
    getWorker().postMessage({ type: 'reset' } satisfies EngineCommand)
  },
  saveGame: () => {
    getWorker().postMessage({ type: 'save' } satisfies EngineCommand)
  },
}))