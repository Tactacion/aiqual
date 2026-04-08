import { useState, useEffect, useRef } from 'react'

const TOOL_ICONS = {
  insight: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6" />
    </svg>
  ),
  panorama: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
    </svg>
  ),
  interview: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
    </svg>
  ),
  stats: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  ),
}

function getToolIcon(text = '') {
  const t = text.toLowerCase()
  if (t.includes('insight') || t.includes('deep analysis') || t.includes('forging')) return TOOL_ICONS.insight
  if (t.includes('panorama') || t.includes('overview') || t.includes('broad') || t.includes('scanning')) return TOOL_ICONS.panorama
  if (t.includes('interview') || t.includes('re-query') || t.includes('persona') || t.includes('probing')) return TOOL_ICONS.interview
  if (t.includes('statistic') || t.includes('breakdown') || t.includes('comput') || t.includes('analyz')) return TOOL_ICONS.stats
  return null
}

export default function ReportScreen({ results, question, onNext }) {
  const [report, setReport] = useState(null)
  const [workflowSteps, setWorkflowSteps] = useState([])
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const stepsRef = useRef()

  useEffect(() => {
    if (stepsRef.current) {
      stepsRef.current.scrollTop = stepsRef.current.scrollHeight
    }
  }, [workflowSteps])

  const generateReport = async () => {
    setGenerating(true)
    setWorkflowSteps([])
    setReport(null)
    setError(null)

    try {
      const res = await fetch('/api/report/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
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
              if (data.sections) {
                setReport(data)
              }
            } catch {}
          }
          if (line.startsWith('event:')) {
            const eventType = line.slice(6).trim()
            const nextDataLine = lines.find((l, idx) => idx > lines.indexOf(line) && l.startsWith('data:'))
            if (nextDataLine) {
              try {
                const data = JSON.parse(nextDataLine.slice(5).trim())
                if (eventType === 'workflow_step') {
                  setWorkflowSteps(prev => {
                    const existing = prev.findIndex(s => s.step === data.step)
                    if (existing >= 0) {
                      const updated = [...prev]
                      updated[existing] = data
                      return updated
                    }
                    return [...prev, data]
                  })
                }
                if (eventType === 'complete' && data.sections) {
                  setReport(data)
                }
              } catch {}
            }
          }
        }
      }
    } catch (e) {
      try {
        const res = await fetch('/api/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || 'Report generation failed')
        setReport(data)
      } catch (e2) {
        setError(e2.message)
      }
    } finally {
      setGenerating(false)
    }
  }

  useEffect(() => {
    if (!report && !generating) {
      generateReport()
    }
  }, [])

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <div className="badge badge-gray" style={{ marginBottom: 12, display: 'inline-flex' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
            <span>AI-Generated Report</span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, color: 'var(--black)', letterSpacing: '-0.5px', marginBottom: 6 }}>
            Analysis Report
          </h2>
          <p style={{ fontSize: 14, color: 'var(--gray-400)' }}>
            AI-generated insights from {results?.total_agents || 0} agent responses
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={generateReport}
            disabled={generating}
            className="btn-secondary"
            style={{ opacity: generating ? 0.5 : 1 }}
          >
            <svg style={{ width: 16, height: 16, animation: generating ? 'spin 1s linear infinite' : 'none' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M2.985 14.652" />
            </svg>
            {generating ? 'Generating...' : 'Regenerate'}
          </button>
          <button onClick={onNext} className="btn-primary">
            Deep Interaction
            <svg style={{ width: 16, height: 16, marginLeft: 4 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Split Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 24 }}>
        {/* Report Content (Left) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {report?.sections?.map((section, i) => (
            <div
              key={i}
              className="card animate-fade-up"
              style={{ padding: 24, borderRadius: 'var(--radius-lg)', animationDelay: `${i * 100}ms` }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--black)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{
                  width: 28, height: 28, borderRadius: 'var(--radius)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700, flexShrink: 0,
                  background: 'var(--orange-light)', color: 'var(--orange)',
                  fontFamily: 'var(--font-mono)',
                }}>
                  {i + 1}
                </span>
                {section.title}
              </h3>
              <div style={{ fontSize: 14, color: 'var(--gray-600)', lineHeight: 1.7, whiteSpace: 'pre-wrap', paddingLeft: 40 }}>
                {section.content}
              </div>
            </div>
          ))}

          {!report && !generating && !error && (
            <div className="card" style={{ padding: 64, textAlign: 'center', borderRadius: 'var(--radius-lg)' }}>
              <div style={{
                width: 56, height: 56, borderRadius: 'var(--radius-xl)',
                background: 'var(--gray-50)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
              </div>
              <p style={{ fontSize: 14, color: 'var(--gray-400)' }}>Click "Regenerate" to create your analysis report</p>
            </div>
          )}

          {generating && !report && (
            <div className="card" style={{ padding: 64, textAlign: 'center', borderRadius: 'var(--radius-lg)' }}>
              <div style={{
                width: 56, height: 56, borderRadius: 'var(--radius-xl)',
                background: 'var(--orange-light)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
              }}>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%',
                  border: '2px solid var(--gray-200)', borderTopColor: 'var(--orange)',
                  animation: 'spin 1s linear infinite',
                  display: 'block',
                }} />
              </div>
              <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--black)' }}>Generating report sections...</p>
              <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 4 }}>AI agents are analyzing survey responses</p>
            </div>
          )}
        </div>

        {/* Agent Workflow Timeline (Right) */}
        <div>
          <div className="card-strong" style={{ padding: 20, borderRadius: 'var(--radius-lg)', position: 'sticky', top: 84 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              {generating && (
                <div style={{ display: 'flex', gap: 2 }}>
                  {[0, 1, 2, 3].map(i => (
                    <div key={i} style={{
                      width: 2, height: 12, background: 'var(--orange)', borderRadius: 1,
                      animation: `wave 1s ease-in-out ${i * 0.15}s infinite`,
                    }} />
                  ))}
                </div>
              )}
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)' }}>Agent Workflow</h3>
              {generating && (
                <span className="badge badge-orange" style={{ marginLeft: 'auto' }}>in progress</span>
              )}
            </div>

            <div ref={stepsRef} style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: '65vh', overflowY: 'auto', paddingRight: 4 }}>
              {workflowSteps.map((step, i) => (
                <div key={step.step} className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, animationDelay: `${i * 50}ms` }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 'var(--radius)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, transition: 'all 0.5s var(--ease-smooth)',
                      background: step.status === 'complete' ? 'var(--green-light)' : step.status === 'running' ? 'var(--orange-light)' : 'var(--gray-50)',
                      color: step.status === 'complete' ? 'var(--green)' : step.status === 'running' ? 'var(--orange)' : 'var(--gray-400)',
                    }}>
                      {step.status === 'complete' ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      ) : step.status === 'running' ? (
                        <span style={{
                          width: 14, height: 14, borderRadius: '50%',
                          border: '2px solid var(--gray-200)', borderTopColor: 'var(--orange)',
                          animation: 'spin 1s linear infinite', display: 'block',
                        }} />
                      ) : (
                        getToolIcon(`${step.label} ${step.detail}`) || <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--gray-400)' }}>{i + 1}</span>
                      )}
                    </div>
                    {i < workflowSteps.length - 1 && (
                      <div style={{
                        width: 1, height: 32, transition: 'background 0.5s',
                        background: step.status === 'complete' ? 'var(--green)' : 'var(--gray-200)',
                      }} />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, paddingBottom: 8, paddingTop: 6 }}>
                    <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--black)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {step.label}
                    </p>
                    <p style={{ fontSize: 10, color: 'var(--gray-400)', marginTop: 2, lineHeight: 1.4 }}>{step.detail}</p>
                  </div>
                </div>
              ))}

              {workflowSteps.length === 0 && !generating && (
                <div style={{ textAlign: 'center', padding: '48px 0' }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 'var(--radius)',
                    background: 'var(--gray-50)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 12px',
                  }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
                    </svg>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--gray-400)' }}>Workflow steps appear here during generation</p>
                </div>
              )}

              {workflowSteps.length === 0 && generating && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 0' }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: '50%',
                    border: '2px solid var(--gray-200)', borderTopColor: 'var(--orange)',
                    animation: 'spin 1s linear infinite', display: 'block', marginBottom: 12,
                  }} />
                  <p style={{ fontSize: 12, color: 'var(--gray-400)' }}>Initializing workflow...</p>
                </div>
              )}
            </div>

            {/* Report metadata */}
            {report?.metadata && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--gray-200)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="status-dot active" style={{ width: 6, height: 6 }} />
                  <span style={{ fontSize: 10, color: 'var(--gray-400)' }}>
                    Report based on <span style={{ color: 'var(--green)', fontWeight: 500 }}>{report.metadata.total_agents}</span> synthetic agents
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
