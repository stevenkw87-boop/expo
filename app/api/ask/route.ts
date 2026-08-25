import { generateText, Output } from 'ai'
import { z } from 'zod'

export const maxDuration = 30

const MODEL = 'openai/gpt-4.1-mini'

const schema = z.object({
  answer: z
    .string()
    .describe(
      'A direct, conversational answer grounded ONLY in the provided memories. If the memories do not contain the answer, say so plainly.',
    ),
  sources: z
    .array(z.string())
    .describe('Titles of the memories used to answer. Empty if none applied.'),
})

export async function POST(req: Request) {
  const { question, context } = (await req.json()) as {
    question?: string
    context?: string
  }

  if (!question?.trim()) {
    return Response.json({ error: 'missing_question' }, { status: 400 })
  }

  if (!context?.trim()) {
    return Response.json({
      answer:
        "You haven't captured any memories yet. Start a capture session and I'll be able to answer questions about it.",
      sources: [],
    })
  }

  try {
    const { output } = await generateText({
      model: MODEL,
      output: Output.object({ schema }),
      system:
        'You answer questions strictly from the user\'s captured conversation memories. Be concise and specific. Cite which memories you used by their title. If the answer is not present in the memories, say you could not find it — do not guess.',
      prompt: `Here are the user's memories:\n\n${context}\n\n---\n\nQuestion: ${question}`,
    })

    return Response.json(output)
  } catch (err) {
    console.log('[v0] /api/ask error:', err)
    return Response.json({ error: 'ask_failed' }, { status: 502 })
  }
}
