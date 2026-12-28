export interface EnemyTemplate {
  readonly id: string
  readonly name: string
  readonly baseHp: number
  readonly baseDamage: number
  readonly baseGoldDrop: number
  readonly baseExpDrop: number
}

export const STARTER_ENEMY: EnemyTemplate = {
  id: 'slime',
  name: 'Слизень',
  baseHp: 10,
  baseDamage: 2,
  baseGoldDrop: 2,
  baseExpDrop: 3,
}

export const ENEMY_TEMPLATES: readonly EnemyTemplate[] = [STARTER_ENEMY]