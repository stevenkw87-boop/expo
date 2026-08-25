import { generateText, Output } from 'ai'
import { z } from 'zod'

export const maxDuration = 30

const MODEL = 'openai/gpt-4.1-mini'

const schema = z.object({
  title: z
    .string()
    .describe('A short, specific title for the conversation (max ~8 words).'),
  summary: z
    .string()
    .describe('A 1-3 sentence summary of what was discussed and decided.'),
  tags: z
    .array(z.string())
    .describe('2-4 short lowercase topic tags, single words when possible.'),
  tasks: z
    .array(z.string())
    .describe(
      'Concrete action items or follow-ups mentioned. Empty array if none.',
    ),
})

export async function POST(req: Request) {
  const { transcript } = (await req.json()) as { transcript?: string }

  if (!transcript || !transcript.trim()) {
    return Response.json(
      { title: 'Empty conversation', summary: 'No speech captured.', tags: [], tasks: [] },
      { status: 200 },
    )
  }

  try {
    const { output } = await generateText({
      model: MODEL,
      output: Output.object({ schema }),
      system:
        'You are the memory engine of an ambient voice recorder. Given a speaker-labeled transcript, produce a concise title, a factual summary, topic tags, and any concrete action items. Only extract tasks that were genuinely implied or stated. Never invent details.',
      prompt: `Transcript:\n\n${transcript}`,
    })

    return Response.json(output)
  } catch (err) {
    console.log('[v0] /api/process error:', err)
    return Response.json({ error: 'processing_failed' }, { status: 502 })
  }
}
