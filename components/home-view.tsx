'use client'

import { useMemo, useState } from 'react'
import { AudioLines, Clock, Search, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useMemoryStore } from '@/lib/memory-store'
import type { Memory } from '@/lib/types'
import { formatDuration, formatRelative } from '@/lib/format'

export function HomeView({ onCapture }: { onCapture: () => void }) {
  const memories = useMemoryStore((s) => s.memories)
  const people = useMemoryStore((s) => s.people)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<Memory | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return memories
    return memories.filter((m) =>
      `${m.title} ${m.summary} ${m.tags.join(' ')} ${m.transcript
        .map((t) => t.text)
        .join(' ')}`
        .toLowerCase()
        .includes(q),
    )
  }, [memories, query])

  const nameOf = (id: string) =>
    people.find((p) => p.id === id)?.name ?? 'Speaker'
  const colorOf = (id: string) =>
    people.find((p) => p.id === id)?.color ?? 'var(--muted-foreground)'

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/80 px-5 pb-3 pt-5 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Total Recall
            </h1>
            <p className="text-xs text-muted-foreground">
              {memories.length} {memories.length === 1 ? 'memory' : 'memories'}{' '}
              captured
            </p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[0.65rem] font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            Ambient
          </span>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your memory…"
            className="h-10 w-full rounded-xl border border-border bg-muted/40 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
          />
        </div>
      </header>

      <div className="flex flex-col gap-3 px-5 py-4">
        {filtered.length === 0 && (
          <EmptyState hasMemories={memories.length > 0} onCapture={onCapture} />
        )}

        {filtered.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setActive(m)}
            className="group flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-pretty font-medium leading-snug">
                {m.title}
              </h2>
              <span className="mt-0.5 shrink-0 text-[0.65rem] text-muted-foreground">
                {formatRelative(m.createdAt)}
              </span>
            </div>
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {m.summary}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[0.65rem] text-muted-foreground">
                <Clock className="size-3" />
                {formatDuration(m.durationMs)}
              </span>
              {m.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[0.65rem] font-medium text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>

      {active && (
        <MemoryDetail
          memory={active}
          nameOf={nameOf}
          colorOf={colorOf}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  )
}

function EmptyState({
  hasMemories,
  onCapture,
}: {
  hasMemories: boolean
  onCapture: () => void
}) {
  if (hasMemories) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        No memories match your search.
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <AudioLines className="size-7" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">Your memory is empty</p>
        <p className="mx-auto max-w-[16rem] text-sm text-muted-foreground">
          Start listening and Total Recall will transcribe, summarize, and
          remember every conversation for you.
        </p>
      </div>
      <Button size="lg" onClick={onCapture} className="mt-1">
        <AudioLines className="size-4" />
        Start capturing
      </Button>
    </div>
  )
}

function MemoryDetail({
  memory,
  nameOf,
  colorOf,
  onClose,
}: {
  memory: Memory
  nameOf: (id: string) => string
  colorOf: (id: string) => string
  onClose: () => void
}) {
  const removeMemory = useMemoryStore((s) => s.removeMemory)

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
          <X className="size-5" />
        </Button>
        <span className="text-xs text-muted-foreground">
          {new Date(memory.createdAt).toLocaleString()}
        </span>
        <Button
          variant="destructive"
          size="icon"
          aria-label="Delete memory"
          onClick={() => {
            removeMemory(memory.id)
            onClose()
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <h2 className="text-pretty text-lg font-semibold leading-snug">
          {memory.title}
        </h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {memory.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[0.65rem] font-medium text-primary"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-border bg-card p-3">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
            Summary
          </p>
          <p className="mt-1 text-sm leading-relaxed">{memory.summary}</p>
        </div>

        <p className="mb-2 mt-5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
          Transcript
        </p>
        <div className="flex flex-col gap-3 pb-6">
          {memory.transcript.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No speech was captured.
            </p>
          )}
          {memory.transcript.map((seg) => (
            <div key={seg.id} className="flex gap-2.5">
              <span
                className="mt-1.5 size-2 shrink-0 rounded-full"
                style={{ backgroundColor: colorOf(seg.speakerId) }}
              />
              <div>
                <p
                  className="text-[0.7rem] font-semibold"
                  style={{ color: colorOf(seg.speakerId) }}
                >
                  {nameOf(seg.speakerId)}
                </p>
                <p className="text-sm leading-relaxed">{seg.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
