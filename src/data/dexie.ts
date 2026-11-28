import Dexie, { liveQuery, type EntityTable } from 'dexie'
import type { AppSettings, Category, ID, Recipe, ShoppingItem, StoredImage } from '@/domain/types'
import { nowIso, uid } from '@/lib/id'
import { DEFAULT_SETTINGS, defaultCategories } from './defaults'
import type { Repositories, Subscribable } from './repositories'

interface SettingsRow {
  key: 'app'
  value: AppSettings
}

export class RezepteDB extends Dexie {
  recipes!: EntityTable<Recipe, 'id'>
  categories!: EntityTable<Category, 'id'>
  images!: EntityTable<StoredImage, 'id'>
  shopping!: EntityTable<ShoppingItem, 'id'>
  settings!: EntityTable<SettingsRow, 'key'>

  constructor(name = 'rezepteapp') {
    super(name)
    this.version(1).stores({
      recipes: 'id, title, updatedAt, favorite, rating, lastCookedAt, *categoryIds, deletedAt',
      categories: 'id, group, order, deletedAt',
      images: 'id, kind, updatedAt',
      shopping: 'id, order, checked, deletedAt',
      settings: 'key',
    })
    this.on('populate', (tx) => {
      const now = nowIso()
      tx.table('categories').bulkAdd(defaultCategories(now))
      tx.table('settings').add({ key: 'app', value: DEFAULT_SETTINGS })
    })
  }
}

function toSubscribable<T>(query: () => Promise<T> | T): Subscribable<T> {
  return {
    subscribe(onNext, onError) {
      const sub = liveQuery(query).subscribe({ next: onNext, error: onError })
      return () => sub.unsubscribe()
    },
  }
}

const alive = <T extends { deletedAt?: string | null }>(x: T) => !x.deletedAt

export function createDexieRepositories(db = new RezepteDB()): Repositories {
  const listRecipes = async () =>
    (await db.recipes.orderBy('updatedAt').reverse().toArray()).filter(alive)
  const listCategories = async () => (await db.categories.orderBy('order').toArray()).filter(alive)
  const listShopping = async () => (await db.shopping.orderBy('order').toArray()).filter(alive)
  const getSettings = async (): Promise<AppSettings> => {
    const row = await db.settings.get('app')
    return { ...DEFAULT_SETTINGS, ...(row?.value ?? {}) }
  }

  return {
    recipes: {
      get: async (id) => {
        const r = await db.recipes.get(id)
        return r && alive(r) ? r : undefined
      },
      list: listRecipes,
      watchAll: () => toSubscribable(listRecipes),
      watch: (id: ID) =>
        toSubscribable(async () => {
          const r = await db.recipes.get(id)
          return r && alive(r) ? r : undefined
        }),
      save: async (recipe) => {
        const saved = { ...recipe, updatedAt: nowIso() }
        await db.recipes.put(saved)
        // Browser bitten, die Sammlung nicht bei Speicherknappheit zu löschen
        navigator.storage?.persist?.().catch(() => {})
        return saved
      },
      update: async (id, patch) => {
        await db.recipes.update(id, { ...patch, updatedAt: nowIso() })
      },
      remove: async (id) => {
        const now = nowIso()
        await db.recipes.update(id, { deletedAt: now, updatedAt: now })
      },
    },
    categories: {
      list: listCategories,
      watchAll: () => toSubscribable(listCategories),
      save: async (c) => {
        const saved = { ...c, updatedAt: nowIso() }
        await db.categories.put(saved)
        return saved
      },
      reorder: async (ids) => {
        const now = nowIso()
        await db.transaction('rw', db.categories, async () => {
          await Promise.all(ids.map((id, i) => db.categories.update(id, { order: i, updatedAt: now })))
        })
      },
      remove: async (id) => {
        const now = nowIso()
        await db.transaction('rw', db.categories, db.recipes, async () => {
          await db.categories.update(id, { deletedAt: now, updatedAt: now })
          const affected = await db.recipes.where('categoryIds').equals(id).toArray()
          for (const r of affected) {
            await db.recipes.update(r.id, { categoryIds: r.categoryIds.filter((c) => c !== id), updatedAt: now })
          }
        })
      },
    },
    images: {
      get: (id) => db.images.get(id),
      put: async (blob, kind, meta) => {
        const now = nowIso()
        const id = uid()
        await db.images.add({ id, blob, mime: blob.type || 'image/jpeg', kind, createdAt: now, updatedAt: now, ...meta })
        return id
      },
      remove: async (id) => {
        await db.images.delete(id)
      },
    },
    shopping: {
      list: listShopping,
      watchAll: () => toSubscribable(listShopping),
      saveMany: async (items) => {
        const now = nowIso()
        await db.shopping.bulkPut(items.map((i) => ({ ...i, updatedAt: now })))
      },
      update: async (id, patch) => {
        await db.shopping.update(id, { ...patch, updatedAt: nowIso() })
      },
      remove: async (id) => {
        const now = nowIso()
        await db.shopping.update(id, { deletedAt: now, updatedAt: now })
      },
      clearChecked: async () => {
        const now = nowIso()
        const checked = (await db.shopping.toArray()).filter((i) => i.checked && alive(i))
        await db.shopping.bulkPut(checked.map((i) => ({ ...i, deletedAt: now, updatedAt: now })))
      },
    },
    settings: {
      get: getSettings,
      watch: () => toSubscribable(getSettings),
      update: async (patch) => {
        const current = await getSettings()
        await db.settings.put({ key: 'app', value: { ...current, ...patch } })
      },
    },
  }
}
