'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, Mic, MicOff, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useListener, type FinalSegment } from '@/hooks/use-listener'
import { useMemoryStore } from '@/lib/memory-store'
import { processTranscript } from '@/lib/recall'
import type { TranscriptSegment } from '@/lib/types'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'

function uid() {
  return `seg_${Math.random().toString(36).slice(2, 10)}`
}

export function ListenView({ onDone }: { onDone: () => void }) {
  const people = useMemoryStore((s) => s.people)
  const addMemory = useMemoryStore((s) => s.addMemory)
  const addTasks = useMemoryStore((s) => s.addTasks)

  const { status, supported, interim, levels, elapsedMs, error, start, stop, onFinal } =
    useListener()

  const [segments, setSegments] = useState<TranscriptSegment[]>([])
  const [activeSpeaker, setActiveSpeaker] = useState(people[0]?.id ?? 'me')
  const [saving, setSaving] = useState(false)
  const activeSpeakerRef = useRef(activeSpeaker)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    activeSpeakerRef.current = activeSpeaker
  }, [activeSpeaker])

  useEffect(() => {
    onFinal((seg: FinalSegment) => {
      setSegments((prev) => [
        ...prev,
        {
          id: uid(),
          speakerId: activeSpeakerRef.current,
          text: seg.text,
          at: seg.at,
        },
      ])
    })
  }, [onFinal])

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [segments, interim])

  const listening = status === 'listening'

  async function handleStop() {
    stop()
    if (segments.length === 0) {
      onDone()
      return
    }
    setSaving(true)
    const result = await processTranscript(segments, people)
    const memory = addMemory({
      title: result.title,
      summary: result.summary,
      tags: result.tags,
      transcript: segments,
      durationMs: elapsedMs,
    })
    addTasks(result.tasks, memory.id)
    setSaving(false)
    onDone()
  }

  const nameOf = (id: string) =>
    people.find((p) => p.id === id)?.name ?? 'Speaker'
  const colorOf = (id: string) =>
    people.find((p) => p.id === id)?.color ?? 'var(--primary)'

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 pb-2 pt-5 text-center">
        <h1 className="text-lg font-semibold tracking-tight">Capture</h1>
        <p
          className={cn(
            'font-mono text-sm tabular-nums transition-colors',
            listening ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          {formatClock(elapsedMs)}
        </p>
      </header>

      {/* Waveform — the signature element */}
      <div className="relative mx-5 mt-2 flex h-40 items-center justify-center gap-[3px] overflow-hidden rounded-3xl border border-border bg-card px-4">
        {!supported ? (
          <div className="flex flex-col items-center gap-2 text-center text-muted-foreground">
            <MicOff className="size-6" />
            <p className="max-w-[16rem] text-xs">
              Speech recognition isn&apos;t supported in this browser. Try
              Chrome on desktop or Android.
            </p>
          </div>
        ) : (
          levels.map((lvl, i) => (
            <span
              key={i}
              className={cn(
                'w-1.5 rounded-full transition-[height,background-color] duration-75',
                listening ? 'bg-primary' : 'bg-muted-foreground/30',
              )}
              style={{
                height: `${Math.max(6, lvl * 100)}%`,
                opacity: listening ? 0.55 + lvl * 0.45 : 0.5,
              }}
            />
          ))
        )}
        {listening && (
          <span className="absolute left-4 top-3 flex items-center gap-1.5 text-[0.65rem] font-medium text-primary">
            <span className="size-2 animate-pulse rounded-full bg-primary" />
            REC
          </span>
        )}
      </div>

      {error && (
        <p className="mx-5 mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {/* Speaker selector */}
      <div className="mt-4 px-5">
        <p className="mb-2 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
          Speaking now
        </p>
        <div className="flex flex-wrap gap-2">
          {people.map((p) => {
            const on = p.id === activeSpeaker
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveSpeaker(p.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  on
                    ? 'border-transparent text-background'
                    : 'border-border text-foreground hover:bg-muted',
                )}
                style={on ? { backgroundColor: p.color } : undefined}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: on ? 'var(--background)' : p.color }}
                />
                {p.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* Live transcript */}
      <div
        ref={scrollRef}
        className="mt-4 flex-1 space-y-3 overflow-y-auto px-5 pb-4"
      >
        {segments.length === 0 && !interim && (
          <p className="pt-6 text-center text-sm text-muted-foreground">
            {listening
              ? 'Listening… start speaking.'
              : 'Press the mic to begin capturing.'}
          </p>
        )}
        {segments.map((seg) => (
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
        {interim && (
          <div className="flex gap-2.5 opacity-60">
            <span
              className="mt-1.5 size-2 shrink-0 rounded-full"
              style={{ backgroundColor: colorOf(activeSpeaker) }}
            />
            <p className="text-sm italic leading-relaxed">{interim}</p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="sticky bottom-24 mt-auto flex items-center justify-center gap-4 px-5 pb-4 pt-2">
        {!listening ? (
          <Button
            size="lg"
            onClick={start}
            disabled={!supported || saving}
            className="h-14 rounded-full px-8 text-base shadow-[0_0_30px_-4px] shadow-primary/50"
          >
            {saving ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Mic className="size-5" />
            )}
            {saving ? 'Saving…' : segments.length ? 'Resume' : 'Start listening'}
          </Button>
        ) : (
          <Button
            size="lg"
            variant="destructive"
            onClick={handleStop}
            className="h-14 rounded-full px-8 text-base"
          >
            <Square className="size-4 fill-current" />
            Stop & save
          </Button>
        )}
        {!listening && segments.length > 0 && !saving && (
          <Button
            size="lg"
            variant="secondary"
            onClick={handleStop}
            className="h-14 rounded-full px-6 text-base"
          >
            <Check className="size-5" />
            Save
          </Button>
        )}
      </div>
    </div>
  )
}
