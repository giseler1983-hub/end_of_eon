export class EventBus<TEvent> {
  private readonly handlers = new Set<(event: TEvent) => void>()

  on(handler: (event: TEvent) => void): () => void {
    this.handlers.add(handler)
    return () => {
      this.handlers.delete(handler)
    }
  }

  emit(event: TEvent): void {
    for (const handler of [...this.handlers]) {
      handler(event)
    }
  }

  clear(): void {
    this.handlers.clear()
  }
}