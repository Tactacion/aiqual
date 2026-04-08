import { useState, useEffect } from 'react'
import StepProgress from './StepProgress'

const PERSONA_COLORS = ['#FF4500', '#000000', '#00C853', '#FF9100', '#FF1744', '#06b6d4', '#8b5cf6', '#84cc16']

const STYLE_COLORS = {
  formal: { bg: 'var(--gray-100)', color: 'var(--gray-600)' },
  casual: { bg: 'var(--green-light)', color: '#2E7D32' },
  passionate: { bg: 'var(--orange-light)', color: 'var(--orange)' },
  analytical: { bg: 'var(--amber-light)', color: '#E65100' },
  reserved: { bg: 'var(--gray-100)', color: 'var(--gray-500)' },
}

const PERSONA_STEPS = [
  { id: 'demo', label: 'Analyzing demographics', icon: 'demographic', detail: 'Detecting column types and distributions' },
  { id: 'resp', label: 'Processing responses', icon: 'response', detail: 'Extracting open-text patterns' },
  { id: 'gen', label: 'Generating personas', icon: 'persona', detail: 'Creating distinct archetypes via LLM' },
  { id: 'ground', label: 'Grounding in data', icon: 'grounding', detail: 'Matching personas to real respondents' },
  { id: 'stats', label: 'Computing statistics', icon: 'stats', detail: 'Calculating match rates and distributions' },
]

export default function PersonaScreen({ uploadData, personas, setPersonas, onNext }) {
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [numPersonas, setNumPersonas] = useState(6)
  const [genStep, setGenStep] = useState(-1)

  const demoCols = uploadData?.columns?.filter(c => c.type === 'demographic').map(c => c.name) || []
  const textCols = uploadData?.columns?.filter(c => c.type === 'open_text').map(c => c.name) || []
  const [selectedResponseCol, setSelectedResponseCol] = useState(textCols[0] || '')

  useEffect(() => {
    if (!generating) { setGenStep(-1); return }
    setGenStep(0)
    const timers = PERSONA_STEPS.map((_, i) =>
      setTimeout(() => setGenStep(i), (i + 1) * 2500)
    )
    return () => timers.forEach(clearTimeout)
  }, [generating])

  const generatePersonas = async () => {
    setGenerating(true)
    setError(null)
    try {
      const res = await fetch('/api/personas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          demographic_cols: demoCols,
          response_col: selectedResponseCol,
          num_personas: numPersonas,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to generate personas')
      setPersonas(data.personas)
    } catch (e) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div>
      {/* Config panel */}
      {!personas && (
        <div className="animate-fade-up" style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div className="badge badge-gray" style={{ marginBottom: 16, display: 'inline-flex' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
              <span>AI-Powered Extraction</span>
            </div>
            <h2 style={{
              fontSize: 32,
              fontWeight: 700,
              color: 'var(--black)',
              letterSpacing: '-0.5px',
              marginBottom: 12,
            }}>
              Generate Persona Archetypes
            </h2>
            <p style={{ fontSize: 15, color: 'var(--gray-500)', lineHeight: 1.6 }}>
              We'll analyze your {uploadData?.rows} responses and extract distinct respondent profiles
            </p>
          </div>

          <div className="card" style={{ padding: 32, borderRadius: 'var(--radius-lg)' }}>
            {/* Data summary */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: 16,
              borderRadius: 'var(--radius)',
              background: 'var(--gray-50)',
              border: '1px solid var(--gray-200)',
              marginBottom: 24,
            }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius)',
                background: 'var(--orange-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--orange)', fontFamily: 'var(--font-mono)' }}>
                  {uploadData?.rows}
                </span>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--black)' }}>Respondents loaded</p>
                <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>
                  {demoCols.length} demographic fields · {textCols.length} open-text fields
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {demoCols.slice(0, 3).map(c => (
                  <span key={c} className="badge badge-gray">{c}</span>
                ))}
                {demoCols.length > 3 && (
                  <span className="badge badge-gray">+{demoCols.length - 3}</span>
                )}
              </div>
            </div>

            {/* Response column selector */}
            {textCols.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--gray-500)', marginBottom: 8 }}>
                  Open-text response column
                </label>
                <select
                  value={selectedResponseCol}
                  onChange={(e) => setSelectedResponseCol(e.target.value)}
                  className="input"
                >
                  {textCols.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}

            {/* Persona count */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--gray-500)' }}>
                  Number of personas
                </label>
                <span style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--orange)',
                  background: 'var(--orange-light)',
                  padding: '2px 10px',
                  borderRadius: 'var(--radius)',
                  fontFamily: 'var(--font-mono)',
                }}>
                  {numPersonas}
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={10}
                value={numPersonas}
                onChange={(e) => setNumPersonas(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--gray-400)', marginTop: 8 }}>
                <span>3 focused</span>
                <span>10 diverse</span>
              </div>
            </div>

            <button
              onClick={generatePersonas}
              disabled={generating}
              className="btn-primary"
              style={{ width: '100%', padding: '14px 24px' }}
            >
              {generating ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                  <span style={{
                    width: 16, height: 16, borderRadius: '50%',
                    border: '2px solid var(--gray-300)', borderTopColor: 'var(--orange)',
                    animation: 'spin 1s linear infinite',
                  }} />
                  Analyzing respondent patterns...
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                  </svg>
                  Extract {numPersonas} Persona Archetypes
                </span>
              )}
            </button>

            {generating && (
              <div style={{ marginTop: 20 }}>
                <StepProgress
                  steps={PERSONA_STEPS}
                  activeIndex={genStep}
                  completedIndex={genStep - 1}
                />
              </div>
            )}

            {error && (
              <div className="animate-scale-in" style={{ marginTop: 16 }}>
                <div className="badge badge-red" style={{ padding: '8px 16px', fontSize: 13, gap: 8 }}>
                  <svg style={{ width: 16, height: 16, flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  {error}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persona cards */}
      {personas && (
        <>
          <div className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 700, color: 'var(--black)', letterSpacing: '-0.5px' }}>
                {personas.length} Persona Archetypes
              </h2>
              <p style={{ fontSize: 14, color: 'var(--gray-400)', marginTop: 6 }}>
                Extracted from {uploadData?.rows} real responses — review and proceed
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={() => setPersonas(null)}
                className="btn-secondary"
              >
                Regenerate
              </button>
              <button onClick={onNext} className="btn-primary">
                Run Simulation
                <svg style={{ width: 16, height: 16, marginLeft: 4 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {personas.map((p, i) => {
              const color = PERSONA_COLORS[i % PERSONA_COLORS.length]
              const style = STYLE_COLORS[p.communication_style] || STYLE_COLORS.casual
              return (
                <div
                  key={p.id}
                  className={`card animate-fade-up stagger-${Math.min(i + 1, 8)}`}
                  style={{
                    padding: 24,
                    borderRadius: 'var(--radius-lg)',
                    transition: 'all 0.5s var(--ease-smooth)',
                  }}
                >
                  {/* Avatar + Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 16 }}>
                    <div style={{ position: 'relative' }}>
                      <div style={{
                        width: 48,
                        height: 48,
                        borderRadius: 'var(--radius)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--white)',
                        fontWeight: 700,
                        fontSize: 16,
                        background: color,
                      }}>
                        {p.name.charAt(0)}
                      </div>
                      <div style={{
                        position: 'absolute', bottom: -2, right: -2,
                        width: 12, height: 12, borderRadius: '50%',
                        background: 'var(--green)', border: '2px solid var(--white)',
                      }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name}
                      </h3>
                      <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>{p.age_range} · {p.gender}</p>
                      <p style={{ fontSize: 10, color: 'var(--gray-400)' }}>{p.education} · {p.income_bracket}</p>
                    </div>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: 4,
                      fontSize: 10,
                      fontWeight: 500,
                      background: style.bg,
                      color: style.color,
                    }}>
                      {p.communication_style}
                    </span>
                  </div>

                  {/* Personality */}
                  <p style={{ fontSize: 12, color: 'var(--gray-500)', lineHeight: 1.5, marginBottom: 16 }}>
                    {p.personality_summary}
                  </p>

                  {/* Values */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                    {(p.values || []).map(v => (
                      <span key={v} className="badge badge-gray">{v}</span>
                    ))}
                  </div>

                  {/* Grounding badge */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    paddingTop: 16,
                    borderTop: '1px solid var(--gray-200)',
                  }}>
                    <span className="status-dot active" style={{ width: 6, height: 6 }} />
                    <span style={{ fontSize: 10, color: 'var(--gray-500)' }}>
                      Grounded in <span style={{ color: 'var(--green)', fontWeight: 500 }}>N={p.matched_count}</span> real responses
                    </span>
                  </div>

                  {/* Sample responses */}
                  {p.sample_real_responses?.length > 0 && (
                    <details style={{ marginTop: 12 }}>
                      <summary style={{
                        fontSize: 10,
                        color: 'var(--orange)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}>
                        <svg style={{ width: 12, height: 12 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                        </svg>
                        View {p.sample_real_responses.length} real response samples
                      </summary>
                      <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {p.sample_real_responses.map((r, j) => (
                          <p key={j} style={{
                            fontSize: 10,
                            color: 'var(--gray-500)',
                            fontStyle: 'italic',
                            paddingLeft: 12,
                            borderLeft: '2px solid var(--gray-200)',
                          }}>
                            "{typeof r === 'string' ? r : JSON.stringify(r)}"
                          </p>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
