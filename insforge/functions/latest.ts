// Crossover, latest World Cup match.
// you.com finds the most recent World Cup match in the news, Nebius extracts it
// into a clean, structured object for the Markets featured banner.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

interface Snippet { title: string; description: string; url: string; age?: string }

function extractJson(text: string): Record<string, unknown> | null {
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) return null
  try {
    return JSON.parse(m[0])
  } catch {
    return null
  }
}

export default async function (req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })

  const youKey = Deno.env.get('YOU_API_KEY')
  const nebKey = Deno.env.get('NEBIUS_API_KEY')
  const nebBase = (Deno.env.get('NEBIUS_BASE_URL') || 'https://api.tokenfactory.nebius.com/v1').replace(/\/$/, '')
  const nebModel = Deno.env.get('NEBIUS_MODEL') || 'meta-llama/Llama-3.3-70B-Instruct'

  let snippets: Snippet[] = []
  if (youKey) {
    try {
      const q = 'latest FIFA World Cup 2026 match result today score teams full time'
      const r = await fetch(`https://api.you.com/v1/search?query=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${youKey}` },
      })
      if (r.ok) {
        const d = await r.json()
        const news = d?.results?.news ?? []
        const web = d?.results?.web ?? []
        snippets = [...news, ...web].slice(0, 8).map((h: Record<string, string>) => ({
          title: h.title,
          description: h.description,
          url: h.url,
          age: h.page_age,
        }))
      }
    } catch {
      /* best effort */
    }
  }

  if (!nebKey || snippets.length === 0) {
    return json({ available: false, sources: snippets })
  }

  const evidence = snippets.map((s, i) => `[${i + 1}] ${s.title}. ${s.description} (${s.age ?? 'recent'})`).join('\n')
  const prompt = `From this current World Cup news, identify the single most recent or ongoing match between two national teams.
${evidence}

Return STRICT JSON only, no prose:
{
  "homeTeam": "<team name>",
  "awayTeam": "<team name>",
  "score": "<like 2-1, or TBD if upcoming>",
  "status": "<one of: Full time, Live, Upcoming>",
  "stage": "<round or group, best guess>",
  "headline": "<one short sentence, no em dash, no emoji>"
}
If you cannot find two specific teams, set homeTeam and awayTeam to empty strings.`

  try {
    const resp = await fetch(`${nebBase}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${nebKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: nebModel,
        messages: [
          { role: 'system', content: 'You output only valid JSON. Never use the em dash character or emojis.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 240,
        temperature: 0.4,
      }),
    })
    if (!resp.ok) return json({ available: false, sources: snippets })
    const d = await resp.json()
    const parsed = extractJson(d?.choices?.[0]?.message?.content ?? '')
    if (!parsed || !parsed.homeTeam) return json({ available: false, sources: snippets })
    const top = snippets[0]
    return json({ available: true, ...parsed, source: top ? { title: top.title, url: top.url, age: top.age } : null })
  } catch {
    return json({ available: false, sources: snippets })
  }
}
