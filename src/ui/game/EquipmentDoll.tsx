import type { EquipmentSlotId } from '@/engine/types/equipment'
import {
  EQUIPMENT_GRID_AREAS,
  EQUIPMENT_GRID_ROWS,
  EQUIPMENT_SLOT_ORDER,
  EQUIPMENT_SLOTS,
} from './equipmentSlots'
import { resolveSlotIcon } from './slotIcons'

export function EquipmentDoll() {
  return (
    <aside className="flex w-72 xl:w-80 shrink-0 flex-col border-l border-zinc-800 bg-zinc-950">
      <h2 className="border-b border-zinc-800 p-4 text-sm font-semibold uppercase tracking-widest text-amber-200">
        Экипировка
      </h2>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div
          className="grid gap-2"
          style={{
            gridTemplateAreas: EQUIPMENT_GRID_AREAS,
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gridTemplateRows: EQUIPMENT_GRID_ROWS,
          }}
        >
          {EQUIPMENT_SLOT_ORDER.map((slotId: EquipmentSlotId) => {
            const slot = EQUIPMENT_SLOTS[slotId]
            const Icon = resolveSlotIcon(slot.iconName)
            return (
              <div
                key={slotId}
                style={{ gridArea: slotId }}
                className="flex flex-col items-center justify-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 p-2 text-zinc-600 transition-colors hover:border-amber-500/50 hover:bg-zinc-900 hover:text-amber-200/80"
              >
                <Icon size={20} />
                <span className="text-center text-[10px] uppercase leading-tight tracking-wide">
                  {slot.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </aside>
  )
}