import { useCallback, useEffect, useRef, useState } from 'react'

/* Minimal-Typen für die Web Speech API (nicht in lib.dom enthalten) */
interface SpeechRecognitionLike extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRecognitionLike) | null
}

export const speechSupported = () => typeof window !== 'undefined' && !!getRecognitionCtor()
export const recorderSupported = () => typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia

export type DictationMode = 'speech' | 'whisper'

/**
 * Diktat-Hook: nutzt die Web Speech API (live, kostenlos) und fällt auf
 * Aufnahme + Whisper-Transkription zurück, wenn der Browser das nicht kann
 * (oder `forceWhisper` gesetzt ist).
 */
export function useDictation(opts: { whisperKey: string; forceWhisper?: boolean; onText: (text: string) => void }) {
  const mode: DictationMode | null = !opts.forceWhisper && speechSupported() ? 'speech' : recorderSupported() ? 'whisper' : null
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [transcribing, setTranscribing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recRef = useRef<SpeechRecognitionLike | null>(null)
  const mediaRef = useRef<MediaRecorder | null>(null)
  const wantRef = useRef(false)
  const onTextRef = useRef(opts.onText)
  onTextRef.current = opts.onText

  const startSpeech = useCallback(() => {
    const Ctor = getRecognitionCtor()!
    const rec = new Ctor()
    rec.lang = 'de-DE'
    rec.continuous = true
    rec.interimResults = true
    rec.onresult = (e) => {
      let interimText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) onTextRef.current(r[0].transcript.trim())
        else interimText += r[0].transcript
      }
      setInterim(interimText)
    }
    rec.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      setError(e.error === 'not-allowed' ? 'Bitte erlaube den Zugriff aufs Mikrofon.' : `Spracherkennung: ${e.error}`)
      wantRef.current = false
    }
    // Manche Browser beenden nach Pausen – solange gewünscht, neu starten
    rec.onend = () => {
      setInterim('')
      if (wantRef.current) {
        try {
          rec.start()
        } catch {
          setListening(false)
        }
      } else setListening(false)
    }
    recRef.current = rec
    rec.start()
  }, [])

  const startWhisper = useCallback(async () => {
    if (!opts.whisperKey) {
      setError('Dein Browser kann keine Live-Spracherkennung. Hinterlege einen OpenAI-Key (Whisper) in den Einstellungen.')
      wantRef.current = false
      setListening(false)
      return
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop())
      setListening(false)
      setTranscribing(true)
      try {
        const text = await transcribeWithWhisper(new Blob(chunks, { type: rec.mimeType }), opts.whisperKey)
        if (text) onTextRef.current(text)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setTranscribing(false)
      }
    }
    mediaRef.current = rec
    rec.start()
  }, [opts.whisperKey])

  const start = useCallback(async () => {
    setError(null)
    wantRef.current = true
    setListening(true)
    try {
      if (mode === 'speech') startSpeech()
      else if (mode === 'whisper') await startWhisper()
      else throw new Error('Spracheingabe wird von diesem Browser nicht unterstützt.')
    } catch (e) {
      wantRef.current = false
      setListening(false)
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [mode, startSpeech, startWhisper])

  const stop = useCallback(() => {
    wantRef.current = false
    recRef.current?.stop()
    if (mediaRef.current?.state === 'recording') mediaRef.current.stop()
  }, [])

  useEffect(() => () => {
    wantRef.current = false
    recRef.current?.stop()
    if (mediaRef.current?.state === 'recording') mediaRef.current.stop()
  }, [])

  return { mode, listening, interim, transcribing, error, start, stop }
}

export async function transcribeWithWhisper(audio: Blob, apiKey: string): Promise<string> {
  const ext = audio.type.includes('mp4') ? 'mp4' : audio.type.includes('ogg') ? 'ogg' : 'webm'
  const form = new FormData()
  form.append('file', audio, `diktat.${ext}`)
  form.append('model', 'whisper-1')
  form.append('language', 'de')
  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  })
  if (res.status === 401) throw new Error('Der OpenAI-Key für Whisper wurde abgelehnt.')
  if (!res.ok) throw new Error(`Transkription fehlgeschlagen (${res.status}).`)
  const json = (await res.json()) as { text?: string }
  return (json.text ?? '').trim()
}
