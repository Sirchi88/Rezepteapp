# Rezepteapp

Persönliche Rezeptsammlung als installierbare, offlinefähige PWA – auf Deutsch, mit KI-Unterstützung.

```bash
npm install
npm run dev      # Entwicklung (http://localhost:5173)
npm test         # Unit-Tests (Mengen, Timer, Zutaten-Zuordnung, Suche, Einkaufsliste, KI-Mapping)
npm run build    # Produktions-Build inkl. Service Worker → dist/
npm run preview  # Build lokal ansehen
npm run build:demo  # Demo-Vorschau mit Beispielrezepten, ohne Service Worker und KI → dist-demo/
```

Für die KI-Funktionen in der App unter **Einstellungen → KI-Zugänge** hinterlegen:
- **Claude API-Key** – Bild-/Texterkennung, Diktat, Überarbeitung, Tipps, Kategorien (Modell wählbar, Standard Claude Opus 5.5)
- **Bildgenerierung (OpenAI)** – Schritt-Illustrationen und KI-Titelbilder (Modell frei eintragbar, Standard `gpt-image-1`)
- **Whisper** (optional) – Fallback für Spracheingabe, wenn der Browser keine Live-Erkennung kann

Die Keys liegen nur lokal im Browser (IndexedDB) und gehen direkt an den jeweiligen Anbieter – gedacht für die persönliche Nutzung.

## Veröffentlichen (GitHub Pages)
Bei jedem Push auf `main` baut `.github/workflows/deploy.yml` die App und veröffentlicht sie unter
`https://<github-name>.github.io/<repo>/`. Einmalig: **Settings → Pages → Source: „GitHub Actions“**.
Für anderes Hosting den Unterpfad per `BASE_PATH` setzen (Standard `/`).

## Funktionen
- **Erfassen:** manuell, per Foto/Screenshot (mehrere Bilder, auch Handschrift) oder per freiem Diktat – immer mit Prüf-Screen vor dem Speichern
- **KI-Überarbeitung:** strukturieren, glätten, Fehlendes ergänzen (dezent markiert ✦), Original bleibt erhalten; Zusatztipps als wegwischbare Karten; Kategorie-Vorschläge
- **Ansicht:** Einfach oder Detailliert (Schritt-Karten mit Illustrationen im einheitlichen Stil, lokal gecacht, pro Schritt neu erzeugbar); Zutaten inline in den Schritten; Portionsrechner mit sinnvoller Rundung; Bildschirm bleibt an (Wake Lock)
- **Kochmodus:** Vollbild, ein Schritt pro Seite, Wischen/Tippen, erkannte Timer (mehrere parallel, Ton + Vibration)
- **Einkaufsliste:** aus einem oder mehreren Rezepten mit Portionszahl, gleiche Zutaten zusammengeführt (g/kg, ml/l), abhaken, manuelle Einträge
- **Sammlung:** Suche nach Titel und Zutaten („Was kann ich mit Zucchini machen?“), Kategorien (frei verwaltbar), Favoriten, Sterne, „zuletzt gekocht“
- **PWA:** installierbar, offline, Update-Hinweis, dauerhafter Speicher, App-Shortcuts, Dark Mode nach System

## Struktur
- `src/domain` – Datenmodell (`types.ts`, inkl. Export-Format `RecipeExportBundle`) und Rezept-Logik
- `src/data` – Repository-Interfaces + Dexie-Implementierung. Sync-vorbereitet: UUIDs, `updatedAt`, Tombstones (`deletedAt`) – ein Supabase-Backend kann dieselben Interfaces bedienen
- `src/ai` – Claude-Anbindung (strukturierte JSON-Ausgabe mit festem Schema, lazy geladen), Bildanbieter (austauschbar über `ImageProvider`), Spracheingabe
- `src/lib` – Mengen parsen/skalieren, Timer-Erkennung, Zutaten-Zuordnung, Suche, Einkaufsliste, Timer-Store, Illustrations-Warteschlange
- `src/components`, `src/pages` – UI

## Etappen
1. ✅ Grundgerüst, Datenmodell, Design-System, manuelles Erfassen + einfache Ansicht
2. ✅ Sammlung, Kategorien, Suche, Favoriten
3. ✅ KI-Import (Screenshot + Diktat) und KI-Überarbeitung
4. ✅ Detailmodus mit Illustrationen, Kochmodus mit Timern, Wake Lock
5. ✅ Portionsrechner, Einkaufsliste, PWA-Feinschliff
- Später: Export/Teilen (Datenmodell ist vorbereitet), Supabase-Sync
