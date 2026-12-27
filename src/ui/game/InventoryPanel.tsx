import { useState } from 'react'
import type { InventoryCategory } from '@/store/gameStore'

const INVENTORY_COLS = 6
const INVENTORY_ROWS = 10

const INVENTORY_CATEGORIES: readonly { readonly id: InventoryCategory; readonly label: string }[] =
  [
    { id: 'items', label: 'Вещи' },
    { id: 'skillRunes', label: 'Руны умений' },
    { id: 'effectRunes', label: 'Руны эффектов' },
    { id: 'upgrades', label: 'Улучшения' },
  ]

export function InventoryPanel() {
  const [category, setCategory] = useState<InventoryCategory>('items')

  return (
    <aside className="flex w-[24%] min-w-[300px] flex-col border-l border-zinc-800 bg-zinc-950">
      <h2 className="border-b border-zinc-800 p-4 text-sm font-semibold uppercase tracking-widest text-amber-200">
        Инвентарь
      </h2>
      <div className="flex flex-nowrap gap-1 border-b border-zinc-800 p-2">
        {INVENTORY_CATEGORIES.map((item) => {
          const selected = item.id === category
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setCategory(item.id)}
              className={`flex-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                selected
                  ? 'bg-zinc-900 text-amber-200 ring-1 ring-amber-500/40'
                  : 'text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${INVENTORY_COLS}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: INVENTORY_COLS * INVENTORY_ROWS }, (_, index) => (
            <div
              key={index}
              className="aspect-square rounded-md border border-zinc-800/70 bg-zinc-950 transition-colors hover:border-amber-500/40"
            />
          ))}
        </div>
      </div>
    </aside>
  )
}