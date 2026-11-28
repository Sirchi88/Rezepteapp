import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mic, Sparkles, Square } from 'lucide-react'
import { recipeFromDictation } from '@/ai'
import { useDictation } from '@/ai/speech'
import { useAiImport } from '@/hooks/useAiImport'
import { useSettings } from '@/hooks/data'
import { AiWorking, ErrorNote } from '@/components/AiWorking'
import { AutoTextArea } from '@/components/AutoTextArea'
import { PageHeader } from '@/components/Layout'
import { Button, Label, cx } from '@/components/ui'

export function DictationPage() {
  const settings = useSettings()
  const [text, setText] = useState('')
  const { run, busy, error, cancel } = useAiImport()
  const dictation = useDictation({
    whisperKey: settings.whisperApiKey || settings.imageApiKey,
    onText: (t) => setText((prev) => (prev ? `${prev.trimEnd()} ${t}` : t)),
  })

  if (busy) return <AiWorking onCancel={cancel} title="Die KI schreibt mit" />

  return (
    <>
      <PageHeader
        title="Erzählen"
        subtitle="Sprich einfach drauflos: Was brauchst du, was machst du?"
        action={
          <Link to="/add" aria-label="Zurück" className="mb-1 flex size-12 items-center justify-center rounded-full text-ink-soft hover:bg-surface-2">
            <ArrowLeft size={22} />
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-5 px-5 pb-8">
        <div className="flex flex-col items-center py-4">
          <button
            onClick={dictation.listening ? dictation.stop : dictation.start}
            disabled={!dictation.mode || dictation.transcribing}
            aria-pressed={dictation.listening}
            className={cx(
              'relative flex size-28 items-center justify-center rounded-full shadow-lift transition active:scale-95 disabled:opacity-50',
              dictation.listening ? 'bg-danger text-white' : 'bg-accent text-accent-ink',
            )}
          >
            {dictation.listening && <span className="absolute inset-0 animate-ping rounded-full bg-danger/30 motion-reduce:animate-none" />}
            {dictation.listening ? <Square size={36} className="relative fill-current" /> : <Mic size={42} />}
          </button>
          <p className="mt-4 font-medium" aria-live="polite">
            {dictation.transcribing ? 'Wird verschriftlicht…' : dictation.listening ? 'Ich höre zu – tippe zum Beenden' : text ? 'Tippe, um weiterzusprechen' : 'Tippe und erzähl los'}
          </p>
          {dictation.mode === 'whisper' && <p className="mt-1 text-sm text-ink-faint">Aufnahme wird nach dem Beenden per Whisper verschriftlicht.</p>}
          {!dictation.mode && <p className="mt-1 text-sm text-ink-soft">Dein Browser unterstützt keine Spracheingabe – du kannst den Text auch tippen.</p>}
        </div>

        {dictation.error && <ErrorNote message={dictation.error} />}

        <div>
          <Label htmlFor="transcript" hint="du kannst hier auch korrigieren oder tippen">
            Dein Text
          </Label>
          <AutoTextArea
            id="transcript"
            minRows={6}
            value={text + (dictation.interim ? (text ? ' ' : '') + dictation.interim : '')}
            onChange={(e) => setText(e.target.value)}
            readOnly={dictation.listening && !!dictation.interim}
            placeholder="„Also für den Zucchinikuchen brauchst du zwei mittelgroße Zucchini, die raspelst du…“"
          />
        </div>

        {!settings.claudeApiKey && (
          <ErrorNote message="Um daraus ein Rezept zu machen, brauchst du einen Claude API-Key." action={<Link to="/settings" className="font-semibold underline underline-offset-4">Zu den Einstellungen</Link>} />
        )}
        {error && <ErrorNote message={error.message} />}

        <Button
          className="w-full"
          icon={<Sparkles size={20} />}
          disabled={text.trim().length < 20 || dictation.listening || !settings.claudeApiKey}
          onClick={() => run((ctx) => recipeFromDictation(text, ctx), { type: 'dictation', originalText: text.trim() })}
        >
          Rezept daraus machen
        </Button>
      </div>
    </>
  )
}
