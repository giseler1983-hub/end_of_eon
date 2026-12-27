import type { StatModifierTemplate } from './stats'

export type ItemSlot = 'weapon' | 'offhand' | 'helm' | 'chest' | 'boots' | 'ring' | 'amulet'

export interface ItemTemplate {
  readonly id: string
  readonly name: string
  readonly slot: ItemSlot
  readonly affixes: readonly StatModifierTemplate[]
}

export interface ItemInstance {
  readonly templateId: string
  readonly rolledAffixes: readonly StatModifierTemplate[]
}

export const ITEM_TEMPLATES: readonly ItemTemplate[] = []