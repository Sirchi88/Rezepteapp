import { DemoNote } from '@/demo/DemoNote'
import { useEffect, useState, type ReactNode } from 'react'
import { Download, Eye, EyeOff, HardDrive, KeyRound, Share } from 'lucide-react'
import { isIos, isStandalone, requestPersistentStorage, storageInfo, useInstallPrompt } from '@/lib/install'
import { repos } from '@/data'
import { useSettings } from '@/hooks/data'
import type { AppSettings } from '@/domain/types'
import { PageHeader } from '@/components/Layout'
import { Button, Card, IconButton, Label, Stepper, TextInput, cx } from '@/components/ui'
import { Toggle } from '@/components/Toggle'
import { CategoryManager } from '@/components/CategoryManager'
import { CLAUDE_MODELS } from '@/ai'

function Section({ title, children, hint, tight }: { title: string; children: ReactNode; hint?: string; tight?: boolean }) {
  return (
    <section>
      <h2 className="mb-1 px-1 text-xl font-semibold">{title}</h2>
      {hint && <p className="mb-3 px-1 text-sm text-ink-soft">{hint}</p>}
      <Card className={tight ? 'p-3 sm:p-5' : 'p-5'}>{children}</Card>
    </section>
  )
}

function SecretField({ id, label, value, onSave, placeholder }: { id: string; label: string; value: string; onSave: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <Label htmlFor={id} hint={value ? 'gespeichert' : 'nicht gesetzt'}>
        {label}
      </Label>
      <div className="flex gap-2">
        <TextInput
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete="off"
          spellCheck={false}
          defaultValue={value}
          key={value}
          placeholder={placeholder}
          onBlur={(e) => e.target.value !== value && onSave(e.target.value.trim())}
          className="font-mono text-sm"
        />
        <IconButton label={show ? 'Verbergen' : 'Anzeigen'} onClick={() => setShow((s) => !s)}>
          {show ? <EyeOff size={20} /> : <Eye size={20} />}
        </IconButton>
      </div>
    </div>
  )
}

function AppSection() {
  const { canInstall, install } = useInstallPrompt()
  const [info, setInfo] = useState<Awaited<ReturnType<typeof storageInfo>>>(null)
  const refresh = () => storageInfo().then(setInfo)
  useEffect(() => {
    refresh()
  }, [])
  const mb = (b: number) => (b / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })
  return (
    <Section title="App">
      <div className="space-y-4">
        {isStandalone() ? (
          <p className="text-ink-soft">Die App ist installiert und funktioniert auch offline.</p>
        ) : canInstall ? (
          <Button icon={<Download size={19} />} onClick={install} className="w-full">
            App installieren
          </Button>
        ) : isIos() ? (
          <p className="flex items-start gap-2 text-ink-soft">
            <Share size={18} className="mt-1 shrink-0 text-accent" />
            Zum Installieren in Safari auf „Teilen“ tippen und „Zum Home-Bildschirm“ wählen.
          </p>
        ) : (
          <p className="text-ink-soft">Über das Browser-Menü kannst du die App auf deinem Gerät installieren.</p>
        )}
        {info && (
          <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3 text-sm">
            <HardDrive size={18} className="mt-0.5 shrink-0 text-accent" />
            <div className="flex-1">
              <p>
                {mb(info.usage)} MB belegt{info.quota ? ` von ${mb(info.quota)} MB` : ''}
              </p>
              <p className="text-ink-soft">{info.persisted ? 'Dauerhaft gespeichert – der Browser löscht nichts automatisch.' : 'Der Browser könnte Daten bei Speichermangel löschen.'}</p>
              {!info.persisted && (
                <button className="mt-1 font-semibold text-accent underline-offset-4 hover:underline" onClick={() => requestPersistentStorage().then(refresh)}>
                  Dauerhaft speichern
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}

export function SettingsPage() {
  const s = useSettings()
  const update = (patch: Partial<AppSettings>) => repos.settings.update(patch)

  return (
    <>
      <PageHeader title="Einstellungen" />
      <div className="mx-auto max-w-2xl space-y-8 px-5 pb-8">
        <DemoNote />
        <Section title="Ansicht & Kochen">
          <div className="space-y-5">
            <div>
              <Label>Standard-Ansicht für Rezepte</Label>
              <div className="grid grid-cols-2 rounded-full bg-surface-2 p-1">
                {(
                  [
                    ['simple', 'Einfach'],
                    ['detailed', 'Detailliert'],
                  ] as const
                ).map(([m, l]) => (
                  <button
                    key={m}
                    onClick={() => update({ defaultViewMode: m })}
                    className={cx('min-h-11 rounded-full text-sm font-semibold transition', s.defaultViewMode === m ? 'bg-surface shadow-soft' : 'text-ink-soft')}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="block font-medium">Standard-Portionen</span>
                <span className="block text-sm text-ink-soft">für neue Rezepte</span>
              </div>
              <Stepper label="Standard-Portionen" value={s.defaultServings} onChange={(defaultServings) => update({ defaultServings })} />
            </div>
            <div className="border-t border-line pt-2">
              <Toggle
                label="Zusatztipps der KI"
                description="Passende Tipps zum Rezept als Karten anzeigen."
                checked={s.tipsEnabled}
                onChange={(tipsEnabled) => update({ tipsEnabled })}
              />
            </div>
          </div>
        </Section>

        <Section
          title="KI-Zugänge"
          hint="Die Schlüssel werden nur auf diesem Gerät gespeichert und direkt vom Browser an den jeweiligen Anbieter geschickt."
        >
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3 text-sm text-ink-soft">
              <KeyRound size={18} className="mt-0.5 shrink-0 text-accent" />
              Claude übernimmt Texte & Bilderkennung, der Bild-Anbieter zeichnet die Illustrationen.
            </div>
            <SecretField id="claude" label="Claude API-Key" placeholder="sk-ant-…" value={s.claudeApiKey} onSave={(claudeApiKey) => update({ claudeApiKey })} />
            <div>
              <Label htmlFor="model">Claude-Modell</Label>
              <select id="model" value={s.claudeModel} onChange={(e) => update({ claudeModel: e.target.value })} className="field">
                {CLAUDE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} – {m.hint}
                  </option>
                ))}
              </select>
            </div>
            <SecretField id="img" label="Bildgenerierung (OpenAI) API-Key" placeholder="sk-…" value={s.imageApiKey} onSave={(imageApiKey) => update({ imageApiKey })} />
            <div>
              <Label htmlFor="imgmodel" hint="austauschbar">
                Bildmodell
              </Label>
              <TextInput
                id="imgmodel"
                defaultValue={s.imageModel}
                key={s.imageModel}
                list="imgmodels"
                onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== s.imageModel && update({ imageModel: e.target.value.trim() })}
              />
              <datalist id="imgmodels">
                <option value="gpt-image-1" />
                <option value="gpt-image-1-mini" />
                <option value="dall-e-3" />
              </datalist>
            </div>
            <SecretField
              id="whisper"
              label="Whisper API-Key (Fallback Spracheingabe)"
              placeholder="leer = Bild-Key verwenden"
              value={s.whisperApiKey}
              onSave={(whisperApiKey) => update({ whisperApiKey })}
            />
          </div>
        </Section>

        <AppSection />

        <Section tight title="Kategorien" hint="Umbenennen durch Antippen des Namens. Die Zahl zeigt, wie viele Rezepte die Kategorie nutzen.">
          <CategoryManager />
        </Section>
      </div>
    </>
  )
}
