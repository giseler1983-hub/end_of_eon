import { DEFAULT_CLASS_ID } from '../data/classes'
import { STARTER_ENEMY } from '../data/enemies'
import { tickCombat } from '../systems/combat'
import type { EngineDomainEvent } from '../types/events'
import type { GameState } from '../types/game'
import type { EngineStatus } from '../types/protocol'
import type { SaveFile } from '../types/save'
import type { UiSnapshot } from '../types/snapshot'
import { EventBus } from './eventBus'
import { GameLoop } from './gameLoop'
import { simulateOfflineProgress } from './offline'
import {
  createInitialState,
  createSaveFile,
  DEFAULT_HERO_NAME,
  deserializeState,
  migrateSave,
} from './saveManager'
import type { NewHeroInput } from './saveManager'

export const DEFAULT_TICK_MS = 100

export interface GameEngineOptions {
  readonly tickMs?: number
  readonly onTick?: (state: GameState) => void
}

export class GameEngine {
  readonly eventBus = new EventBus<EngineDomainEvent>()

  private readonly options: GameEngineOptions
  private readonly loop: GameLoop
  private state: GameState
  private status: EngineStatus = 'paused'

  constructor(options: GameEngineOptions = {}) {
    this.options = options
    this.state = createInitialState({ heroName: DEFAULT_HERO_NAME, classId: DEFAULT_CLASS_ID })
    this.loop = new GameLoop({
      tickMs: options.tickMs ?? DEFAULT_TICK_MS,
      onTick: (deltaSeconds) => {
        this.tick(deltaSeconds)
      },
    })
  }

  getStatus(): EngineStatus {
    return this.status
  }

  start(): void {
    if (this.status === 'running') {
      return
    }
    this.status = 'running'
    this.loop.start()
  }

  pause(): void {
    if (this.status === 'paused') {
      return
    }
    this.status = 'paused'
    this.loop.stop()
  }

  reset(): void {
    this.loop.stop()
    this.status = 'paused'
    this.state = createInitialState({ heroName: DEFAULT_HERO_NAME, classId: DEFAULT_CLASS_ID })
  }

  newGame(hero: NewHeroInput): void {
    this.loop.stop()
    this.state = createInitialState(hero)
    this.status = 'running'
    this.loop.start()
  }

  save(): SaveFile {
    return createSaveFile(this.state)
  }

  load(save: SaveFile): void {
    const migrated = migrateSave(save)
    this.state = deserializeState(migrated.state)
    const elapsedSeconds = (Date.now() - migrated.savedAtEpochMs) / 1000
    if (elapsedSeconds > 0) {
      simulateOfflineProgress(this.state, elapsedSeconds)
    }
  }

  getSnapshot(): UiSnapshot {
    return {
      heroName: this.state.heroName,
      classId: this.state.classId,
      elapsedSeconds: this.state.elapsedSeconds,
      kills: this.state.kills,
      enemyHp: this.state.enemyHp.toString(),
      player: {
        level: this.state.player.level,
        exp: this.state.player.exp.toString(),
        gold: this.state.player.gold.toString(),
      },
    }
  }

  private tick(deltaSeconds: number): void {
    this.state.elapsedSeconds += deltaSeconds
    const result = tickCombat(this.state, deltaSeconds)
    if (result.killed) {
      this.eventBus.emit({ type: 'enemyKilled', enemyId: STARTER_ENEMY.id })
    }
    if (result.levelsGained > 0) {
      this.eventBus.emit({ type: 'levelUp', level: this.state.player.level })
    }
    this.options.onTick?.(this.state)
  }
}