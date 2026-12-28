import { useState } from 'react'
import { X } from 'lucide-react'
import { getHeroClassList } from '@/engine/data/classes'
import type { PrimaryStatId } from '@/engine/systems/stats/types'
import { useGameStore } from '@/store/gameStore'
import { resolveClassIcon } from './heroIcons'

const PRIMARY_STAT_ORDER: readonly PrimaryStatId[] = [
  'strength',
  'intelligence',
  'endurance',
  'dexterity',
  'vitality',
  'recovery',
]

const PRIMARY_STAT_LABELS: Readonly<Record<PrimaryStatId, string>> = {
  strength: 'Сила',
  intelligence: 'Интеллект',
  endurance: 'Выносливость',
  dexterity: 'Ловкость',
  vitality: 'Живучесть',
  recovery: 'Восстановление',
}

const STAT_MODIFIER_LABELS: Readonly<Record<string, string>> = {
  critChance: 'Шанс крит. удара',
}

interface NewHeroModalProps {
  readonly onClose: () => void
}

export function NewHeroModal({ onClose }: NewHeroModalProps) {
  const startNewGame = useGameStore((state) => state.startNewGame)
  const heroClasses = getHeroClassList()
  const [heroName, setHeroName] = useState('')
  const [selectedClassId, setSelectedClassId] = useState<string>(heroClasses[0]?.id ?? '')

  const trimmedName = heroName.trim()
  const canCreate = trimmedName.length > 0 && selectedClassId !== ''

  const handleCreate = (): void => {
    if (!canCreate) {
      return
    }
    startNewGame(trimmedName, selectedClassId)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col gap-5 overflow-hidden rounded-xl border border-amber-500/30 bg-zinc-900/95 p-6 shadow-2xl">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold uppercase tracking-widest text-amber-200">
            Новый герой
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X size={18} />
          </button>
        </header>

        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-widest text-zinc-500">Имя героя</span>
          <input
            value={heroName}
            onChange={(event) => setHeroName(event.target.value)}
            maxLength={24}
            placeholder="Введи имя, герой…"
            className="rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-amber-500/60"
          />
        </label>

        <div className="grid max-h-[55vh] grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {heroClasses.map((heroClass) => {
            const Icon = resolveClassIcon(heroClass.iconName)
            const selected = heroClass.id === selectedClassId
            return (
              <button
                key={heroClass.id}
                type="button"
                onClick={() => setSelectedClassId(heroClass.id)}
                className={`flex flex-col gap-2 rounded-lg border bg-zinc-900/80 p-4 text-left transition-colors ${
                  selected ? '' : 'border-zinc-800 hover:border-zinc-600'
                }`}
                style={selected ? { borderColor: heroClass.accentColor } : undefined}
              >
                <div className="flex items-center gap-2">
                  <span style={{ color: heroClass.accentColor }}>
                    <Icon size={20} />
                  </span>
                  <span className="font-semibold text-zinc-100">{heroClass.name}</span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">{heroClass.description}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  {PRIMARY_STAT_ORDER.map((stat) => (
                    <span
                      key={stat}
                      className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-400"
                    >
                      {PRIMARY_STAT_LABELS[stat]} +{heroClass.startingAttributes[stat]}
                    </span>
                  ))}
                  {heroClass.startingStatModifiers.map((modifier) => (
                    <span
                      key={modifier.stat}
                      className="rounded border border-amber-500/30 bg-zinc-950 px-2 py-0.5 text-[11px] text-amber-200/80"
                    >
                      {STAT_MODIFIER_LABELS[modifier.stat] ?? modifier.stat} +
                      {modifier.value.toString()}
                    </span>
                  ))}
                </div>
              </button>
            )
          })}
        </div>

        <footer className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-800 px-4 py-2 text-sm text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-200"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={!canCreate}
            className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Создать героя
          </button>
        </footer>
      </div>
    </div>
  )
}