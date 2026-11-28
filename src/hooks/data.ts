import { repos } from '@/data'
import { DEFAULT_SETTINGS } from '@/data/defaults'
import type { ID } from '@/domain/types'
import { useSubscribable } from './useSubscribable'

export const useRecipes = () => useSubscribable(() => repos.recipes.watchAll(), [])
export const useRecipe = (id: ID | undefined) =>
  useSubscribable(() => (id ? repos.recipes.watch(id) : { subscribe: () => () => {} }), [id])
export const useCategories = () => useSubscribable(() => repos.categories.watchAll(), [])
export const useShopping = () => useSubscribable(() => repos.shopping.watchAll(), [])
export function useSettings() {
  return useSubscribable(() => repos.settings.watch(), []) ?? DEFAULT_SETTINGS
}
