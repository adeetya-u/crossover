// Crossover, Nebius LLM proxy.
// Translates a live soccer moment into the language of a sport the viewer
// already understands (basketball / american football / cricket) and explains,
// in plain English, what just happened and why the stadium reacted.
//
// Deployed as an InsForge edge function. The Nebius key lives in InsForge
// secrets (NEBIUS_API_KEY) so it never touches the browser bundle.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

interface TranslatePayload {
  // "translate" = explain a specific match event in the chosen sport's terms.
  // "ask"       = free-form question (e.g. "why did everyone groan").
  // "rootfor"   = recommend who a neutral should support.
  mode: 'translate' | 'ask' | 'rootfor' | 'commentary'
  sport: { id: string; name: string }
  // Raw commentary line from the broadcast transcript (for "commentary" mode).
  line?: string
  // A few preceding transcript lines, for context.
  context?: string
  // What is actually happening right now (e.g. "Goal", "Foul"), or empty if routine.
  eventHint?: string
  // The only two teams on the field, e.g. "Argentina and France".
  teams?: string
  // The chosen-sport analogy we already computed, used to ground the model.
  analogy?: { headline: string; blurb: string }
  event?: {
    minute: string
    type: string
    detail: string
    crowd: string
    home: string
    away: string
    score: [number, number]
    side: string | null
  }
  question?: string
  // Recent events for context (most recent last).
  recent?: { minute: string; detail: string }[]
}

const SYSTEM = `You are "Crossover", a witty, warm second-screen co-pilot for people watching the FIFA World Cup who do NOT understand soccer but DO understand another sport.
Your job: translate what just happened in the soccer match into the language of the viewer's favorite sport, and explain it in plain English a total beginner can follow.
Rules:
- Be concise and punchy. No jargon the viewer wouldn't know.
- Always anchor the explanation in the viewer's chosen sport with a concrete comparison.
- When something made the crowd groan/gasp/roar, explicitly say why people reacted that way.
- Never invent match facts beyond what you are given. Stay grounded in the provided event.
- Sound like a fun friend on the couch, not a textbook.
- Never use the em dash character. Use commas or periods instead.
- Do not use emojis.`

function buildMessages(p: TranslatePayload) {
  const sport = p.sport?.name ?? 'basketball'
  if (p.mode === 'rootfor') {
    const e = p.event
    return [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `I'm a neutral fan and my team is already knocked out. Tell me, in terms a ${sport} fan gets, which side to root for in ${e?.home} vs ${e?.away} (currently ${e?.score?.[0]}-${e?.score?.[1]}) and ONE fun reason. 2 sentences max.`,
      },
    ]
  }
  if (p.mode === 'commentary') {
    const scoring = p.eventHint && /goal|penalty scored/i.test(p.eventHint)
    return [
      {
        role: 'system',
        content: `You are a seasoned ${sport} play-by-play announcer calling a live game whose players happen to have soccer names. Call ONLY the current moment as a ${sport} play, using the player names and ${sport}'s own everyday vocabulary. Most moments are ordinary: a pass, a carry, a drive, a tackle, a stop, a miss; call them plainly. Only call a score when the moment is actually a goal, using ${sport}'s scoring word: basketball a bucket, layup or three; American football a touchdown; cricket a six or four. Never use soccer words like goal, pitch, match, nil, or keeper.
${p.teams ? `The ONLY two teams on the field are ${p.teams}. Refer only to these two teams and their players. If the source line mentions any other nation or a past game, ignore that completely and call only the live action between ${p.teams}.` : ''}
TONE: measured, natural, credible. Sound like a real broadcast where a lifelong ${sport} fan would nod and say "yeah, fair enough." Do NOT exaggerate, do NOT be corny, hyped, or theatrical. No exclamation marks unless it is genuinely a score. Plain and accurate beats flashy. Keep it under 12 words, present tense. Do not explain, do not mention soccer, no em dash, no emojis. If the current line is only crowd noise or filler, reply with the single word SKIP.`,
      },
      {
        role: 'user',
        content: `Recent calls: ${p.context || '(none)'}
Current moment: "${p.line}"
${p.eventHint ? (scoring ? `This is a GOAL, call it as a score.` : `This is a ${p.eventHint}, not a score.`) : `This is routine play, not a score.`}`,
      },
    ]
  }
  if (p.mode === 'ask') {
    const ctx = (p.recent ?? []).map((r) => `${r.minute} ${r.detail}`).join('\n')
    return [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `Here's what just happened in the match (most recent last):\n${ctx}\n\nThe viewer's favorite sport is ${sport}. Their question: "${p.question}"\nAnswer in 2-3 short sentences, comparing to ${sport} where helpful.`,
      },
    ]
  }
  // translate
  const e = p.event!
  return [
    { role: 'system', content: SYSTEM },
    {
      role: 'user',
      content: `Soccer event at ${e.minute}: ${e.detail}
The crowd reaction was: ${e.crowd}.
Score is ${e.home} ${e.score[0]} - ${e.score[1]} ${e.away}.
The viewer's favorite sport is ${sport}. In ${sport}, the closest equivalent we've labeled is "${p.analogy?.headline}" (${p.analogy?.blurb}).
Write a 2-sentence plain-English explanation: (1) what just happened in soccer, (2) why it's like that ${sport} moment and why the crowd reacted that way. Do not repeat the label verbatim; make it feel live.`,
    },
  ]
}

export default async function (req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return json({ error: 'POST only' }, 405)
  }

  let payload: TranslatePayload
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const apiKey = Deno.env.get('NEBIUS_API_KEY')
  const baseUrl = (Deno.env.get('NEBIUS_BASE_URL') || 'https://api.tokenfactory.nebius.com/v1').replace(/\/$/, '')
  const model = Deno.env.get('NEBIUS_MODEL') || 'meta-llama/Llama-3.3-70B-Instruct'

  if (!apiKey) {
    return json({ error: 'NEBIUS_API_KEY not configured', fallback: true }, 200)
  }

  // Commentary mode is a live "yapper": tiny, fast model, very few tokens.
  const isCommentary = payload.mode === 'commentary'
  const useModel = isCommentary ? Deno.env.get('NEBIUS_FAST_MODEL') || 'Qwen/Qwen3-30B-A3B-Instruct-2507' : model
  const maxTokens = isCommentary ? 40 : 220

  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: useModel,
        messages: buildMessages(payload),
        max_tokens: maxTokens,
        temperature: 0.7,
      }),
    })

    if (!resp.ok) {
      const text = await resp.text()
      return json({ error: `Nebius ${resp.status}`, detail: text.slice(0, 400), fallback: true }, 200)
    }

    const data = await resp.json()
    const text: string = data?.choices?.[0]?.message?.content?.trim() ?? ''
    return json({ text, model, fallback: false })
  } catch (err) {
    return json({ error: String(err), fallback: true }, 200)
  }
}
