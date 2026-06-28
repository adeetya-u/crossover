import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { SPORT_LIST, type SportId } from '../data/sports'
import type { Match } from '../data/types'
import { fetchLatestMatch, type LatestMatch } from '../lib/markets'
import { SportIcon } from './SportIcon'

export function SportPicker({ match, onPick }: { match: Match; onPick: (id: SportId) => void }) {
  const [latest, setLatest] = useState<LatestMatch | null>(null)
  useEffect(() => {
    fetchLatestMatch().then(setLatest)
  }, [])
  const hasLive = latest?.available && latest.homeTeam
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-10 text-center">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0a1633] shadow-sm ring-1 ring-black/5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff2d78] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff2d78]" />
          </span>
          {hasLive ? `${latest!.status ?? 'Live'} · ${latest!.homeTeam} vs ${latest!.awayTeam}` : 'FIFA World Cup'}
        </div>
        <h1 className="text-gradient text-6xl font-black tracking-tight sm:text-7xl">Crossover</h1>
        <p className="mt-4 text-xl text-[#0a1633]/80">
          Watch soccer in a language you <span className="font-extrabold text-[#0a1633]">already speak</span>.
        </p>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#0a1633]/55">
          Every goal, foul and offside, translated live into the sport you already know.
        </p>
      </motion.div>

      <p className="mt-10 mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#0a1633]/40">Pick the sport you know</p>
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
        {SPORT_LIST.map((s, i) => (
          <motion.button
            key={s.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.08 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onPick(s.id)}
            className="card group relative overflow-hidden rounded-3xl p-6 text-left"
          >
            <div
              className="absolute inset-x-0 top-0 h-1.5 opacity-90"
              style={{ background: s.accent }}
            />
            <div
              className="grid h-14 w-14 place-items-center rounded-2xl text-white"
              style={{ background: s.accent }}
            >
              <SportIcon id={s.id} size={30} />
            </div>
            <div className="mt-4 text-xl font-extrabold text-[#0a1633]">{s.name}</div>
            <div className="mt-1 text-xs text-[#0a1633]/55">Every play, mapped to the {s.surface}.</div>
          </motion.button>
        ))}
      </div>
    </div>
  )
}
