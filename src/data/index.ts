import { createDexieRepositories } from './dexie'
import type { Repositories } from './repositories'

/** Zentrale Instanz – hier später z. B. auf Sync-Backend umschaltbar */
export const repos: Repositories = createDexieRepositories()

export type * from './repositories'
