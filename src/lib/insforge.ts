import { createClient } from '@insforge/sdk'

const baseUrl = import.meta.env.VITE_INSFORGE_URL as string
const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY as string

export const insforge = createClient({ baseUrl, anonKey })

export const FUNCTIONS_BASE = `${baseUrl}/functions`
export const ANON_KEY = anonKey

// The SDK's functions.invoke() targets `{app}.functions.insforge.app`, which does
// NOT return CORS headers (browser preflight 404s). The `{app}.us-west…/functions/<slug>`
// host does. So call edge functions directly on the working host.
export async function callFunction<T = unknown>(slug: string, body: unknown): Promise<T> {
  const res = await fetch(`${baseUrl}/functions/${slug}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${anonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  })
  if (!res.ok) throw new Error(`${slug} ${res.status}`)
  return res.json() as Promise<T>
}
