'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Memory, Person, Task, TranscriptSegment } from './types'

const SPEAKER_COLORS = [
  'oklch(0.75 0.13 194)', // teal (primary)
  'oklch(0.78 0.12 78)', // amber (accent)
  'oklch(0.7 0.11 300)', // violet
  'oklch(0.72 0.13 150)', // green
  'oklch(0.72 0.14 25)', // coral
]

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

type MemoryState = {
  memories: Memory[]
  tasks: Task[]
  people: Person[]

  // people
  addPerson: (name: string) => Person
  renamePerson: (id: string, name: string) => void
  removePerson: (id: string) => void

  // memories
  addMemory: (
    memory: Omit<Memory, 'id' | 'createdAt'> & { createdAt?: number },
  ) => Memory
  removeMemory: (id: string) => void

  // tasks
  addTasks: (texts: string[], memoryId: string | null) => void
  toggleTask: (id: string) => void
  removeTask: (id: string) => void

  clearAll: () => void
}

const DEFAULT_PEOPLE: Person[] = [
  { id: 'me', name: 'You', color: SPEAKER_COLORS[0] },
  { id: 'guest', name: 'Speaker 2', color: SPEAKER_COLORS[1] },
]

export const useMemoryStore = create<MemoryState>()(
  persist(
    (set, get) => ({
      memories: [],
      tasks: [],
      people: DEFAULT_PEOPLE,

      addPerson: (name) => {
        const people = get().people
        const person: Person = {
          id: uid('person'),
          name: name.trim() || `Speaker ${people.length + 1}`,
          color: SPEAKER_COLORS[people.length % SPEAKER_COLORS.length],
        }
        set({ people: [...people, person] })
        return person
      },
      renamePerson: (id, name) =>
        set((s) => ({
          people: s.people.map((p) =>
            p.id === id ? { ...p, name: name.trim() || p.name } : p,
          ),
        })),
      removePerson: (id) =>
        set((s) => ({ people: s.people.filter((p) => p.id !== id) })),

      addMemory: (memory) => {
        const created: Memory = {
          ...memory,
          id: uid('mem'),
          createdAt: memory.createdAt ?? Date.now(),
        }
        set((s) => ({ memories: [created, ...s.memories] }))
        return created
      },
      removeMemory: (id) =>
        set((s) => ({
          memories: s.memories.filter((m) => m.id !== id),
          tasks: s.tasks.filter((t) => t.memoryId !== id),
        })),

      addTasks: (texts, memoryId) => {
        const now = Date.now()
        const newTasks: Task[] = texts
          .map((t) => t.trim())
          .filter(Boolean)
          .map((text, i) => ({
            id: uid('task'),
            text,
            done: false,
            memoryId,
            createdAt: now + i,
          }))
        if (newTasks.length === 0) return
        set((s) => ({ tasks: [...newTasks, ...s.tasks] }))
      },
      toggleTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, done: !t.done } : t,
          ),
        })),
      removeTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      clearAll: () =>
        set({ memories: [], tasks: [], people: DEFAULT_PEOPLE }),
    }),
    {
      name: 'total-recall-v1',
    },
  ),
)

export function segmentsToText(
  segments: TranscriptSegment[],
  people: Person[],
) {
  const nameOf = (id: string) =>
    people.find((p) => p.id === id)?.name ?? 'Unknown'
  return segments.map((s) => `${nameOf(s.speakerId)}: ${s.text}`).join('\n')
}
