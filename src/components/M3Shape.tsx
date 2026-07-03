import { useMemo } from 'react'

export type ShapeId =
  | 'sunny'
  | 'verySunny'
  | 'cookie6'
  | 'cookie9'
  | 'cookie12'
  | 'flower'
  | 'puffy'
  | 'boom'
  | 'softBoom'
  | 'gem'
  | 'clover4'
  | 'clover8'
  | 'burst'
  | 'scallop'
  | 'quarter'
  | 'arch'
  | 'semicircle'
  | 'fan'
  | 'pixelTriangle'
  | 'pill'

/** Smooth closed path from a polar radius function, sampled densely for crisp cusps. */
function polarPath(r: (theta: number) => number, size: number, samples = 240): string {
  const c = size / 2
  const pts: string[] = []
  for (let i = 0; i <= samples; i++) {
    const t = (2 * Math.PI * i) / samples
    const rad = r(t)
    pts.push(`${(c + rad * Math.cos(t)).toFixed(2)} ${(c + rad * Math.sin(t)).toFixed(2)}`)
  }
  return 'M ' + pts.map((p, i) => (i ? 'L ' : '') + p).join(' ') + ' Z'
}

/** Regular polygon path. */
function polygon(n: number, size: number, rot = 0): string {
  const c = size / 2
  const R = size / 2
  const pts: string[] = []
  for (let i = 0; i < n; i++) {
    const t = rot + (2 * Math.PI * i) / n
    pts.push(`${(c + R * Math.cos(t)).toFixed(2)} ${(c + R * Math.sin(t)).toFixed(2)}`)
  }
  return 'M ' + pts.map((p, i) => (i ? 'L ' : '') + p).join(' ') + ' Z'
}

const pow = Math.pow
const cos = Math.cos
const sin = Math.sin
const bump = (t: number, n: number) => 0.5 + 0.5 * cos(n * t) // 0..1, peaks every 2π/n

/**
 * Flat M3-expressive decorative shapes — the shape vocabulary of
 * m3.material.io/styles/shape. Purely decorative.
 */
export default function M3Shape({
  shape,
  size = 64,
  color,
  rotate = 0,
  opacity = 1,
  style,
}: {
  shape: ShapeId
  size?: number
  color: string
  rotate?: number
  opacity?: number
  style?: React.CSSProperties
}) {
  const d = useMemo(() => {
    const R = size / 2
    switch (shape) {
      case 'sunny':
        return polarPath((t) => R * (0.72 + 0.28 * pow(bump(t, 8), 3)), size)
      case 'verySunny':
        return polarPath((t) => R * (0.74 + 0.26 * pow(bump(t, 12), 3)), size)
      case 'cookie6':
        return polarPath((t) => R * (0.86 + 0.14 * cos(6 * t)), size)
      case 'cookie9':
        return polarPath((t) => R * (0.88 + 0.12 * cos(9 * t)), size)
      case 'cookie12':
        return polarPath((t) => R * (0.9 + 0.1 * cos(12 * t)), size)
      case 'flower':
        return polarPath((t) => R * (0.5 + 0.5 * pow(Math.abs(cos(3 * t)), 0.55)), size)
      case 'puffy': {
        const p = 2.9
        return polarPath((t) => {
          const base = R / pow(pow(Math.abs(cos(t)), p) + pow(Math.abs(sin(t)), p), 1 / p)
          return base * (0.96 + 0.06 * cos(4 * t))
        }, size)
      }
      case 'boom':
        return polarPath((t) => R * (0.48 + 0.52 * pow(bump(t, 10), 5)), size)
      case 'softBoom':
        return polarPath((t) => R * (0.62 + 0.38 * pow(bump(t, 10), 2)), size)
      case 'clover4':
        return polarPath((t) => R * (0.78 + 0.22 * cos(4 * t)), size)
      case 'clover8':
        return polarPath((t) => R * (0.84 + 0.16 * cos(8 * t)), size)
      case 'burst':
        return polarPath((t) => R * (0.42 + 0.58 * pow(bump(t, 4), 2)), size)
      case 'scallop':
        return polarPath((t) => R * (0.8 + 0.2 * cos(6 * t)), size)
      case 'gem':
        return polygon(8, size, -Math.PI / 8)
      case 'pixelTriangle':
        return polygon(3, size, -Math.PI / 2)
      case 'quarter':
        return `M 0 ${size} L 0 0 A ${size} ${size} 0 0 1 ${size} ${size} Z`
      case 'arch':
        return `M 0 ${size} L 0 ${size * 0.45} A ${size / 2} ${size * 0.45} 0 0 1 ${size} ${size * 0.45} L ${size} ${size} Z`
      case 'semicircle':
        return `M 0 ${size / 2} A ${size / 2} ${size / 2} 0 0 1 ${size} ${size / 2} Z`
      case 'fan':
        return `M ${size / 2} ${size} L ${size / 2} 0 A ${size / 2} ${size / 2} 0 0 1 ${size} ${size / 2} Z`
      case 'pill':
        return ''
    }
  }, [shape, size])

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined, display: 'block', ...style }}
    >
      {shape === 'pill' ? (
        <rect x={0} y={size / 4} width={size} height={size / 2} rx={size / 4} fill={color} opacity={opacity} />
      ) : (
        <path d={d} fill={color} opacity={opacity} />
      )}
    </svg>
  )
}
