export interface GameLoopOptions {
  readonly tickMs: number
  readonly onTick: (deltaSeconds: number) => void
}

export class GameLoop {
  private readonly options: GameLoopOptions
  private timerId: number | null = null

  constructor(options: GameLoopOptions) {
    this.options = options
  }

  get isRunning(): boolean {
    return this.timerId !== null
  }

  start(): void {
    if (this.timerId !== null) {
      return
    }
    this.timerId = setInterval(() => {
      this.options.onTick(this.options.tickMs / 1000)
    }, this.options.tickMs)
  }

  stop(): void {
    if (this.timerId === null) {
      return
    }
    clearInterval(this.timerId)
    this.timerId = null
  }
}