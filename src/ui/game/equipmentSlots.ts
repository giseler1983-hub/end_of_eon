import type { EquipmentSlotId } from '@/engine/types/equipment'

export interface EquipmentSlotView {
  readonly label: string
  readonly iconName: string
}

export const EQUIPMENT_SLOTS: Readonly<Record<EquipmentSlotId, EquipmentSlotView>> = {
  helm: { label: 'Шлем', iconName: 'HardHat' },
  amulet: { label: 'Амулет', iconName: 'Gem' },
  weapon: { label: 'Оружие', iconName: 'Sword' },
  chest: { label: 'Броня', iconName: 'Shirt' },
  offhand: { label: 'Второй слот', iconName: 'Shield' },
  ringLeft: { label: 'Кольцо', iconName: 'Circle' },
  belt: { label: 'Пояс', iconName: 'Link' },
  ringRight: { label: 'Кольцо', iconName: 'Circle' },
  gloves: { label: 'Перчатки', iconName: 'Hand' },
  legs: { label: 'Поножи', iconName: 'PersonStanding' },
  boots: { label: 'Ботинки', iconName: 'Footprints' },
}

export const EQUIPMENT_SLOT_ORDER: readonly EquipmentSlotId[] = [
  'helm',
  'amulet',
  'weapon',
  'chest',
  'offhand',
  'ringLeft',
  'belt',
  'ringRight',
  'gloves',
  'legs',
  'boots',
]

export const EQUIPMENT_GRID_AREAS = [
  '". helm amulet "',
  '" weapon chest offhand "',
  '" ringLeft belt ringRight "',
  '" gloves legs boots "',
].join(' ')

export const EQUIPMENT_GRID_ROWS = '64px 140px 64px 64px'