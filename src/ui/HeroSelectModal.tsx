import { useState } from 'react'
import { Play, Trash, X } from 'lucide-react'
import { getHeroClass } from '@/engine/data/classes'
import { useGameStore } from '@/store/gameStore'
import { formatDuration } from './format'
import { resolveClassIcon } from './heroIcons'

interface HeroSelectModalProps {
  readonly onClose: () => void
}

export function HeroSelectModal({ onClose }: HeroSelectModalProps) {
  const slots = useGameStore((state) => state.slots)
  const loadSlot = useGameStore((state) => state.loadSlot)
  const deleteSlot = useGameStore((state) => state.deleteSlot)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const handlePlay = (slotId: string): void => {
    loadSlot(slotId)
    onClose()
  }

  const handleDelete = (slotId: string): void => {
    deleteSlot(slotId)
    setConfirmDeleteId(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col gap-5 overflow-hidden rounded-xl border border-amber-500/30 bg-zinc-900/95 p-6 shadow-2xl">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold uppercase tracking-widest text-amber-200">
            Выбор героя
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X size={18} />
          </button>
        </header>

        {slots.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">
            Пока ни одного героя. Создай первого на заставке.
          </p>
        ) : (
          <ul className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1">
            {slots.map((slot) => {
              const heroClass = getHeroClass(slot.classId)
              const Icon = resolveClassIcon(heroClass.iconName)
              const confirming = confirmDeleteId === slot.slotId
              return (
                <li
                  key={slot.slotId}
                  className="flex items-center gap-4 rounded-lg border border-zinc-800 bg-zinc-900/80 p-4"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950"
                    style={{ color: heroClass.accentColor }}
                  >
                    <Icon size={20} />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-zinc-100">{slot.heroName}</span>
                    <span className="text-xs text-zinc-500">
                      {heroClass.name} · Уровень {slot.level} ·{' '}
                      {formatDuration(slot.playtimeSeconds)}
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handlePlay(slot.slotId)}
                      className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-3 py-1.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
                    >
                      <Play size={14} />
                      Играть
                    </button>
                    {confirming ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.slotId)}
                        className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-semibold text-zinc-100 transition-colors hover:bg-red-600"
                      >
                        Точно?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(slot.slotId)}
                        className="inline-flex items-center gap-2 rounded-md border border-red-700/60 px-3 py-1.5 text-sm text-red-400 transition-colors hover:bg-red-700/20"
                      >
                        <Trash size={14} />
                        Удалить
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}