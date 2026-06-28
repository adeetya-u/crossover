import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Sport } from '../data/sports'
import type { MatchEvent } from '../data/types'
import { translatePositions } from '../lib/translatePositions'
import { SportIcon } from './SportIcon'

type Positions = { x: number; y: number; mate: boolean }[]

/** Stylized surface for the viewer's chosen sport, with the analogous play marked. */
export function SportField({
  sport,
  event,
  positions,
}: {
  sport: Sport
  event: MatchEvent | null
  positions?: Positions
}) {
  const analogy = event ? sport.analogies[event.type] : null
  const mx = event ? event.x : 50
  const my = event ? event.y : 50

  // Translate the soccer formation into this sport's real spatial layout.
  const shown = useMemo(
    () => (positions ? translatePositions(positions, event ?? { type: 'kickoff', x: 50, y: 50 }, sport.id) : undefined),
    [positions, event, sport.id],
  )

  return (
    <div className="card relative w-full overflow-hidden rounded-3xl p-1.5">
      <div className={`${sport.fieldClass} relative aspect-[16/10] w-full overflow-hidden rounded-[20px]`}>
        {sport.id === 'basketball' && <CourtMarks />}
        {sport.id === 'football' && <FieldMarks />}
        {sport.id === 'cricket' && <CricketMarks />}

        {/* player positions translated into this sport's formation */}
        {shown?.map((p, i) => (
          <span
            key={'sp' + i}
            className={`absolute z-[5] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full shadow transition-all duration-500 ${
              p.mate ? 'bg-white ring-1 ring-black/20' : 'bg-[#0a1633]'
            }`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          />
        ))}

        <AnimatePresence mode="wait">
          {event && event.type !== 'halftime' && event.type !== 'fulltime' && (
            <motion.div
              key={event.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${mx}%`, top: `${my}%` }}
            >
              <span
                className="pulse-ring absolute left-1/2 top-1/2 block h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ background: sport.accent }}
              />
              <span className="relative grid h-8 w-8 place-items-center rounded-full text-white ring-2 ring-white" style={{ background: sport.accent }}>
                <SportIcon id={sport.id} size={16} />
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {analogy && (
            <motion.div
              key={event!.id + '-label'}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass absolute inset-x-2 bottom-2 z-20 flex items-center gap-2 rounded-xl px-3 py-2"
            >
              <span className="grid h-6 w-6 place-items-center rounded-lg text-white" style={{ background: sport.accent }}>
                <SportIcon id={sport.id} size={14} />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-[#0a1633]">{analogy.headline}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// Accurately-proportioned full basketball court (viewBox 160x100 matches the
// 16:10 surface exactly, so circles stay round). Paint attached to each
// baseline, free-throw circles, three-point arcs, backboards and hoops.
function CourtMarks() {
  const stroke = 'rgba(255,255,255,0.8)'
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 160 100" preserveAspectRatio="none" fill="none" stroke={stroke} strokeWidth={0.8} strokeLinejoin="round">
      <rect x="4" y="4" width="152" height="92" rx="2.5" />
      <line x1="80" y1="4" x2="80" y2="96" />
      <circle cx="80" cy="50" r="9.5" />
      <circle cx="80" cy="50" r="0.8" fill={stroke} stroke="none" />

      {/* left basket */}
      <rect x="4" y="37" width="30" height="26" fill="rgba(255,255,255,0.07)" />
      <circle cx="34" cy="50" r="9.5" />
      <line x1="9" y1="43.5" x2="9" y2="56.5" strokeWidth={1.1} />
      <circle cx="12" cy="50" r="1.5" />
      <path d="M4 21 L23 21 A 30 30 0 0 1 23 79 L4 79" />

      {/* right basket */}
      <rect x="126" y="37" width="30" height="26" fill="rgba(255,255,255,0.07)" />
      <circle cx="126" cy="50" r="9.5" />
      <line x1="151" y1="43.5" x2="151" y2="56.5" strokeWidth={1.1} />
      <circle cx="148" cy="50" r="1.5" />
      <path d="M156 21 L137 21 A 30 30 0 0 0 137 79 L156 79" />
    </svg>
  )
}

function FieldMarks() {
  return (
    <div className="pointer-events-none absolute inset-0">
      {[20, 35, 50, 65, 80].map((p) => (
        <div key={p} className="absolute top-2 bottom-2 w-px bg-white/55" style={{ left: `${p}%` }} />
      ))}
      <div className="absolute left-0 top-0 bottom-0 w-[12%] bg-black/15 border-r-2 border-white/70" />
      <div className="absolute right-0 top-0 bottom-0 w-[12%] bg-black/15 border-l-2 border-white/70" />
    </div>
  )
}

function CricketMarks() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute inset-4 rounded-[50%] border-2 border-white/60" />
      <div className="absolute left-1/2 top-1/2 h-1/2 w-[10%] -translate-x-1/2 -translate-y-1/2 rounded-sm bg-amber-100/80" />
      <div className="absolute left-1/2 top-1/2 h-[58%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-white/45" />
    </div>
  )
}
