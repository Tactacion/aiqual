import { useState, useEffect, useRef } from 'react'

export default function AnimatedStatCard({
  label,
  value,
  suffix = '',
  sub,
  icon,
  accent = '#000000',
  delay = 0,
  duration = 1200,
}) {
  const [display, setDisplay] = useState(0)
  const [visible, setVisible] = useState(false)
  const ref = useRef()
  const numericValue = typeof value === 'number' ? value : parseFloat(value) || 0
  const isNumeric = typeof value === 'number' || /^\d+(\.\d+)?$/.test(String(value))

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  useEffect(() => {
    if (!visible || !isNumeric) return

    const start = performance.now()
    const tick = (now) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(eased * numericValue))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [visible, numericValue, duration, isNumeric])

  return (
    <div
      ref={ref}
      className={`card ${visible ? 'animate-fade-up' : ''}`}
      style={{
        padding: 20,
        borderRadius: 'var(--radius-lg)',
        opacity: visible ? 1 : 0,
        transition: 'all 0.5s var(--ease-smooth)',
        animationDelay: `${delay}ms`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{
          width: 40,
          height: 40,
          borderRadius: 'var(--radius)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--gray-50)',
        }}>
          {icon}
        </div>
        <p style={{
          fontSize: 10,
          color: 'var(--gray-400)',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          fontWeight: 500,
        }}>{label}</p>
      </div>
      <p style={{
        fontSize: 24,
        fontWeight: 700,
        color: 'var(--black)',
        fontFamily: 'var(--font-mono)',
        textTransform: 'capitalize',
        fontVariantNumeric: 'tabular-nums',
      }}>
        {isNumeric ? display : value}
        {suffix && <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-400)', marginLeft: 2 }}>{suffix}</span>}
      </p>
      <p style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 4 }}>{sub}</p>
    </div>
  )
}
