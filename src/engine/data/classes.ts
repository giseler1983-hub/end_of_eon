import { Decimal } from '../math/decimal'
import type { PrimaryStatId, StatModifier } from '../systems/stats/types'

export type HeroClassId = string

export interface HeroClassDefinition {
  readonly id: HeroClassId
  readonly name: string
  readonly description: string
  readonly startingAttributes: Readonly<Record<PrimaryStatId, number>>
  readonly startingStatModifiers: readonly StatModifier[]
  readonly accentColor: string
  readonly iconName: string
}

export const DEFAULT_CLASS_ID: HeroClassId = 'warrior'

export const HERO_CLASSES: readonly HeroClassDefinition[] = [
  {
    id: 'warrior',
    name: 'Воин',
    description:
      'Живучий боец в тяжёлой броне. Медлительный, но сокрушительный удар не оставляет шансов ближнему врагу.',
    startingAttributes: {
      strength: 15,
      intelligence: 5,
      endurance: 12,
      dexterity: 8,
      vitality: 14,
      recovery: 8,
    },
    startingStatModifiers: [],
    accentColor: '#b91c1c',
    iconName: 'Sword',
  },
  {
    id: 'sorceress',
    name: 'Чародейка',
    description:
      'Повелительница запретных тайн. Хрупкая плоть, но её заклинания испепеляют тьму издалека.',
    startingAttributes: {
      strength: 5,
      intelligence: 16,
      endurance: 9,
      dexterity: 8,
      vitality: 9,
      recovery: 12,
    },
    startingStatModifiers: [],
    accentColor: '#7c3aed',
    iconName: 'Sparkles',
  },
  {
    id: 'archer',
    name: 'Лучник',
    description:
      'Бдительный стрелок с окраинных лесов. Точные выстрелы и охотничья удача на стороне героя.',
    startingAttributes: {
      strength: 8,
      intelligence: 6,
      endurance: 12,
      dexterity: 15,
      vitality: 10,
      recovery: 10,
    },
    startingStatModifiers: [{ stat: 'critChance', kind: 'flat', value: new Decimal(5) }],
    accentColor: '#059669',
    iconName: 'Target',
  },
]

export function getHeroClassList(): readonly HeroClassDefinition[] {
  return HERO_CLASSES
}

export function getHeroClass(id: HeroClassId): HeroClassDefinition {
  const found = HERO_CLASSES.find((heroClass) => heroClass.id === id)
  if (found !== undefined) {
    return found
  }
  const fallback = HERO_CLASSES.find((heroClass) => heroClass.id === DEFAULT_CLASS_ID)
  return fallback ?? HERO_CLASSES[0]
}