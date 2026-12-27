import { useState } from 'react'
import { Play, Plus, Users } from 'lucide-react'
import { useGameStore } from '@/store/gameStore'
import { HeroSelectModal } from './HeroSelectModal'
import { NewHeroModal } from './NewHeroModal'

const titleButtonClass =
  'inline-flex w-64 items-center justify-center gap-3 rounded-md border border-zinc-800 bg-zinc-900/90 px-4 py-3 text-sm font-medium uppercase tracking-widest text-zinc-200 transition-colors hover:border-amber-500/60 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-zinc-800 disabled:hover:text-zinc-200'

export function TitleScreen() {
  const slots = useGameStore((state) => state.slots)
  const continueGame = useGameStore((state) => state.continueGame)
  const [newHeroOpen, setNewHeroOpen] = useState(false)
  const [heroSelectOpen, setHeroSelectOpen] = useState(false)

  const hasHeroes = slots.length > 0

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-zinc-950 p-6 text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.08),transparent_60%)]" />
      <div className="relative flex flex-col items-center gap-12">
        <header className="flex flex-col items-center gap-4 text-center">
          <h1 className="bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 bg-clip-text text-5xl font-black tracking-[0.25em] text-transparent drop-shadow-[0_0_25px_rgba(245,158,11,0.25)] sm:text-7xl">
            END OF EON
          </h1>
          <p className="text-xs uppercase tracking-[0.4em] text-zinc-500 sm:text-sm">
            Последняя искра перед наступающей тьмой
          </p>
        </header>
        <nav className="flex flex-col gap-3">
          <button
            type="button"
            className={titleButtonClass}
            onClick={() => setNewHeroOpen(true)}
          >
            <Plus size={18} />
            Новая игра
          </button>
          <button
            type="button"
            className={titleButtonClass}
            onClick={continueGame}
            disabled={!hasHeroes}
          >
            <Play size={18} />
            Продолжить
          </button>
          <button
            type="button"
            className={titleButtonClass}
            onClick={() => setHeroSelectOpen(true)}
            disabled={!hasHeroes}
          >
            <Users size={18} />
            Выбрать героя
          </button>
        </nav>
      </div>
      {newHeroOpen ? <NewHeroModal onClose={() => setNewHeroOpen(false)} /> : null}
      {heroSelectOpen ? <HeroSelectModal onClose={() => setHeroSelectOpen(false)} /> : null}
    </main>
  )
}