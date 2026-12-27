import { useEffect } from 'react'
import { useGameStore } from '@/store/gameStore'
import { ControlBar } from './ControlBar'
import { StatsPanel } from './StatsPanel'
import { TitleScreen } from './TitleScreen'

export function App() {
  const init = useGameStore((state) => state.init)
  const screen = useGameStore((state) => state.screen)

  useEffect(() => {
    init()
  }, [init])

  if (screen === 'title') {
    return <TitleScreen />
  }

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