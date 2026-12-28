import { useGameStore } from '@/store/gameStore'
import { CharacterPanel } from './CharacterPanel'
import { EquipmentDoll } from './EquipmentDoll'
import { ExperienceBar } from './ExperienceBar'
import { InventoryPanel } from './InventoryPanel'
import { WorldPanel } from './WorldPanel'

export function GameScreen() {
  const snapshot = useGameStore((state) => state.snapshot)
  const engineError = useGameStore((state) => state.engineError)

  if (snapshot === null) {
    if (engineError !== null) {
      return (
        <main className="flex h-screen items-center justify-center bg-zinc-950 text-sm text-red-400">
          {engineError}
        </main>
      )
    }
    return (
      <main className="flex h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
        Движок запускается…
      </main>
    )
  }

  return (
    <main className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <div className="flex min-h-0 flex-1">
        <CharacterPanel />
        <div className="flex min-w-0 flex-1">
          <WorldPanel />
          <EquipmentDoll />
        </div>
        <InventoryPanel />
      </div>
      <ExperienceBar />
    </main>
  )
}