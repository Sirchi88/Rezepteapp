# Rezepteapp

Persönliche Rezeptsammlung als PWA (React, TypeScript, Vite, Tailwind, Dexie/IndexedDB).

```bash
npm install
npm run dev      # Entwicklung
npm test         # Unit-Tests (Mengen, Timer, Zutaten-Zuordnung)
npm run build    # Produktions-Build inkl. Service Worker
```

## Struktur
- `src/domain` – Datenmodell (`types.ts`) und Rezept-Logik
- `src/data` – Repository-Interfaces + Dexie-Implementierung (später Supabase-Sync)
- `src/lib` – Mengen parsen/skalieren, Timer-Erkennung, Zutaten-Zuordnung
- `src/components`, `src/pages` – UI

## Etappen
1. ✅ Grundgerüst, Datenmodell, Design-System, manuelles Erfassen + einfache Ansicht
2. ✅ Sammlung, Kategorien, Suche, Favoriten
3. ✅ KI-Import (Screenshot + Diktat) und KI-Überarbeitung
4. ✅ Detailmodus mit Illustrationen, Kochmodus mit Timern, Wake Lock
5. Portionsrechner, Einkaufsliste, PWA-Feinschliff
