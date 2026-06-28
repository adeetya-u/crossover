# Crossover ⚽ → 🏀🏈🏏

**Watch soccer in a language you already speak.**

### ▶️ Live demo: **[zz9n6bcu.insforge.site](https://zz9n6bcu.insforge.site/)**

A second-screen FIFA World Cup companion for the millions of casual viewers who
have no idea what's happening. Something happens, the room groans, you glance at
your phone — and Crossover has already translated it into **basketball, American
football, or cricket**, the sport you actually understand, and explained *why
everyone reacted that way* — in real time, out loud.

## What it does

### 1. Live companion (`Live` tab)
- A real World Cup match **replays like a live feed** (USA vs Brazil, R16).
- Every moment (goal, foul, offside, red card, VAR, near-miss) is shown on a
  soccer pitch **and** on your sport's court/field with the analogous play.
- **Nebius LLM** writes a live, plain-English explanation: what happened + why
  it's like that moment in your sport + why the crowd roared/groaned.
- **🎙️ Voice (Vapi):** spoken commentary for every moment, and a mic button to
  **ask out loud** ("why did everyone groan?"). Falls back to browser speech.
- Type-to-ask bar + **"Who should I root for?"** for neutrals whose team is out.

### 2. Prediction market (`Markets` tab)
- **you.com** pulls real, current soccer form for any two national teams.
- **Nebius** summarizes the form and translates each team into how they'd look
  as a basketball / football / cricket side, with a 0–100 form rating.
- A derived win market is priced from those ratings, with a bet slip.
- Real, live **Kalshi** World Cup contracts are listed with deep links.

## Architecture

```
React + Vite + Tailwind + Framer Motion (frontend)
        │  @insforge/sdk  (anon key, browser-safe)
        ▼
InsForge edge functions (Deno) — keys stay server-side:
  • translate  → Nebius LLM   (event → your-sport explanation, Q&A, root-for)
  • research   → you.com + Nebius  (team form → 3-sport translation)
  • kalshi     → Kalshi public API (real World Cup markets)
        │
   Vapi web SDK (voice, browser public key)
```

Secret keys (`NEBIUS_API_KEY`, `YOU_API_KEY`, `VAPI_PRIVATE_KEY`, `NEBIUS_BASE_URL`,
`NEBIUS_MODEL`) live in **InsForge secrets** and never touch the bundle. Every LLM
call has a deterministic fallback so the demo never breaks.

## Run it

```bash
npm install
npm run dev          # http://localhost:5180
```

Edge functions are already deployed. To redeploy after edits:

```bash
npx @insforge/cli functions deploy translate --file ./insforge/functions/translate.ts
npx @insforge/cli functions deploy research  --file ./insforge/functions/research.ts
npx @insforge/cli functions deploy kalshi    --file ./insforge/functions/kalshi.ts
```

To rotate a key (e.g. Nebius), update the secret and redeploy so the runtime
picks it up:

```bash
npx @insforge/cli secrets update NEBIUS_API_KEY --value <new-key>
npx @insforge/cli functions deploy translate --file ./insforge/functions/translate.ts
```

## Powered by
Nebius Token Factory · Vapi · InsForge · you.com · Kalshi

## Live demo

https://zz9n6bcu.insforge.site

## Audio assets (not committed)

The match broadcast and crowd ambience are **not** in this repo (FIFA broadcast +
third-party SFX are copyrighted). The app expects, for local dev:

- `public/match.mp3` — the match commentary audio, or set `VITE_BROADCAST_URL` to a hosted URL.
- `public/crowd.mp3` — an optional looping stadium-crowd bed.

The hosted deploy streams the match audio from **InsForge Storage** via `VITE_BROADCAST_URL`.
`public/transcript.json` (Whisper transcript) and `public/match-data.json` (StatsBomb
open data) are committed and drive the timeline, positions, and live commentary.
