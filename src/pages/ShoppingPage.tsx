import { ShoppingBasket } from 'lucide-react'
import { PageHeader } from '@/components/Layout'
import { EmptyState } from '@/components/ui'

export function ShoppingPage() {
  return (
    <>
      <PageHeader title="Einkaufsliste" />
      <EmptyState icon={<ShoppingBasket size={34} />} title="Bald verfügbar">
        Die Einkaufsliste mit Zusammenführen und Abhaken folgt in Etappe 5.
      </EmptyState>
    </>
  )
}
