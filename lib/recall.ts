import type { AskResult, Memory, Person, ProcessResult } from './types'
import { segmentsToText } from './memory-store'

/**
 * Local, no-AI fallback used when the model endpoint is unavailable.
 * Produces a naive summary + heuristic action items so capture still works.
 */
function localProcess(transcriptText: string): ProcessResult {
  const lines = transcriptText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const firstUtterance =
    lines[0]?.replace(/^[^:]+:\s*/, '') ?? 'Untitled conversation'
  const title =
    firstUtterance.length > 48
      ? `${firstUtterance.slice(0, 48).trim()}…`
      : firstUtterance || 'Untitled conversation'

  const actionRe =
    /\b(need to|have to|let's|lets|should|will|remember to|todo|to-do|follow up|send|email|call|schedule|book|buy|finish|review)\b/i
  const tasks = lines
    .map((l) => l.replace(/^[^:]+:\s*/, ''))
    .filter((s) => actionRe.test(s))
    .slice(0, 6)

  const summary =
    lines.length > 0
      ? `Captured ${lines.length} spoken line${lines.length === 1 ? '' : 's'}. ${firstUtterance}`
      : 'No speech was captured in this session.'

  return { title, summary, tags: ['local'], tasks }
}

export async function processTranscript(
  segments: Memory['transcript'],
  people: Person[],
): Promise<ProcessResult> {
  const transcript = segmentsToText(segments, people)
  try {
    const res = await fetch('/api/process', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ transcript }),
    })
    if (!res.ok) throw new Error(`process failed: ${res.status}`)
    const data = (await res.json()) as ProcessResult
    return data
  } catch (err) {
    console.log('[v0] processTranscript falling back to local:', err)
    return localProcess(transcript)
  }
}

export async function askMemory(
  question: string,
  memories: Memory[],
  people: Person[],
): Promise<AskResult> {
  const context = memories
    .map(
      (m) =>
        `# ${m.title} (${new Date(m.createdAt).toLocaleString()})\n${m.summary}\n${segmentsToText(
          m.transcript,
          people,
        )}`,
    )
    .join('\n\n---\n\n')

  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ question, context }),
  })
  if (!res.ok) {
    // Graceful, offline-friendly fallback.
    const hit = memories.find((m) =>
      `${m.title} ${m.summary}`
        .toLowerCase()
        .includes(question.toLowerCase().split(' ')[0] ?? ''),
    )
    return {
      answer: hit
        ? `I couldn't reach the AI service, but this memory looks related: "${hit.title}".`
        : "I couldn't reach the AI service and found no obvious match in your memories.",
      sources: hit ? [hit.title] : [],
    }
  }
  return (await res.json()) as AskResult
}
