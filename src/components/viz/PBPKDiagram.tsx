import Chart from './Chart'
import type { PbpkOrgan } from '../../lib/pk'
import { PBPK_ORGANS } from '../../lib/pk'

/** Shared organ tints — green family, with fat in gold to spotlight the reservoir. */
export const PBPK_COLORS: Record<PbpkOrgan | 'blood', string> = {
  blood: '#2FB865',
  liver: '#4EF07A',
  kidney: '#7CE0B0',
  gut: '#B6F09A',
  muscle: '#2FA894',
  bone: '#8CE6A0',
  fat: '#B5842E',
}

const LEFT: PbpkOrgan[] = ['liver', 'kidney', 'gut']
const RIGHT: PbpkOrgan[] = ['muscle', 'bone', 'fat']

/**
 * Compact perfusion schematic: a central blood spine with the six organs
 * branching off (pipe width ∝ blood flow, box fill ∝ current tissue exposure).
 * The dose-entry marker sits on blood for IV, on the gut for oral — where the
 * portal vessel (gut → liver first-pass) lights up.
 */
export default function PBPKDiagram({
  mode,
  fill,
}: {
  mode: 'iv' | 'oral'
  /** 0..1 tint per organ (relative tissue exposure) */
  fill: Record<PbpkOrgan, number>
}) {
  return (
    <Chart ariaLabel="PBPK organ schematic: blood spine with six organs plumbed by blood flow">
      {(W, H) => {
        const midX = W / 2
        const pad = 12
        const boxW = Math.min(118, W * 0.29)
        const boxH = Math.min(30, (H - 2 * pad) / 3 - 8)
        const rowY = [H * 0.22, H * 0.5, H * 0.78]
        const leftX = pad
        const rightX = W - pad - boxW
        const spineW = 22
        const spineTop = pad + 4
        const spineBot = H - pad - 4
        const spineMid = (spineTop + spineBot) / 2

        const pipeW = (o: PbpkOrgan) => 2 + 7 * Math.sqrt(PBPK_ORGANS[o].Q / 90)

        const box = (o: PbpkOrgan, x: number, y: number, side: 'l' | 'r') => {
          const col = PBPK_COLORS[o]
          const cy = y
          const boxTop = cy - boxH / 2
          const innerX = side === 'l' ? x + boxW : x
          const spineX = side === 'l' ? midX - spineW / 2 : midX + spineW / 2
          const portalHot = mode === 'oral' && (o === 'gut' || o === 'liver')
          return (
            <g key={o}>
              {/* pipe to spine */}
              <line
                x1={innerX}
                y1={cy}
                x2={spineX}
                y2={cy}
                stroke={col}
                strokeOpacity={0.5}
                strokeWidth={pipeW(o)}
                strokeLinecap="round"
              />
              {/* organ box */}
              <rect
                x={x}
                y={boxTop}
                width={boxW}
                height={boxH}
                rx={9}
                fill={col}
                fillOpacity={0.14 + 0.62 * Math.max(0, Math.min(1, fill[o]))}
                stroke={col}
                strokeWidth={portalHot ? 2.2 : 1.3}
              />
              <text
                x={x + boxW / 2}
                y={cy + 4}
                textAnchor="middle"
                fill="#0A0A0C"
                style={{ fontSize: 12, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}
              >
                {o}
              </text>
            </g>
          )
        }

        // portal vessel (gut → liver) on the left, lit in oral mode
        const portalX = leftX + boxW + 14
        const portal = (
          <path
            d={`M ${leftX + boxW} ${rowY[2]} L ${portalX} ${rowY[2]} L ${portalX} ${rowY[0]} L ${leftX + boxW} ${rowY[0]}`}
            fill="none"
            stroke={PBPK_COLORS.liver}
            strokeWidth={mode === 'oral' ? 3.4 : 0}
            strokeOpacity={0.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )

        return (
          <g>
            {/* pipes + organ boxes render first, so the spine sits cleanly on top of them */}
            {mode === 'oral' && portal}
            {LEFT.map((o, i) => box(o, leftX, rowY[i], 'l'))}
            {RIGHT.map((o, i) => box(o, rightX, rowY[i], 'r'))}

            {/* blood spine — drawn over the pipes so nothing crosses the label */}
            <rect
              x={midX - spineW / 2}
              y={spineTop}
              width={spineW}
              height={spineBot - spineTop}
              rx={spineW / 2}
              fill={PBPK_COLORS.blood}
              fillOpacity={0.95}
            />
            <text
              x={midX}
              y={spineMid}
              textAnchor="middle"
              fill="#0A0A0C"
              transform={`rotate(-90 ${midX} ${spineMid})`}
              style={{ fontSize: 12, fontWeight: 800, fontFamily: '"Figtree", sans-serif', letterSpacing: 3 }}
            >
              BLOOD
            </text>

            {/* dose-entry marker */}
            {mode === 'iv' ? (
              <g>
                <line x1={midX} y1={spineTop - 12} x2={midX} y2={spineTop + 2} stroke="#E6F5EC" strokeWidth={2.4} strokeLinecap="round" />
                <path d={`M ${midX - 4} ${spineTop - 3} L ${midX + 4} ${spineTop - 3} L ${midX} ${spineTop + 4} Z`} fill="#E6F5EC" />
                <rect x={midX - 16} y={spineTop - 28} width={32} height={16} rx={8} fill="#E6F5EC" />
                <text x={midX} y={spineTop - 16} textAnchor="middle" fill="#0A0A0C" style={{ fontSize: 10, fontWeight: 800, fontFamily: '"Figtree", sans-serif' }}>IV</text>
              </g>
            ) : (
              <g>
                {/* PO pill pointing into the gut box */}
                <rect x={leftX + boxW / 2 - 16} y={rowY[2] + boxH / 2 + 4} width={32} height={16} rx={8} fill="#E6F5EC" />
                <text x={leftX + boxW / 2} y={rowY[2] + boxH / 2 + 16} textAnchor="middle" fill="#0A0A0C" style={{ fontSize: 10, fontWeight: 800, fontFamily: '"Figtree", sans-serif' }}>PO</text>
                <text x={portalX + 6} y={(rowY[0] + rowY[2]) / 2 + 3} fill={PBPK_COLORS.liver} style={{ fontSize: 10, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>first pass</text>
              </g>
            )}
          </g>
        )
      }}
    </Chart>
  )
}
