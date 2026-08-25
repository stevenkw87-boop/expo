'use client'

import { useRef, useState } from 'react'
import { ArrowUp, Loader2, Sparkles } from 'lucide-react'
import { useMemoryStore } from '@/lib/memory-store'
import { askMemory } from '@/lib/recall'

type Turn = {
  role: 'user' | 'assistant'
  text: string
  sources?: string[]
}

const SUGGESTIONS = [
  'What did I agree to do this week?',
  'Summarize my last conversation.',
  'Did anyone mention a deadline?',
]

export function AskView() {
  const memories = useMemoryStore((s) => s.memories)
  const people = useMemoryStore((s) => s.people)
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  async function ask(question: string) {
    const q = question.trim()
    if (!q || loading) return
    setInput('')
    setTurns((t) => [...t, { role: 'user', text: q }])
    setLoading(true)
    requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({ top: 9e9, behavior: 'smooth' }),
    )
    try {
      const res = await askMemory(q, memories, people)
      setTurns((t) => [
        ...t,
        { role: 'assistant', text: res.answer, sources: res.sources },
      ])
    } catch (err) {
      console.log('[v0] ask failed:', err)
      setTurns((t) => [
        ...t,
        { role: 'assistant', text: 'Something went wrong. Please try again.' },
      ])
    } finally {
      setLoading(false)
      requestAnimationFrame(() =>
        scrollRef.current?.scrollTo({ top: 9e9, behavior: 'smooth' }),
      )
    }
  }

  const empty = turns.length === 0

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border px-5 pb-3 pt-5">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Sparkles className="size-5 text-primary" />
          Ask your memory
        </h1>
        <p className="text-xs text-muted-foreground">
          Answers are grounded in {memories.length}{' '}
          {memories.length === 1 ? 'memory' : 'memories'}.
        </p>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {empty && (
          <div className="flex flex-col gap-3 pt-8">
            <p className="text-center text-sm text-muted-foreground">
              {memories.length === 0
                ? 'Capture a conversation first, then ask me anything about it.'
                : 'Ask a question about your captured conversations.'}
            </p>
            <div className="mt-2 flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  disabled={memories.length === 0}
                  className="rounded-xl border border-border bg-card px-4 py-3 text-left text-sm transition-colors hover:border-primary/40 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn, i) => (
          <div
            key={i}
            className={
              turn.role === 'user' ? 'flex justify-end' : 'flex justify-start'
            }
          >
            <div
              className={
                turn.role === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground'
                  : 'max-w-[90%] rounded-2xl rounded-bl-md bg-card px-4 py-2.5 text-sm leading-relaxed'
              }
            >
              <p className="whitespace-pre-wrap text-pretty">{turn.text}</p>
              {turn.sources && turn.sources.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border pt-2">
                  {turn.sources.map((src) => (
                    <span
                      key={src}
                      className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[0.65rem] font-medium text-primary"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-card px-4 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Searching your memory…
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ask(input)
        }}
        className="sticky bottom-24 mx-5 mb-2 flex items-end gap-2 rounded-2xl border border-border bg-card p-2"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              (e as any).keyCode !== 229
            ) {
              e.preventDefault()
              ask(input)
            }
          }}
          rows={1}
          placeholder="Ask anything…"
          className="max-h-28 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          aria-label="Send"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
        >
          <ArrowUp className="size-5" />
        </button>
      </form>
    </div>
  )
}
