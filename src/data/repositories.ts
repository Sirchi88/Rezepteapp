/**
 * Repository-Schnittstellen. Die UI kennt ausschließlich diese Interfaces.
 * Aktuelle Implementierung: Dexie/IndexedDB (siehe ./dexie). Ein späteres
 * Supabase-Sync-Backend kann dieselben Interfaces implementieren oder die
 * lokale Implementierung um einen Sync-Prozess ergänzen (Tombstones und
 * updatedAt sind im Modell bereits vorgesehen).
 */
import type { AppSettings, Category, ID, Recipe, ShoppingItem, StoredImage } from '@/domain/types'

/** Minimales Observable – unabhängig von Dexie, RxJS o. Ä. */
export interface Subscribable<T> {
  subscribe(onNext: (value: T) => void, onError?: (err: unknown) => void): () => void
}

export interface RecipeQuery {
  text?: string
  categoryIds?: ID[]
  favoritesOnly?: boolean
}

export interface RecipeRepository {
  get(id: ID): Promise<Recipe | undefined>
  list(): Promise<Recipe[]>
  watchAll(): Subscribable<Recipe[]>
  watch(id: ID): Subscribable<Recipe | undefined>
  save(recipe: Recipe): Promise<Recipe>
  update(id: ID, patch: Partial<Recipe>): Promise<void>
  remove(id: ID): Promise<void>
}

export interface CategoryRepository {
  list(): Promise<Category[]>
  watchAll(): Subscribable<Category[]>
  save(category: Category): Promise<Category>
  reorder(idsInOrder: ID[]): Promise<void>
  remove(id: ID): Promise<void>
}

export interface ImageRepository {
  get(id: ID): Promise<StoredImage | undefined>
  put(blob: Blob, kind: StoredImage['kind'], meta?: { width?: number; height?: number }): Promise<ID>
  remove(id: ID): Promise<void>
}

export interface ShoppingRepository {
  watchAll(): Subscribable<ShoppingItem[]>
  list(): Promise<ShoppingItem[]>
  saveMany(items: ShoppingItem[]): Promise<void>
  update(id: ID, patch: Partial<ShoppingItem>): Promise<void>
  remove(id: ID): Promise<void>
  clearChecked(): Promise<void>
}

export interface SettingsRepository {
  get(): Promise<AppSettings>
  watch(): Subscribable<AppSettings>
  update(patch: Partial<AppSettings>): Promise<void>
}

export interface Repositories {
  recipes: RecipeRepository
  categories: CategoryRepository
  images: ImageRepository
  shopping: ShoppingRepository
  settings: SettingsRepository
}
