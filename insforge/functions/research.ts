// Crossover, team research + cross-sport translation.
// 1. you.com Search API pulls REAL, current soccer form for a national team.
// 2. Nebius LLM summarizes that form and translates it into how the team would
//    look as a basketball / american-football / cricket side.
// Both keys live in InsForge secrets, never in the browser.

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

interface Snippet {
  title: string
  description: string
  url: string
  age?: string
}

async function youResearch(team: string, apiKey: string): Promise<Snippet[]> {
  const query = `${team} national soccer team recent form results performance FIFA World Cup 2026`
  const url = `https://api.you.com/v1/search?query=${encodeURIComponent(query)}`
  const resp = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } })
  if (!resp.ok) throw new Error(`you.com ${resp.status}`)
  const data = await resp.json()
  const web = data?.results?.web ?? []
  const news = data?.results?.news ?? []
  const all = [...news, ...web].slice(0, 8)
  return all.map((h: Record<string, string>) => ({
    title: h.title,
    description: h.description,
    url: h.url,
    age: h.page_age,
  }))
}

function extractJson(text: string): Record<string, unknown> | null {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0])
  } catch {
    return null
  }
}

export default async function (req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  let body: { team?: string }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid JSON' }, 400)
  }
  const team = (body.team ?? '').trim()
  if (!team) return json({ error: 'team required' }, 400)

  const youKey = Deno.env.get('YOU_API_KEY')
  const nebKey = Deno.env.get('NEBIUS_API_KEY')
  const nebBase = (Deno.env.get('NEBIUS_BASE_URL') || 'https://api.tokenfactory.nebius.com/v1').replace(/\/$/, '')
  const nebModel = Deno.env.get('NEBIUS_MODEL') || 'meta-llama/Llama-3.3-70B-Instruct'

  // 1. Research via you.com (best-effort; we still translate if it fails).
  let snippets: Snippet[] = []
  let researchError: string | null = null
  if (youKey) {
    try {
      snippets = await youResearch(team, youKey)
    } catch (e) {
      researchError = String(e)
    }
  }

  const evidence = snippets.length
    ? snippets.map((s, i) => `[${i + 1}] ${s.title}, ${s.description} (${s.age ?? 'recent'})`).join('\n')
    : 'No live search results were available; use your own knowledge and be clear it is an estimate.'

  // 2. Translate with Nebius.
  if (!nebKey) {
    return json({ team, sources: snippets, fallback: true, error: 'NEBIUS_API_KEY not set' })
  }

  const prompt = `You are a sports analyst. Here is current web research about the soccer team "${team}":
${evidence}

Return STRICT JSON (no prose, no markdown) with this exact shape:
{
  "summary": "<2 sentence plain-English read on their current soccer form>",
  "rating": <integer 0-100 overall strength right now>,
  "momentum": "<one of: hot, steady, cold>",
  "translations": {
    "basketball": "<1 sentence: describe this team's form as if they were an NBA team>",
    "football": "<1 sentence: describe their form as if they were an NFL team>",
    "cricket": "<1 sentence: describe their form as if they were a cricket side>"
  }
}`

  try {
    const resp = await fetch(`${nebBase}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${nebKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: nebModel,
        messages: [
          { role: 'system', content: 'You output only valid JSON. No commentary. Never use the em dash character or emojis in any string value.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 420,
        temperature: 0.6,
      }),
    })
    if (!resp.ok) {
      const t = await resp.text()
      return json({ team, sources: snippets, researchError, fallback: true, error: `Nebius ${resp.status}`, detail: t.slice(0, 300) })
    }
    const data = await resp.json()
    const text: string = data?.choices?.[0]?.message?.content ?? ''
    const parsed = extractJson(text)
    if (!parsed) {
      return json({ team, sources: snippets, researchError, fallback: true, error: 'Could not parse model JSON', raw: text.slice(0, 300) })
    }
    return json({ team, sources: snippets, researchError, fallback: false, ...parsed })
  } catch (e) {
    return json({ team, sources: snippets, researchError, fallback: true, error: String(e) })
  }
}
