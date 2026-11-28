import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CollectionPage } from './pages/CollectionPage'
import { AddPage } from './pages/AddPage'
import { RecipeEditorPage } from './pages/RecipeEditorPage'
import { RecipeViewPage } from './pages/RecipeViewPage'
import { ShoppingPage } from './pages/ShoppingPage'
import { SettingsPage } from './pages/SettingsPage'
import { PhotoImportPage } from './pages/PhotoImportPage'
import { DictationPage } from './pages/DictationPage'
import { ReviewPage } from './pages/ReviewPage'
import { CookModePage } from './pages/CookModePage'

// In der Demo (Artifact) gibt es keine eigene URL-Struktur – Routing im Speicher
const Router = import.meta.env.VITE_DEMO ? MemoryRouter : BrowserRouter

export function App() {
  return (
    <Router basename={import.meta.env.VITE_DEMO ? undefined : import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<CollectionPage />} />
          <Route path="add" element={<AddPage />} />
          <Route path="add/photo" element={<PhotoImportPage />} />
          <Route path="add/dictate" element={<DictationPage />} />
          <Route path="recipe/new" element={<RecipeEditorPage />} />
          <Route path="recipe/review" element={<ReviewPage />} />
          <Route path="recipe/:id" element={<RecipeViewPage />} />
          <Route path="recipe/:id/edit" element={<RecipeEditorPage />} />
          <Route path="recipe/:id/cook" element={<CookModePage />} />
          <Route path="shopping" element={<ShoppingPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<CollectionPage />} />
        </Route>
      </Routes>
    </Router>
  )
}
