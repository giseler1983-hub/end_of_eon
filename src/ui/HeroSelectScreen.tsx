import { ArrowLeft } from 'lucide-react'
import { useGameStore } from '@/store/gameStore'
import { HeroSlotList } from './HeroSlotList'

export function HeroSelectScreen() {
  const slots = useGameStore((state) => state.slots)
  const loadSlot = useGameStore((state) => state.loadSlot)
  const deleteSlot = useGameStore((state) => state.deleteSlot)
  const returnToTitle = useGameStore((state) => state.returnToTitle)

  return (
    <main className="relative flex h-screen flex-col items-center overflow-hidden bg-zinc-950 p-6 text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.08),transparent_60%)]" />
      <div className="relative flex h-full w-full max-w-2xl flex-col gap-5">
        <header className="flex items-center justify-between">
          <h1 className="text-lg font-semibold uppercase tracking-widest text-amber-200">
            Выбор героя
          </h1>
          <button
            type="button"
            onClick={returnToTitle}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400 transition-colors hover:border-amber-500/60 hover:text-amber-200"
          >
            <ArrowLeft size={14} />
            Главное меню
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <HeroSlotList
            slots={slots}
            onPlay={loadSlot}
            onDelete={deleteSlot}
            emptyText="Пока ни одного героя."
          />
        </div>
      </div>
    </main>
  )
}