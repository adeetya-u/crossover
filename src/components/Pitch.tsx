import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Match, MatchEvent } from '../data/types'
import { REACTION_COLOR } from '../data/icons'

type Positions = { x: number; y: number; mate: boolean }[]

export const Pitch = memo(function Pitch({
  match,
  event,
  positions,
}: {
  match: Match
  event: MatchEvent | null
  positions?: Positions
}) {
  const color = event ? REACTION_COLOR[event.crowd] ?? '#94a3b8' : '#94a3b8'
  return (
    <div className="card relative w-full overflow-hidden rounded-3xl p-1.5">
      <div className="pitch-grass relative aspect-[16/10] w-full overflow-hidden rounded-[20px]">
        {/* markings */}
        <div className="pointer-events-none absolute inset-3 rounded-md border-2 border-white/55" />
        <div className="pointer-events-none absolute left-1/2 top-3 bottom-3 w-px -translate-x-1/2 bg-white/55" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/55" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80" />
        <div className="pointer-events-none absolute left-3 top-1/2 h-2/5 w-[12%] -translate-y-1/2 border-2 border-l-0 border-white/55" />
        <div className="pointer-events-none absolute right-3 top-1/2 h-2/5 w-[12%] -translate-y-1/2 border-2 border-r-0 border-white/55" />

        {/* real player positions (StatsBomb freeze-frame, carried forward) */}
        {positions?.map((p, i) => (
          <span
            key={'p' + i}
            className={`absolute z-[5] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow transition-all duration-500 ${
              p.mate ? 'bg-white' : 'bg-[#0a1633]'
            }`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          />
        ))}

        {positions && positions.length > 0 && (
          <span className="glass absolute left-2.5 top-2.5 z-20 rounded-md px-2 py-0.5 text-[10px] font-bold text-[#0a1633]">
            Real player positions
          </span>
        )}

        {/* event marker */}
        <AnimatePresence mode="wait">
          {event && event.type !== 'halftime' && event.type !== 'fulltime' && (
            <motion.div
              key={event.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${event.x}%`, top: `${event.y}%` }}
            >
              <span
                className="pulse-ring absolute left-1/2 top-1/2 block h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ background: color }}
              />
              <span className="relative block h-4 w-4 rounded-full ring-2 ring-white" style={{ background: color }} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* team end labels */}
        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 -rotate-90 text-[10px] font-black tracking-widest text-white/80">
          {match.home.abbr}
        </span>
        <span className="absolute right-1.5 top-1/2 -translate-y-1/2 rotate-90 text-[10px] font-black tracking-widest text-white/80">
          {match.away.abbr}
        </span>
      </div>
    </div>
  )
})
