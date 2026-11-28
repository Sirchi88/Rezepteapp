export const CLAUDE_MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', hint: 'beste Qualität (Standard)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', hint: 'schneller, günstiger' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', hint: 'am schnellsten, sehr günstig' },
]

export class AiError extends Error {
  constructor(
    message: string,
    public kind: 'no-key' | 'auth' | 'rate' | 'network' | 'refusal' | 'invalid' | 'other' = 'other',
  ) {
    super(message)
  }
}
