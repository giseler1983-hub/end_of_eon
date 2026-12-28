import { DEFAULT_CLASS_ID } from '../data/classes'
import { STARTER_ENEMY } from '../data/enemies'
import { decimalToString } from '../math/decimal'
import { tickCombat } from '../systems/combat'
import { StatCalculator, serializeStats } from '../systems/stats'
import type { EngineDomainEvent } from '../types/events'
import type { GameState } from '../types/game'
import type { EngineStatus } from '../types/protocol'
import type { SaveFile } from '../types/save'
import type { UiSnapshot } from '../types/snapshot'
import { EventBus } from './eventBus'
import { GameLoop } from './gameLoop'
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
  private calculator: StatCalculator

  constructor(options: GameEngineOptions = {}) {
    this.options = options
    this.state = createInitialState({ heroName: DEFAULT_HERO_NAME, classId: DEFAULT_CLASS_ID })
    this.calculator = this.createCalculator()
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
    this.syncCalculator()
  }

  newGame(hero: NewHeroInput): void {
    this.loop.stop()
    this.state = createInitialState(hero)
    this.syncCalculator()
    this.status = 'running'
    this.loop.start()
  }

  save(): SaveFile {
    return createSaveFile(this.state)
  }

  load(save: SaveFile): void {
    const migrated = migrateSave(save)
    this.state = deserializeState(migrated.state)
    this.syncCalculator()
  }

  getSnapshot(): UiSnapshot {
    const stats = this.calculator.getStats()
    return {
      heroName: this.state.heroName,
      classId: this.state.classId,
      elapsedSeconds: this.state.elapsedSeconds,
      enemyHp: this.state.enemyHp.toString(),
      player: {
        level: this.state.player.level,
        exp: this.state.player.exp.toString(),
        gold: this.state.player.gold.toString(),
        hp: this.state.player.hp.toString(),
        hpMax: stats.decimal.maxHealth.toString(),
        mp: this.state.player.mp.toString(),
        mpMax: stats.decimal.maxMana.toString(),
      },
      stats: serializeStats(stats),
      statistics: {
        monstersKilled: decimalToString(this.state.statistics.monstersKilled),
        highestDamageDealt: decimalToString(this.state.statistics.highestDamageDealt),
        highestDamageTaken: decimalToString(this.state.statistics.highestDamageTaken),
        locationsCleared: this.state.statistics.locationsCleared,
      },
    }
  }

  private tick(deltaSeconds: number): void {
    this.state.elapsedSeconds += deltaSeconds
    const result = tickCombat(this.state, deltaSeconds, this.calculator.getStats())
    if (result.killed) {
      this.eventBus.emit({ type: 'enemyKilled', enemyId: STARTER_ENEMY.id })
    }
    if (result.levelsGained > 0) {
      this.syncCalculator()
      this.eventBus.emit({ type: 'levelUp', level: this.state.player.level })
    }
    this.options.onTick?.(this.state)
  }

  private createCalculator(): StatCalculator {
    return new StatCalculator({
      classId: this.state.classId,
      level: this.state.player.level,
      modifiers: [],
    })
  }

  private syncCalculator(): void {
    this.calculator.setInput({
      classId: this.state.classId,
      level: this.state.player.level,
      modifiers: [],
    })
  }
}