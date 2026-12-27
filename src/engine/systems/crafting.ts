export interface RecipeInputTemplate {
  readonly itemId: string
  readonly count: number
}

export interface RecipeTemplate {
  readonly id: string
  readonly resultItemId: string
  readonly inputs: readonly RecipeInputTemplate[]
  readonly goldCost: number
}

export const RECIPES: readonly RecipeTemplate[] = []