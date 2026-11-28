import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { repos } from '@/data'
import { CATEGORY_GROUP_LABEL } from '@/data/defaults'
import { useCategories, useRecipes } from '@/hooks/data'
import type { Category, CategoryGroup } from '@/domain/types'
import { nowIso, uid } from '@/lib/id'
import { ConfirmSheet } from './ConfirmSheet'
import { Button, IconButton, TextInput, cx } from './ui'

const GROUPS: CategoryGroup[] = ['course', 'occasion', 'custom']

export function CategoryManager() {
  const categories = useCategories() ?? []
  const recipes = useRecipes() ?? []
  const [toDelete, setToDelete] = useState<Category | null>(null)
  const [newName, setNewName] = useState('')
  const [newGroup, setNewGroup] = useState<CategoryGroup>('custom')

  const grouped = GROUPS.map((g) => ({ g, items: categories.filter((c) => c.group === g) }))

  const move = (c: Category, dir: -1 | 1) => {
    const lists = grouped.map((x) => x.items.slice())
    const list = lists[GROUPS.indexOf(c.group)]
    const i = list.findIndex((x) => x.id === c.id)
    const j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    repos.categories.reorder(lists.flat().map((x) => x.id))
  }

  const add = async () => {
    const name = newName.trim()
    if (!name) return
    const now = nowIso()
    await repos.categories.save({ id: uid(), name, group: newGroup, order: categories.length + 1000, createdAt: now, updatedAt: now, deletedAt: null })
    // ans Ende der Gruppe sortieren
    const all = await repos.categories.list()
    const ordered = GROUPS.flatMap((g) => all.filter((c) => c.group === g))
    await repos.categories.reorder(ordered.map((c) => c.id))
    setNewName('')
  }

  const usage = (id: string) => recipes.filter((r) => r.categoryIds.includes(id)).length

  return (
    <div className="space-y-6">
      {grouped.map(({ g, items }) => (
        <div key={g}>
          <h3 className="mb-2 text-sm font-semibold text-ink-soft">{CATEGORY_GROUP_LABEL[g]}</h3>
          {items.length === 0 && <p className="text-sm text-ink-faint">Noch keine.</p>}
          <ul className="divide-y divide-line rounded-2xl border-[1.5px] border-line">
            {items.map((c, i) => (
              <li key={c.id} className="flex items-center gap-0.5 py-1 pr-0.5 pl-1">
                <TextInput
                  aria-label="Kategoriename"
                  defaultValue={c.name}
                  key={c.name}
                  className="min-h-11 min-w-0 flex-1 border-transparent bg-transparent px-2 py-1.5 focus:bg-surface"
                  onBlur={(e) => {
                    const name = e.target.value.trim()
                    if (name && name !== c.name) repos.categories.save({ ...c, name })
                    else e.target.value = c.name
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                />
                <span className="shrink-0 px-1 text-xs text-ink-faint tabular-nums">{usage(c.id) || ''}</span>
                <IconButton label="Nach oben" className="size-9" disabled={i === 0} onClick={() => move(c, -1)}>
                  <ArrowUp size={17} />
                </IconButton>
                <IconButton label="Nach unten" className="size-9" disabled={i === items.length - 1} onClick={() => move(c, 1)}>
                  <ArrowDown size={17} />
                </IconButton>
                <IconButton label="Löschen" className="size-9" onClick={() => setToDelete(c)}>
                  <Trash2 size={17} />
                </IconButton>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <form
        className="rounded-2xl bg-surface-2 p-3"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <p className="mb-2 text-sm font-semibold">Neue Kategorie</p>
        <div className="flex flex-wrap gap-2">
          <TextInput value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="z. B. Schnell & einfach" className="min-w-40 flex-1" />
          <select
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value as CategoryGroup)}
            aria-label="Gruppe"
            className={cx('field w-auto')}
          >
            {GROUPS.map((g) => (
              <option key={g} value={g}>
                {CATEGORY_GROUP_LABEL[g]}
              </option>
            ))}
          </select>
          <Button type="submit" icon={<Plus size={19} />} disabled={!newName.trim()}>
            Anlegen
          </Button>
        </div>
      </form>

      <ConfirmSheet
        open={!!toDelete}
        title="Kategorie löschen?"
        message={
          toDelete
            ? `„${toDelete.name}“ wird gelöscht${usage(toDelete.id) ? ` und aus ${usage(toDelete.id)} Rezept(en) entfernt` : ''}. Die Rezepte selbst bleiben erhalten.`
            : ''
        }
        confirmLabel="Löschen"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) await repos.categories.remove(toDelete.id)
          setToDelete(null)
        }}
      />
    </div>
  )
}
