// Crossover — ElevenLabs text-to-speech proxy for the AI commentator voice.
// Streams a high-energy esports-style call back as MP3. The ElevenLabs key stays
// in InsForge secrets and never reaches the browser.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export default async function (req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })

  let text = ''
  try {
    text = (await req.json()).text ?? ''
  } catch {
    /* ignore */
  }
  text = String(text).slice(0, 400).trim()
  if (!text) return new Response(JSON.stringify({ error: 'text required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

  const key = Deno.env.get('ELEVENLABS_API_KEY')
  const voiceId = Deno.env.get('ELEVENLABS_VOICE_ID') || 'TX3LPaxmHKxFdv7VOQHJ' // Liam: energetic young American
  const model = Deno.env.get('ELEVENLABS_MODEL') || 'eleven_flash_v2_5'
  if (!key) return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY not set' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

  try {
    const resp = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?optimize_streaming_latency=4&output_format=mp3_44100_64`,
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          model_id: model,
          voice_settings: { stability: 0.3, similarity_boost: 0.8, style: 0.7, use_speaker_boost: true, speed: 1.12 },
        }),
      },
    )
    if (!resp.ok) {
      const t = await resp.text()
      return new Response(JSON.stringify({ error: `ElevenLabs ${resp.status}`, detail: t.slice(0, 200) }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const buf = await resp.arrayBuffer()
    return new Response(buf, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
}
