import { useEffect, useState } from 'react'
import type { Subscribable } from '@/data/repositories'

/** Abonniert ein Repository-Observable; `undefined` solange noch lädt. */
export function useSubscribable<T>(factory: () => Subscribable<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined)
  useEffect(() => {
    setValue(undefined)
    return factory().subscribe(setValue, (e) => console.error(e))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return value
}
