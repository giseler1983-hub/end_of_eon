import { useEffect } from 'react'
import { useGameStore } from '@/store/gameStore'
import { ControlBar } from './ControlBar'
import { StatsPanel } from './StatsPanel'

export function App() {
  const init = useGameStore((state) => state.init)

  useEffect(() => {
    init()
  }, [init])

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 bg-zinc-950 p-6 text-zinc-100">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">EndofEon</h1>
        <p className="text-sm text-zinc-400">
          Idle-ARPG · headless-движок в Web Worker, снэпшоты через Zustand
        </p>
      </header>
      <ControlBar />
      <StatsPanel />
    </main>
  )
}