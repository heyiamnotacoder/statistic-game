import type { GlyphId } from '../concepts/registry'

/** Tiny hand-drawn chart previews for the landing cards — one per concept form. */
export default function Glyph({ id, color, size = 44 }: { id: GlyphId; color: string; size?: number }) {
  const s = { stroke: color, strokeWidth: 2.4, fill: 'none', strokeLinecap: 'round' as const }
  const f = { fill: color }
  const dim = { ...f, opacity: 0.35 }
  const body = (() => {
    switch (id) {
      case 'morph':
        return (
          <>
            <rect x="4" y="20" width="7" height="18" rx="2.5" {...f} />
            <rect x="14" y="12" width="7" height="26" rx="2.5" {...dim} />
            <rect x="24" y="26" width="7" height="12" rx="2.5" {...f} />
            <circle cx="38" cy="16" r="4" {...dim} />
          </>
        )
      case 'dots':
        return (
          <>
            {[8, 15, 20, 24, 27, 33, 40].map((x, i) => (
              <circle key={i} cx={x} cy={30 - (i % 3) * 6} r="3.2" {...(i === 6 ? dim : f)} />
            ))}
            <path d="M22 40 v-30" {...s} opacity={0.6} />
          </>
        )
      case 'bands':
        return (
          <>
            <path d="M4 36 C 12 36, 14 10, 22 10 S 32 36, 40 36" {...s} />
            <rect x="15" y="18" width="14" height="18" rx="3" {...dim} />
          </>
        )
      case 'bell':
        return (
          <>
            <path d="M4 38 C 14 38, 15 8, 22 8 S 30 38, 40 38" {...s} />
            <path d="M26 38 C 30 34, 32 22, 33 18 L 40 38 Z" {...dim} />
          </>
        )
      case 'pile':
        return (
          <>
            {[
              [18, 34],
              [22, 34],
              [26, 34],
              [20, 28],
              [24, 28],
              [22, 22],
              [10, 34],
              [34, 34],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y + 3} r="2.8" {...(i > 5 ? dim : f)} />
            ))}
            <circle cx="22" cy="12" r="2.8" {...dim} />
          </>
        )
      case 'forest':
        return (
          <>
            <path d="M22 4 v40" {...s} opacity={0.5} strokeDasharray="4 4" />
            {[
              [10, 8, 30],
              [16, 14, 36],
              [22, 6, 26],
              [28, 20, 40],
              [34, 12, 32],
            ].map(([y, x0, x1], i) => (
              <path key={i} d={`M${x0} ${y} H ${x1}`} {...s} opacity={i === 3 ? 1 : 0.55} />
            ))}
          </>
        )
      case 'twin':
        return (
          <>
            <path d="M2 38 C 8 38, 10 14, 16 14 S 24 38, 30 38" {...s} opacity={0.5} />
            <path d="M14 38 C 20 38, 22 14, 28 14 S 36 38, 42 38" {...s} />
            <path d="M30 38 C 33 34 35 26 36 22 L 42 38 Z" {...dim} />
          </>
        )
      case 'gauge':
        return (
          <>
            <path d="M8 36 A 16 16 0 1 1 36 36" {...s} opacity={0.35} />
            <path d="M8 36 A 16 16 0 0 1 14 12" {...s} />
            <circle cx="22" cy="32" r="3.4" {...f} />
            <path d="M22 32 L 32 20" {...s} />
          </>
        )
      case 'scatter':
        return (
          <>
            {[
              [8, 34],
              [13, 28],
              [18, 30],
              [22, 22],
              [28, 18],
              [33, 14],
              [38, 12],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="2.8" {...(i % 2 ? dim : f)} />
            ))}
            <path d="M6 38 L 40 8" {...s} opacity={0.7} />
          </>
        )
      case 'grid':
        return (
          <>
            {Array.from({ length: 16 }, (_, i) => {
              const x = 6 + (i % 4) * 9
              const y = 6 + Math.floor(i / 4) * 9
              return <rect key={i} x={x} y={y} width="6.5" height="6.5" rx="2" {...(i < 3 ? f : dim)} />
            })}
          </>
        )
      case 'table':
        return (
          <>
            <rect x="6" y="8" width="14" height="12" rx="3" {...f} />
            <rect x="24" y="8" width="14" height="12" rx="3" {...dim} />
            <rect x="6" y="24" width="14" height="12" rx="3" {...dim} />
            <rect x="24" y="24" width="14" height="12" rx="3" {...f} />
          </>
        )
      case 'wave':
        return (
          <>
            <path d="M4 36 C 12 36, 16 22, 22 22 S 34 36, 40 36" {...s} opacity={0.45} />
            <path d="M8 38 C 18 38, 24 6, 30 6 S 38 38, 42 38" {...s} />
          </>
        )
      case 'steps':
        return (
          <>
            <path d="M4 8 H 14 V 16 H 22 V 26 H 32 V 34 H 42" {...s} />
            <path d="M4 8 H 10 V 22 H 18 V 32 H 26 V 40 H 34" {...s} opacity={0.45} />
          </>
        )
      case 'decay':
        return <path d="M5 8 C 12 8, 12 36, 40 38" {...s} />
      case 'bucket':
        return (
          <>
            <path d="M11 8 L 14 38 H 30 L 33 8" {...s} />
            <path d="M11 24 L 14 38 H 30 L 32 26 Z" {...dim} />
          </>
        )
      case 'tap':
        return (
          <>
            <path d="M11 8 L 14 34 H 30 L 33 8" {...s} />
            <path d="M22 34 v6" {...s} />
            <circle cx="22" cy="42" r="1.6" {...f} />
          </>
        )
      case 'auc':
        return (
          <>
            <path d="M5 10 C 12 10, 12 34, 40 36 L 40 38 L 5 38 Z" {...dim} />
            <path d="M5 10 C 12 10, 12 34, 40 36" {...s} />
          </>
        )
      case 'hump':
        return <path d="M5 38 C 14 38, 14 10, 22 10 S 30 34, 40 36" {...s} />
      case 'flip':
        return (
          <>
            <path d="M5 38 C 12 38, 13 12, 20 12 S 27 34, 40 37" {...s} />
            <path d="M5 32 C 14 32, 16 18, 24 18 S 33 33, 40 34" {...s} opacity={0.4} />
          </>
        )
      case 'transit':
        return (
          <>
            {[8, 16, 24, 32].map((x, i) => (
              <circle key={i} cx={x} cy={14} r="3.4" {...(i ? dim : f)} />
            ))}
            <path d="M5 26 C 16 26, 16 38, 40 39" {...s} />
          </>
        )
      case 'nested':
        return (
          <>
            <path d="M5 38 C 14 38, 14 14, 22 14 S 30 34, 40 36" {...s} />
            <path d="M5 38 C 10 30, 30 26, 40 32" {...s} opacity={0.4} />
          </>
        )
      case 'plateau':
        return <path d="M5 38 C 16 38, 20 12, 40 12" {...s} />
      case 'sawtooth':
        return (
          <path
            d="M5 34 L 11 14 L 11 30 L 17 12 L 17 26 L 23 10 L 23 24 L 40 22"
            {...s}
          />
        )
      case 'sawtoothoral':
        return (
          <>
            <path d="M5 36 C 9 36, 9 24, 13 24 S 17 30, 21 22 S 25 28, 29 20 S 34 24, 40 22" {...s} />
          </>
        )
      case 'biexp':
        return (
          <>
            <path d="M5 8 L 16 26 L 40 38" {...s} />
            <path d="M5 8 L 12 30" {...s} opacity={0.4} />
          </>
        )
      case 'spaghetti':
        return (
          <>
            <path d="M5 10 C 12 10, 12 34, 40 37" {...s} opacity={0.4} />
            <path d="M5 14 C 14 14, 12 30, 40 34" {...s} />
            <path d="M5 8 C 10 8, 14 38, 40 39" {...s} opacity={0.4} />
          </>
        )
      case 'organ':
        return (
          <>
            <circle cx="22" cy="10" r="4" {...f} />
            <circle cx="10" cy="30" r="4" {...dim} />
            <circle cx="34" cy="30" r="4" {...dim} />
            <path d="M22 14 L 11 27 M22 14 L 33 27 M13 31 H 31" {...s} />
          </>
        )
      case 'sat':
        return <path d="M5 38 C 14 38, 18 14, 40 12" {...s} />
      case 'sigmoid':
        return <path d="M5 37 C 18 37, 18 11, 40 11" {...s} />
      case 'loop':
        return <path d="M22 10 C 34 12, 34 22, 24 24 C 12 26, 12 36, 22 38" {...s} />
    }
  })()
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden>
      {body}
    </svg>
  )
}
