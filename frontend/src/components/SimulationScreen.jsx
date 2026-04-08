import { useState, useRef, useEffect } from 'react'
import StepProgress from './StepProgress'

const AGENT_COLORS = ['#FF4500', '#000000', '#00C853', '#FF9100', '#FF1744', '#06b6d4', '#8b5cf6', '#84cc16']

const SENTIMENT_STYLE = {
  positive: { bg: 'var(--green-light)', color: '#2E7D32' },
  negative: { bg: 'var(--red-light)', color: '#C62828' },
  mixed: { bg: 'var(--amber-light)', color: '#E65100' },
  neutral: { bg: 'var(--gray-100)', color: 'var(--gray-600)' },
}

const SIM_STEPS = [
  { id: 'init', label: 'Initializing agents', icon: 'agent', detail: 'Preparing persona contexts' },
  { id: 'query', label: 'Running parallel queries', icon: 'response', detail: 'Agents generating responses' },
  { id: 'sentiment', label: 'Analyzing sentiment', icon: 'stats', detail: 'Classifying response tone' },
  { id: 'themes', label: 'Extracting themes', icon: 'grounding', detail: 'Identifying common topics' },
  { id: 'aggregate', label: 'Aggregating results', icon: 'aggregate', detail: 'Computing demographic breakdowns' },
]

export default function SimulationScreen({ personas, question, setQuestion, results, setResults, onComplete }) {
  const [running, setRunning] = useState(false)
  const [liveResults, setLiveResults] = useState([])
  const [error, setError] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const feedRef = useRef()
  const timerRef = useRef()

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight
    }
  }, [liveResults])

  useEffect(() => {
    if (running) {
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed(e => e + 0.1), 100)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [running])

  const runSimulation = async () => {
    if (!question.trim()) return
    setRunning(true)
    setLiveResults([])
    setResults(null)
    setError(null)

    try {
      const res = await fetch('/api/simulate/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, temperature: 1 }),
      })

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          if (line.startsWith('data:')) {
            try {
              const data = JSON.parse(line.slice(5).trim())
              if (data.persona_id && data.response) {
                setLiveResults(prev => [...prev, data])
              }
              if (data.sentiment_distribution) {
                setResults(data)
              }
            } catch {}
          }
        }
      }
    } catch (e) {
      try {
        const res = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, temperature: 1 }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || 'Simulation failed')

        for (let i = 0; i < data.results.length; i++) {
          await new Promise(r => setTimeout(r, 150))
          setLiveResults(prev => [...prev, data.results[i]])
        }
        setResults(data)
      } catch (e2) {
        setError(e2.message)
      }
    } finally {
      setRunning(false)
    }
  }

  const hasResults = liveResults.length > 0
  const progress = personas ? (liveResults.length / personas.length) * 100 : 0
  const total = personas?.length || 1
  const simActiveIndex = !running
    ? (results ? 4 : -1)
    : liveResults.length === 0 ? 0
    : liveResults.length < total ? 1
    : 2
  const simCompletedIndex = !running
    ? (results ? 4 : -1)
    : liveResults.length === 0 ? -1
    : liveResults.length < total ? 0
    : 1

  return (
    <div>
      {/* Question input */}
      <div className="animate-fade-up" style={{ maxWidth: 720, margin: '0 auto 48px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h2 style={{ fontSize: 32, fontWeight: 700, color: 'var(--black)', letterSpacing: '-0.5px', marginBottom: 8 }}>
            Run Your Survey
          </h2>
          <p style={{ fontSize: 14, color: 'var(--gray-400)' }}>
            <span style={{ color: 'var(--orange)', fontWeight: 500 }}>{personas?.length || 0}</span> persona agents ready — ask any question
          </p>
        </div>

        <div className="card" style={{ padding: 28, borderRadius: 'var(--radius-lg)' }}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--gray-500)', marginBottom: 10 }}>
              Survey Question
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., How do you feel about AI being used to make hiring decisions?"
              rows={3}
              className="input"
              style={{ resize: 'none' }}
            />
          </div>

          {/* Model badge */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            borderRadius: 'var(--radius)',
            background: 'var(--gray-50)',
            border: '1px solid var(--gray-200)',
            marginBottom: 20,
          }}>
            <span className="status-dot active" style={{ width: 6, height: 6 }} />
            <span style={{ fontSize: 11, color: 'var(--gray-500)', fontWeight: 500 }}>
              Powered by Kimi K2.5 (Moonshot AI) — reasoning-enhanced responses
            </span>
          </div>

          <button
            onClick={runSimulation}
            disabled={running || !question.trim()}
            className="btn-primary"
            style={{ width: '100%', padding: '14px 24px' }}
          >
            {running ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                <span style={{
                  width: 16, height: 16, borderRadius: '50%',
                  border: '2px solid var(--gray-300)', borderTopColor: 'var(--orange)',
                  animation: 'spin 1s linear infinite',
                }} />
                Running {personas?.length} agents in parallel...
              </span>
            ) : hasResults ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M2.985 14.652" />
                </svg>
                Re-run Simulation
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                </svg>
                Launch {personas?.length} Persona Agents
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Live Activity Feed */}
      {(running || hasResults) && (
        <div className="animate-fade-up" style={{ maxWidth: 960, margin: '0 auto' }}>
          {/* Header bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {running && (
                <div style={{ display: 'flex', gap: 2 }}>
                  {[0, 1, 2, 3].map(i => (
                    <div key={i} style={{
                      width: 2, height: 12, background: 'var(--orange)', borderRadius: 1,
                      animation: `wave 1s ease-in-out ${i * 0.15}s infinite`,
                    }} />
                  ))}
                </div>
              )}
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)' }}>Agent Responses</h3>
              <span style={{
                fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--gray-500)',
                background: 'var(--gray-100)', padding: '2px 8px', borderRadius: 4,
              }}>
                {liveResults.length}/{personas?.length}
              </span>
              {running && (
                <span style={{ fontSize: 11, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                  {elapsed.toFixed(1)}s
                </span>
              )}
            </div>
            {hasResults && !running && (
              <button onClick={onComplete} className="btn-primary">
                View Full Analysis
                <svg style={{ width: 16, height: 16, marginLeft: 4 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </button>
            )}
          </div>

          {/* Progress bar */}
          <div className="progress-bar" style={{ marginBottom: 24 }}>
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>

          {/* Simulation substeps */}
          {running && (
            <div style={{ marginBottom: 24 }}>
              <StepProgress
                steps={SIM_STEPS}
                activeIndex={simActiveIndex}
                completedIndex={simCompletedIndex}
              />
            </div>
          )}

          {/* Results feed */}
          <div ref={feedRef} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '60vh', overflowY: 'auto', paddingRight: 8 }}>
            {liveResults.map((r, i) => {
              const color = AGENT_COLORS[i % AGENT_COLORS.length]
              const sent = SENTIMENT_STYLE[r.sentiment] || SENTIMENT_STYLE.neutral
              return (
                <div
                  key={r.persona_id}
                  className="card animate-fade-up"
                  style={{ padding: 20, borderRadius: 'var(--radius-lg)', animationDelay: `${i * 50}ms` }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 'var(--radius)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--white)', fontWeight: 700, fontSize: 14, flexShrink: 0,
                      background: color,
                    }}>
                      {r.persona_name.charAt(0)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--black)' }}>{r.persona_name}</span>
                        <span style={{ fontSize: 10, color: 'var(--gray-400)' }}>{r.age_range} · {r.gender}</span>
                        <span style={{
                          marginLeft: 'auto', padding: '2px 8px', borderRadius: 4,
                          fontSize: 10, fontWeight: 500, background: sent.bg, color: sent.color,
                        }}>
                          {r.sentiment}
                        </span>
                      </div>
                      <p style={{ fontSize: 14, color: 'var(--gray-600)', lineHeight: 1.6 }}>{r.response}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                        <span style={{ fontSize: 10, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)' }}>{r.latency_ms}ms</span>
                        {r.themes?.map(t => (
                          <span key={t} className="badge badge-gray">{t}</span>
                        ))}
                        <span style={{ fontSize: 10, color: 'var(--green)', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--green)' }} />
                          synthetic · N={r.matched_count} real responses
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="animate-scale-in" style={{ maxWidth: 720, margin: '20px auto 0' }}>
          <div className="badge badge-red" style={{ padding: '8px 16px', fontSize: 13, gap: 8 }}>
            <svg style={{ width: 16, height: 16, flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            {error}
          </div>
        </div>
      )}
    </div>
  )
}
