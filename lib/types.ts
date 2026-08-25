export type Person = {
  id: string
  name: string
  /** oklch/hsl color token for the speaker chip */
  color: string
}

export type TranscriptSegment = {
  id: string
  speakerId: string
  text: string
  /** ms offset from the start of the session */
  at: number
}

export type Task = {
  id: string
  text: string
  done: boolean
  memoryId: string | null
  createdAt: number
}

export type Memory = {
  id: string
  title: string
  summary: string
  transcript: TranscriptSegment[]
  tags: string[]
  createdAt: number
  durationMs: number
}

/** Shape returned by POST /api/process */
export type ProcessResult = {
  title: string
  summary: string
  tags: string[]
  tasks: string[]
}

/** Shape returned by POST /api/ask */
export type AskResult = {
  answer: string
  sources: string[]
}
