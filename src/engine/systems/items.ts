import type { EquipmentSlotId } from '../types/equipment'
import type { StatModifierTemplate } from './stats'

export interface ItemTemplate {
  readonly id: string
  readonly name: string
  readonly slot: EquipmentSlotId
  readonly affixes: readonly StatModifierTemplate[]
}

export interface ItemInstance {
  readonly templateId: string
  readonly rolledAffixes: readonly StatModifierTemplate[]
}

export const ITEM_TEMPLATES: readonly ItemTemplate[] = []