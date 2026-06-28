import type { SportId } from '../data/sports'
import { Icon } from './Icon'

// Football and cricket use the user-provided PNG glyphs; basketball stays as the
// built-in line icon. PNGs are black line art, so we recolor with a filter:
// white on colored backgrounds, near-ink on light backgrounds.
const SPORT_PNG: Partial<Record<SportId, string>> = {
  football: '/football.png',
  cricket: '/cricket.png',
}

const INK_FILTER =
  'brightness(0) saturate(100%) invert(7%) sepia(30%) saturate(2000%) hue-rotate(200deg)'

export function SportIcon({
  id,
  size = 18,
  tone = 'light',
  className,
}: {
  id: SportId
  size?: number
  tone?: 'light' | 'dark'
  className?: string
}) {
  const png = SPORT_PNG[id]
  if (!png) return <Icon name="basketball" size={size} className={className} />
  return (
    <img
      src={png}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={className}
      style={{ filter: tone === 'light' ? 'brightness(0) invert(1)' : INK_FILTER, display: 'block' }}
    />
  )
}
