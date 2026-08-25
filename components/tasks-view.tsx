'use client'

import { useMemo, useState } from 'react'
import { Check, ListTodo, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useMemoryStore } from '@/lib/memory-store'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

export function TasksView() {
  const tasks = useMemoryStore((s) => s.tasks)
  const memories = useMemoryStore((s) => s.memories)
  const toggleTask = useMemoryStore((s) => s.toggleTask)
  const removeTask = useMemoryStore((s) => s.removeTask)
  const addTasks = useMemoryStore((s) => s.addTasks)
  const [draft, setDraft] = useState('')

  const { open, done } = useMemo(() => {
    return {
      open: tasks.filter((t) => !t.done),
      done: tasks.filter((t) => t.done),
    }
  }, [tasks])

  const memTitle = (id: string | null) =>
    id ? memories.find((m) => m.id === id)?.title : undefined

  return (
    <div className="flex flex-col">
      <header className="border-b border-border px-5 pb-3 pt-5">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <ListTodo className="size-5 text-primary" />
          Action items
        </h1>
        <p className="text-xs text-muted-foreground">
          {open.length} open · {done.length} done
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!draft.trim()) return
          addTasks([draft], null)
          setDraft('')
        }}
        className="flex items-center gap-2 px-5 py-4"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add an action item…"
          className="h-10 flex-1 rounded-xl border border-border bg-muted/40 px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
        />
        <Button type="submit" size="icon-lg" className="rounded-xl" aria-label="Add task">
          <Plus className="size-5" />
        </Button>
      </form>

      <div className="flex flex-col gap-2 px-5 pb-4">
        {tasks.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ListTodo className="size-6" />
            </div>
            <p className="text-sm text-muted-foreground">
              Action items extracted from your conversations will appear here.
            </p>
          </div>
        )}

        {open.map((task) => (
          <div
            key={task.id}
            className="flex items-start gap-3 rounded-xl border border-border bg-card p-3"
          >
            <button
              type="button"
              onClick={() => toggleTask(task.id)}
              aria-label="Complete task"
              className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border border-muted-foreground/50 transition-colors hover:border-primary"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug">{task.text}</p>
              {memTitle(task.memoryId) && (
                <p className="mt-0.5 truncate text-[0.65rem] text-muted-foreground">
                  from “{memTitle(task.memoryId)}” · {formatRelative(task.createdAt)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeTask(task.id)}
              aria-label="Delete task"
              className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}

        {done.length > 0 && (
          <p className="mt-4 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
            Completed
          </p>
        )}
        {done.map((task) => (
          <div
            key={task.id}
            className="flex items-start gap-3 rounded-xl border border-border/60 bg-card/50 p-3"
          >
            <button
              type="button"
              onClick={() => toggleTask(task.id)}
              aria-label="Mark incomplete"
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground',
              )}
            >
              <Check className="size-3.5" />
            </button>
            <p className="min-w-0 flex-1 text-sm leading-snug text-muted-foreground line-through">
              {task.text}
            </p>
            <button
              type="button"
              onClick={() => removeTask(task.id)}
              aria-label="Delete task"
              className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
