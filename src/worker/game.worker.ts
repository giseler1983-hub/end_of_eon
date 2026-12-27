import { GameEngine } from '@/engine/core/gameEngine'
import type { EngineCommand, EngineEvent } from '@/engine/types/protocol'

const SNAPSHOT_INTERVAL_MS = 150

const engine = new GameEngine({
  onTick: () => {
    pushSnapshot()
  },
})

let lastSnapshotAt = 0

function postEvent(event: EngineEvent): void {
  self.postMessage(event)
}

function pushSnapshot(force = false): void {
  const now = Date.now()
  if (!force && now - lastSnapshotAt < SNAPSHOT_INTERVAL_MS) {
    return
  }
  lastSnapshotAt = now
  postEvent({ type: 'snapshot', snapshot: engine.getSnapshot() })
}

self.onmessage = (event: MessageEvent<EngineCommand>) => {
  const command = event.data
  switch (command.type) {
    case 'start':
      engine.start()
      break
    case 'pause':
      engine.pause()
      break
    case 'reset':
      engine.reset()
      break
    case 'save':
      postEvent({ type: 'saved', save: engine.save() })
      break
    case 'load':
      engine.load(command.save)
      break
    case 'newGame':
      engine.newGame({ heroName: command.heroName, classId: command.classId })
      postEvent({ type: 'saved', save: engine.save() })
      break
  }
  postEvent({ type: 'status', status: engine.getStatus() })
  pushSnapshot(true)
}