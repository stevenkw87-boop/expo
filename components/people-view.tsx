'use client'

import { useMemo, useState } from 'react'
import { Check, Pencil, Plus, Trash2, Users, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useMemoryStore } from '@/lib/memory-store'

export function PeopleView() {
  const people = useMemoryStore((s) => s.people)
  const memories = useMemoryStore((s) => s.memories)
  const addPerson = useMemoryStore((s) => s.addPerson)
  const renamePerson = useMemoryStore((s) => s.renamePerson)
  const removePerson = useMemoryStore((s) => s.removePerson)

  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const m of memories) {
      for (const seg of m.transcript) {
        map[seg.speakerId] = (map[seg.speakerId] ?? 0) + 1
      }
    }
    return map
  }, [memories])

  return (
    <div className="flex flex-col">
      <header className="border-b border-border px-5 pb-3 pt-5">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Users className="size-5 text-primary" />
          Voices
        </h1>
        <p className="text-xs text-muted-foreground">
          Label the speakers Total Recall hears.
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!draft.trim()) return
          addPerson(draft)
          setDraft('')
        }}
        className="flex items-center gap-2 px-5 py-4"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a voice label…"
          className="h-10 flex-1 rounded-xl border border-border bg-muted/40 px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
        />
        <Button type="submit" size="icon-lg" className="rounded-xl" aria-label="Add voice">
          <Plus className="size-5" />
        </Button>
      </form>

      <div className="flex flex-col gap-2 px-5 pb-4">
        {people.map((p) => {
          const isEditing = editing === p.id
          return (
            <div
              key={p.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
            >
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-background"
                style={{ backgroundColor: p.color }}
              >
                {p.name.slice(0, 1).toUpperCase()}
              </span>

              {isEditing ? (
                <input
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      renamePerson(p.id, editValue)
                      setEditing(null)
                    }
                    if (e.key === 'Escape') setEditing(null)
                  }}
                  className="h-9 flex-1 rounded-lg border border-border bg-muted/40 px-2 text-sm outline-none focus-visible:border-ring"
                />
              ) : (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-[0.65rem] text-muted-foreground">
                    {counts[p.id] ?? 0} spoken line
                    {(counts[p.id] ?? 0) === 1 ? '' : 's'}
                  </p>
                </div>
              )}

              {isEditing ? (
                <>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Save"
                    onClick={() => {
                      renamePerson(p.id, editValue)
                      setEditing(null)
                    }}
                  >
                    <Check className="size-4 text-primary" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Cancel"
                    onClick={() => setEditing(null)}
                  >
                    <X className="size-4" />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Rename ${p.name}`}
                    onClick={() => {
                      setEditing(p.id)
                      setEditValue(p.name)
                    }}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  {people.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => removePerson(p.id)}
                    >
                      <Trash2 className="size-4 text-muted-foreground" />
                    </Button>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
