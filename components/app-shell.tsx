'use client'

import { useState } from 'react'
import { House, AudioLines, Sparkles, ListTodo, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { HomeView } from './home-view'
import { ListenView } from './listen-view'
import { AskView } from './ask-view'
import { TasksView } from './tasks-view'
import { PeopleView } from './people-view'
import { useMemoryStore } from '@/lib/memory-store'

export type Tab = 'home' | 'listen' | 'ask' | 'tasks' | 'people'

const TABS: { id: Tab; label: string; icon: typeof House }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'ask', label: 'Ask', icon: Sparkles },
  { id: 'listen', label: 'Capture', icon: AudioLines },
  { id: 'tasks', label: 'Tasks', icon: ListTodo },
  { id: 'people', label: 'People', icon: Users },
]

export function AppShell() {
  const [tab, setTab] = useState<Tab>('home')
  const openTasks = useMemoryStore((s) =>
    s.tasks.filter((t) => !t.done).length,
  )

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
      <main className="flex-1 pb-24">
        {tab === 'home' && <HomeView onCapture={() => setTab('listen')} />}
        {tab === 'ask' && <AskView />}
        {tab === 'listen' && <ListenView onDone={() => setTab('home')} />}
        {tab === 'tasks' && <TasksView />}
        {tab === 'people' && <PeopleView />}
      </main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border bg-background/85 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
      >
        <ul className="flex items-stretch justify-between">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            const isCapture = id === 'listen'
            return (
              <li key={id} className="flex-1">
                <button
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex w-full flex-col items-center gap-1 py-2.5 text-[0.68rem] font-medium transition-colors',
                    active
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-9 items-center justify-center rounded-full transition-all',
                      isCapture &&
                        'bg-primary text-primary-foreground shadow-[0_0_20px_-2px] shadow-primary/50',
                      active && !isCapture && 'bg-primary/10',
                    )}
                  >
                    <Icon
                      className={cn('size-5', isCapture && 'size-5')}
                      strokeWidth={active || isCapture ? 2.4 : 2}
                    />
                  </span>
                  <span className="flex items-center gap-1">
                    {label}
                    {id === 'tasks' && openTasks > 0 && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.6rem] font-semibold text-accent-foreground">
                        {openTasks}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
