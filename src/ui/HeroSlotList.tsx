import { useState } from 'react'
import { Play, Trash } from 'lucide-react'
import { getHeroClass } from '@/engine/data/classes'
import type { SaveSlotMeta } from '@/engine/types/save'
import { formatDuration } from './format'
import { resolveClassIcon } from './heroIcons'

interface HeroSlotListProps {
  readonly slots: readonly SaveSlotMeta[]
  readonly onPlay: (slotId: string) => void
  readonly onDelete: (slotId: string) => void
  readonly emptyText?: string
}

export function HeroSlotList({ slots, onPlay, onDelete, emptyText }: HeroSlotListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  if (slots.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-zinc-500">
        {emptyText ?? 'Пока ни одного героя. Создай первого на заставке.'}
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-3">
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
                onClick={() => onPlay(slot.slotId)}
                className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-3 py-1.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
              >
                <Play size={14} />
                Играть
              </button>
              {confirming ? (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(slot.slotId)
                    setConfirmDeleteId(null)
                  }}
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
  )
}