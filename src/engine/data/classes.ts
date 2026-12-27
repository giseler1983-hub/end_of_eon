import type { StatKey } from '../systems/stats'

export type HeroClassId = string

export interface HeroClassDefinition {
  readonly id: HeroClassId
  readonly name: string
  readonly description: string
  readonly startingStats: Readonly<Partial<Record<StatKey, number>>>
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
    startingStats: { damage: 2 },
    accentColor: '#b91c1c',
    iconName: 'Sword',
  },
  {
    id: 'sorceress',
    name: 'Чародейка',
    description:
      'Повелительница запретных тайн. Хрупкая плоть, но её заклинания испепеляют тьму издалека.',
    startingStats: { damage: 5 },
    accentColor: '#7c3aed',
    iconName: 'Sparkles',
  },
  {
    id: 'archer',
    name: 'Лучник',
    description:
      'Бдительный стрелок с окраинных лесов. Точные выстрелы и охотничья удача на стороне героя.',
    startingStats: { damage: 3, critChance: 5 },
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