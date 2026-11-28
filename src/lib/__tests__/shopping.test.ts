import { describe, expect, it } from 'vitest'
import { displayAmount, mergeIntoList, nameKey, parseLine } from '../shopping'
import type { ShoppingItem } from '@/domain/types'

const apply = (list: ShoppingItem[], changed: ShoppingItem[]) => {
  const m = new Map(list.map((i) => [i.id, i]))
  for (const c of changed) m.set(c.id, c)
  return [...m.values()]
}

describe('Einkaufsliste', () => {
  it('führt gleiche Zutaten zusammen und rechnet kg/g um', () => {
    let list: ShoppingItem[] = []
    list = apply(list, mergeIntoList(list, [{ name: 'Mehl', quantity: 250, unit: 'g', recipeId: 'a' }, { name: 'Eier', quantity: 2, unit: '' }]))
    list = apply(list, mergeIntoList(list, [{ name: 'Weizen-Mehl', quantity: 1, unit: 'kg', recipeId: 'b' }, { name: 'Mehl', quantity: 1, unit: 'kg', recipeId: 'b' }, { name: 'Ei', quantity: 1, unit: 'Stück' }]))
    const mehl = list.find((i) => i.name === 'Mehl')!
    expect(mehl.quantity).toBe(1250)
    expect(displayAmount(mehl)).toBe('1,25 kg')
    expect(mehl.recipeIds).toEqual(['a', 'b'])
    expect(list.find((i) => i.name === 'Eier')!.quantity).toBe(3)
    expect(list).toHaveLength(3) // "Weizen-Mehl" bleibt eigener Eintrag
  })
  it('hält inkompatible Einheiten getrennt', () => {
    const list = mergeIntoList([], [{ name: 'Petersilie', quantity: 1, unit: 'Bund' }])
    const more = mergeIntoList(list, [{ name: 'Petersilie', quantity: 20, unit: 'g' }])
    expect(more.find((i) => i.unit === 'g')).toBeTruthy()
    expect(more[0].id).not.toBe(list[0].id)
  })
  it('nameKey ignoriert Plural und Zusätze', () => {
    expect(nameKey('Zwiebeln')).toBe(nameKey('Zwiebel'))
    expect(nameKey('Tomaten (reif)')).toBe(nameKey('Tomate'))
  })
  it('parst manuelle Einträge', () => {
    expect(parseLine('500 g Hackfleisch')).toEqual({ quantity: 500, unit: 'g', name: 'Hackfleisch' })
    expect(parseLine('2 Zwiebeln')).toEqual({ quantity: 2, unit: '', name: 'Zwiebeln' })
    expect(parseLine('1 Bund Petersilie')).toEqual({ quantity: 1, unit: 'Bund', name: 'Petersilie' })
    expect(parseLine('200g Mehl')).toEqual({ quantity: 200, unit: 'g', name: 'Mehl' })
    expect(parseLine('Salz')).toEqual({ quantity: null, unit: '', name: 'Salz' })
    expect(parseLine('2 EL Olivenöl')).toEqual({ quantity: 2, unit: 'EL', name: 'Olivenöl' })
  })
})
