import { trackFor } from './music'
import { motion } from 'framer-motion'
import { useState } from 'react'

const colors = ['#c8ff3d', '#ff815c', '#b69afa', '#75e5fa', '#ff9fc4', '#ffcf53']
const ink = '#101014'
export function Logo() {
  return (
    <div className="logo">
      <svg aria-hidden viewBox="0 0 48 40">
        <path d="M1 37 20 3h10L11 37zm15 0L32 9l15 28H36l-4-9-5 9Z" fill="currentColor" />
      </svg>
      ANTAKSHRY
    </div>
  )
}
export function Avatar({ id }: { id: number }) {
  return (
    <svg className="avatar" viewBox="0 0 60 60" aria-hidden>
      <circle cx="30" cy="30" r="30" fill={colors[id]} />
      <g transform={`rotate(${id % 2 ? -10 : 9} 30 30)`} fill={ink}>
        {id % 3 === 0 ? (
          <path d="M10 35 14 8 25 18H35L47 8 51 35Q50 52 30 52T10 35" />
        ) : id % 3 === 1 ? (
          <path d="M8 40Q10 7 32 10Q52 12 52 42L44 38 38 50 30 44 22 51 17 39Z" />
        ) : (
          <path d="M4 31 15 25 12 11 25 17 32 5 38 17 53 12 47 27 57 36 42 38 39 54 26 44 13 50 16 37Z" />
        )}
        {[23, 37].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="29" rx="6" ry={id === 4 ? 2 : 8} fill="white" />
            <circle cx={x + id - 2} cy="29" r="3" />
          </g>
        ))}
        <path
          d={id > 2 ? 'M25 40h10' : 'M25 40q5 6 10 0'}
          fill="none"
          stroke={colors[id]}
          strokeWidth="2"
        />
      </g>
    </svg>
  )
}
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
export function Cover({ id: reference }: { id: number }) {
  const id = reference % 97
  const color = colors[id % 6],
    accent = colors[(id + 2) % 6],
    style = id % 4
  return (
    <svg
      viewBox="0 0 240 240"
      className="cover"
      role="img"
      aria-label={(trackFor(reference)?.title ?? 'Record') + ' artwork'}
    >
      <rect width="240" height="240" fill={style === 0 ? ink : color} />
      {style === 0 ? (
        <>
          <circle cx="120" cy="111" r="92" fill={color} />
          {seq(15).map((i) => (
            <path
              key={i}
              d={`M0 ${144 + i * 6} Q48 ${128 + i * 4} 110 ${160 + i * 5} T240 ${133 + i * 7}`}
              stroke={ink}
              strokeWidth={i + 1}
              fill="none"
            />
          ))}
          <path
            fill={ink}
            d="M0 167 36 126 48 134 77 87 95 106 126 55 161 103 177 87 240 151V180H0Z"
          />
          <path fill={color} d="m126 55-23 58 21-22 8 7-4-16 19 12ZM77 87l-13 38 13-15 6 5Z" />
          {seq(12).map((i) => (
            <path
              key={i}
              d={`M0 ${166 + i * 6} Q60 ${134 + i * 8} 117 ${170 + i * 6} T250 ${153 + i * 8}`}
              stroke={color}
              fill="none"
              strokeWidth="2"
            />
          ))}
        </>
      ) : style === 1 ? (
        <g>
          {seq(24).map((i) => (
            <ellipse
              key={i}
              cx="120"
              cy="120"
              rx={35 + id / 2}
              ry="117"
              transform={`rotate(${i * 7.5} 120 120)`}
              fill="none"
              stroke={ink}
              strokeWidth="2"
            />
          ))}
          <circle cx="120" cy="120" r="49" fill={ink} />
          <circle cx="120" cy="120" r="20" fill={accent} />
        </g>
      ) : style === 2 ? (
        <>
          {seq(18).map((i) => (
            <circle
              key={i}
              cx={120 + i * 2}
              cy={125 + i * 2}
              r={117 - i * 6}
              fill={i % 2 ? color : ink}
            />
          ))}
          <path fill={accent} d="M70 13Q70 83 5 83Q70 83 70 153Q70 83 135 83Q70 83 70 13" />
        </>
      ) : (
        <>
          {seq(18).map((i) => (
            <path
              key={i}
              d={`M-10 ${i * 15}q80 -90 130 0t130 0`}
              stroke={ink}
              strokeWidth="10"
              fill="none"
            />
          ))}
          <circle cx="120" cy="110" r="60" fill={accent} />
        </>
      )}
      <g transform={`translate(${20 + ((id * 19) % 190)} ${24 + ((id * 9) % 70)})`}>
        <path d="M0 -16Q1 -1 15 0Q1 1 0 16Q-1 1 -15 0Q-1 -1 0 -16" fill="#fff" />
      </g>
      <text
        x="224"
        y="224"
        textAnchor="end"
        fontSize="10"
        fontFamily="monospace"
        fill={style ? 'black' : color}
      >
        ATK — {String(id + 1).padStart(3, '0')}
      </text>
    </svg>
  )
}
export function Card({ id }: { id?: number }) {
  const t = id === undefined ? null : trackFor(id)
  if (!t)
    return (
      <div className="card back">
        <div className="mandala">
          <Logo />
        </div>
      </div>
    )
  return (
    <div className="card" style={{ '--tint': colors[t.id % 6] } as React.CSSProperties}>
      <div className="cardTop">
        <span>◆ {t.genre || t.provider}</span>
        <span>{t.year || '♪'}</span>
      </div>
      <Cover id={t.id} />
      <strong>{t.title}</strong>
      <small>{t.artist}</small>
      <div className="grooves" />
    </div>
  )
}
export function Fan() {
  const [offset, set] = useState(0)
  return (
    <button
      className="fan"
      aria-label="Shuffle featured records"
      onClick={() => set((n) => (n + 1) % 36)}
    >
      <i className="disc" />
      {[1, 2, 0].map((n, i) => (
        <motion.div
          key={offset + '-' + n}
          initial={{ rotate: 0, y: 30 }}
          animate={{ rotate: [-20, 18, -5][i], y: i === 2 ? -8 : 16 }}
          transition={{ type: 'spring', stiffness: 200, damping: 17 }}
          className={'sleeve s' + i}
        >
          <Card id={offset + n} />
        </motion.div>
      ))}
      <svg className="spark" viewBox="0 0 60 60">
        <path d="M30 0Q29 29 0 30Q29 31 30 60Q31 31 60 30Q31 29 30 0" fill="currentColor" />
      </svg>
    </button>
  )
}
