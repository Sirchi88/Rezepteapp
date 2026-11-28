import type { AppSettings, Category, CategoryGroup } from '@/domain/types'

export const DEFAULT_SETTINGS: AppSettings = {
  claudeApiKey: '',
  claudeModel: 'claude-opus-5-5',
  imageProvider: 'openai',
  imageModel: 'gpt-image-1',
  imageApiKey: '',
  whisperApiKey: '',
  tipsEnabled: true,
  defaultViewMode: 'simple',
  defaultServings: 4,
}

const COURSE = ['Frühstück', 'Vorspeise', 'Hauptgericht', 'Beilage', 'Dessert', 'Backen', 'Getränke']
const OCCASION = ['Weihnachten', 'Ostern', 'Grillen', 'Sommer', 'Winter', 'Party']

export function defaultCategories(now: string): Category[] {
  const make = (names: string[], group: CategoryGroup, offset: number) =>
    names.map((name, i) => ({
      id: `cat-${group}-${i}`,
      name,
      group,
      order: offset + i,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }))
  return [...make(COURSE, 'course', 0), ...make(OCCASION, 'occasion', 100)]
}

export const CATEGORY_GROUP_LABEL: Record<CategoryGroup, string> = {
  course: 'Gang',
  occasion: 'Anlass & Saison',
  custom: 'Eigene',
}
