import type { SVGProps } from 'react'

export type IconName =
  | 'soccer'
  | 'basketball'
  | 'football'
  | 'cricket'
  | 'play'
  | 'pause'
  | 'restart'
  | 'forward'
  | 'live'
  | 'volumeOn'
  | 'volumeOff'
  | 'mic'
  | 'micOff'
  | 'send'
  | 'search'
  | 'info'
  | 'close'
  | 'spinner'
  | 'goal'
  | 'save'
  | 'miss'
  | 'offside'
  | 'foul'
  | 'card'
  | 'sub'
  | 'review'
  | 'whistle'
  | 'flag'
  | 'trophy'
  | 'clock'
  | 'chart'
  | 'bet'
  | 'spark'

const P: Record<IconName, JSX.Element> = {
  soccer: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5l3.2 2.3-1.2 3.8h-4l-1.2-3.8L12 7.5z" />
      <path d="M12 3v4.5M4.2 9.5l4 2.6M19.8 9.5l-4 2.6M7.8 19l1.2-3.6M16.2 19l-1.2-3.6" />
    </>
  ),
  basketball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18M5.6 5.6c3 2.4 3 10.4 0 12.8M18.4 5.6c-3 2.4-3 10.4 0 12.8" />
    </>
  ),
  football: (
    <g transform="rotate(-35 12 12)">
      <path d="M4 12c3-5 13-5 16 0-3 5-13 5-16 0z" />
      <path d="M8.5 12h7" />
      <path d="M10.3 10.6v2.8M12 10.2v3.6M13.7 10.6v2.8" />
    </g>
  ),
  cricket: (
    <>
      {/* blade */}
      <path d="M8.6 19.4l-2-2 7-7 2 2z" fill="currentColor" strokeWidth={1.2} />
      {/* handle */}
      <path d="M15.6 12.4l2.6-2.6" strokeWidth={2} />
      {/* ball */}
      <circle cx="17.4" cy="17.4" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  play: <path d="M7 5l12 7-12 7z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  restart: <path d="M4 12a8 8 0 1 1 2.3 5.6M4 19v-4h4" />,
  forward: <path d="M5 5l7 7-7 7zM13 5l7 7-7 7z" />,
  live: <circle cx="12" cy="12" r="5" />,
  volumeOn: (
    <>
      <path d="M5 9v6h3l5 4V5L8 9z" />
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M5 9v6h3l5 4V5L8 9z" />
      <path d="M16 9.5l4 5M20 9.5l-4 5" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v4" />
    </>
  ),
  micOff: (
    <>
      <rect x="9" y="3" width="6" height="9" rx="3" />
      <path d="M6 11a6 6 0 0 0 9 4.6M18 11a6 6 0 0 1-.5 2.4M12 17v4M4 4l16 16" />
    </>
  ),
  send: <path d="M5 12l14-7-5 14-3-5-6-2z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4-4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  spinner: <path d="M12 3a9 9 0 1 0 9 9" />,
  goal: (
    <>
      <rect x="4" y="6" width="16" height="11" rx="1" />
      <path d="M4 10h16M4 13.5h16M8 6v11M12 6v11M16 6v11" />
    </>
  ),
  save: (
    <>
      <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />
    </>
  ),
  miss: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4M12 16h.01" />
    </>
  ),
  offside: (
    <>
      <path d="M6 4v16" />
      <path d="M6 5h9l-2.5 3L15 11H6" />
    </>
  ),
  foul: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  card: <rect x="7" y="4" width="10" height="16" rx="1.6" />,
  sub: (
    <>
      <circle cx="8" cy="8" r="3" />
      <circle cx="16" cy="16" r="3" />
      <path d="M11 8h6M7 16h6" />
    </>
  ),
  review: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M10 9.5l5 2.5-5 2.5z" />
    </>
  ),
  whistle: (
    <>
      <path d="M3 11h9l3-2v6l-3-2H6a3 3 0 0 1-3-3z" />
      <circle cx="6" cy="11" r="1" />
    </>
  ),
  flag: (
    <>
      <path d="M6 4v16" />
      <path d="M6 5h11l-2 3 2 3H6" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v4a4 4 0 0 1-8 0z" />
      <path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M10 13h4M9 20h6M12 13v4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  chart: <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />,
  bet: (
    <>
      <circle cx="9" cy="12" r="6" />
      <path d="M15 7a6 6 0 0 1 0 10M9 10v4M7.5 12h3" />
    </>
  ),
  spark: <path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z" />,
}

export function Icon({
  name,
  size = 18,
  className,
  ...rest
}: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {P[name]}
    </svg>
  )
}
