import { X } from 'lucide-react'
import { useGameStore } from '@/store/gameStore'
import { HeroSlotList } from './HeroSlotList'

interface HeroSelectModalProps {
  readonly onClose: () => void
}

export function HeroSelectModal({ onClose }: HeroSelectModalProps) {
  const slots = useGameStore((state) => state.slots)
  const loadSlot = useGameStore((state) => state.loadSlot)
  const deleteSlot = useGameStore((state) => state.deleteSlot)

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

        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <HeroSlotList
            slots={slots}
            onPlay={(slotId) => {
              loadSlot(slotId)
              onClose()
            }}
            onDelete={deleteSlot}
          />
        </div>
      </div>
    </div>
  )
}