import type { StatModifierTemplate } from './stats/types'

export interface PassiveNodeTemplate {
  readonly id: string
  readonly name: string
  readonly row: number
  readonly column: number
  readonly requires: readonly string[]
  readonly modifiers: readonly StatModifierTemplate[]
}

export const PASSIVE_TREE: readonly PassiveNodeTemplate[] = []