import { useState, useRef, useEffect } from 'react'

const AGENT_COLORS = ['#FF4500', '#000000', '#00C853', '#FF9100', '#FF1744', '#06b6d4', '#8b5cf6', '#84cc16']

const SENTIMENT_STYLE = {
  positive: { bg: 'var(--green-light)', color: '#2E7D32' },
  negative: { bg: 'var(--red-light)', color: '#C62828' },
  mixed: { bg: 'var(--amber-light)', color: '#E65100' },
  neutral: { bg: 'var(--gray-100)', color: 'var(--gray-600)' },
}

export default function InteractionScreen({ personas, question }) {
  const [selectedPersona, setSelectedPersona] = useState(null)
  const [chatHistory, setChatHistory] = useState({})
  const [inputMsg, setInputMsg] = useState('')
  const [sending, setSending] = useState(false)
  const [followUpQ, setFollowUpQ] = useState('')
  const [followUpResults, setFollowUpResults] = useState(null)
  const [selectedForSurvey, setSelectedForSurvey] = useState([])
  const [runningFollowUp, setRunningFollowUp] = useState(false)
  const chatRef = useRef()

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight
    }
  }, [chatHistory, selectedPersona])

  const sendMessage = async () => {
    if (!inputMsg.trim() || !selectedPersona || sending) return
    setSending(true)

    const pid = selectedPersona.id
    const userMsg = { role: 'user', content: inputMsg }

    setChatHistory(prev => ({
      ...prev,
      [pid]: [...(prev[pid] || []), userMsg],
    }))
    setInputMsg('')

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona_id: pid,
          message: inputMsg,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Chat failed')

      const assistantMsg = {
        role: 'assistant',
        content: data.response,
        sentiment: data.sentiment,
        latency_ms: data.latency_ms,
      }
      setChatHistory(prev => ({
        ...prev,
        [pid]: [...(prev[pid] || []), assistantMsg],
      }))
    } catch (e) {
      setChatHistory(prev => ({
        ...prev,
        [pid]: [...(prev[pid] || []), { role: 'error', content: e.message }],
      }))
    } finally {
      setSending(false)
    }
  }

  const runFollowUpSurvey = async () => {
    if (!followUpQ.trim()) return
    setRunningFollowUp(true)
    setFollowUpResults(null)

    try {
      const res = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: followUpQ,
          persona_ids: selectedForSurvey.length > 0 ? selectedForSurvey : [],
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Follow-up failed')
      setFollowUpResults(data)
    } catch (e) {
      setFollowUpResults({ error: e.message })
    } finally {
      setRunningFollowUp(false)
    }
  }

  const toggleSurveySelect = (pid) => {
    setSelectedForSurvey(prev =>
      prev.includes(pid) ? prev.filter(id => id !== pid) : [...prev, pid]
    )
  }

  const currentChat = selectedPersona ? (chatHistory[selectedPersona.id] || []) : []
  const selectedIdx = selectedPersona ? personas?.indexOf(selectedPersona) : -1
  const selectedColor = selectedIdx >= 0 ? AGENT_COLORS[selectedIdx % AGENT_COLORS.length] : '#FF4500'

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-up" style={{ marginBottom: 32 }}>
        <div className="badge badge-gray" style={{ marginBottom: 12, display: 'inline-flex' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
          </svg>
          <span>Deep Interaction Mode</span>
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: 'var(--black)', letterSpacing: '-0.5px', marginBottom: 6 }}>
          Deep Interaction
        </h2>
        <p style={{ fontSize: 14, color: 'var(--gray-400)' }}>
          Chat with individual agents or send follow-up surveys to selected personas
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr 280px', gap: 20 }}>
        {/* Persona Sidebar */}
        <div className="animate-fade-up stagger-1">
          <h3 style={{ fontSize: 11, fontWeight: 500, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12, paddingLeft: 4 }}>
            Agents
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {personas?.map((p, i) => {
              const color = AGENT_COLORS[i % AGENT_COLORS.length]
              const isSelected = selectedPersona?.id === p.id
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPersona(p)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 12,
                    borderRadius: 'var(--radius)',
                    textAlign: 'left',
                    border: isSelected ? '1px solid var(--gray-200)' : '1px solid transparent',
                    background: isSelected ? 'var(--white)' : 'transparent',
                    boxShadow: isSelected ? 'var(--shadow-sm)' : 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s var(--ease-smooth)',
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 'var(--radius)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--white)', fontWeight: 700, fontSize: 12, flexShrink: 0,
                      background: color,
                    }}>
                      {p.name.charAt(0)}
                    </div>
                    <div style={{
                      position: 'absolute', bottom: -2, right: -2,
                      width: 10, height: 10, borderRadius: '50%',
                      background: 'var(--green)', border: '2px solid var(--white)',
                    }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--black)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                    <p style={{ fontSize: 10, color: 'var(--gray-400)' }}>{p.age_range} · {p.gender}</p>
                  </div>
                  {(chatHistory[p.id]?.length || 0) > 0 && (
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4,
                      background: 'var(--orange-light)', color: 'var(--orange)',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {Math.floor((chatHistory[p.id]?.length || 0) / 2)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Follow-Up Survey Section */}
          <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--gray-200)' }}>
            <h3 style={{ fontSize: 11, fontWeight: 500, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12, paddingLeft: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
              </svg>
              Follow-Up Survey
            </h3>
            <textarea
              value={followUpQ}
              onChange={(e) => setFollowUpQ(e.target.value)}
              placeholder="Ask a follow-up question..."
              rows={3}
              className="input"
              style={{ resize: 'none', fontSize: 12 }}
            />

            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {personas?.map((p, i) => {
                const color = AGENT_COLORS[i % AGENT_COLORS.length]
                const checked = selectedForSurvey.includes(p.id)
                return (
                  <label
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 11,
                      cursor: 'pointer',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius)',
                      color: checked ? 'var(--black)' : 'var(--gray-400)',
                      background: checked ? 'var(--gray-50)' : 'transparent',
                      transition: 'all 0.2s',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSurveySelect(p.id)}
                      style={{ accentColor: 'var(--orange)' }}
                    />
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
                    {p.name}
                  </label>
                )
              })}
            </div>

            <button
              onClick={runFollowUpSurvey}
              disabled={runningFollowUp || !followUpQ.trim()}
              className="btn-primary"
              style={{ width: '100%', marginTop: 12, padding: '10px 16px', fontSize: 12 }}
            >
              {runningFollowUp ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <span style={{
                    width: 12, height: 12, borderRadius: '50%',
                    border: '2px solid var(--gray-300)', borderTopColor: 'var(--orange)',
                    animation: 'spin 1s linear infinite',
                  }} />
                  Running...
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                  </svg>
                  Survey {selectedForSurvey.length || personas?.length || 0} agents
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Chat Panel (Center) */}
        <div className="animate-fade-up stagger-2" style={{ display: 'flex', flexDirection: 'column' }}>
          {selectedPersona ? (
            <div className="card" style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {/* Chat header */}
              <div style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--gray-200)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}>
                <div style={{ position: 'relative' }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 'var(--radius)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--white)', fontWeight: 700, fontSize: 14,
                    background: selectedColor,
                  }}>
                    {selectedPersona.name.charAt(0)}
                  </div>
                  <div style={{
                    position: 'absolute', bottom: -2, right: -2,
                    width: 10, height: 10, borderRadius: '50%',
                    background: 'var(--green)', border: '2px solid var(--white)',
                  }} />
                </div>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)' }}>{selectedPersona.name}</p>
                  <p style={{ fontSize: 10, color: 'var(--gray-400)' }}>
                    {selectedPersona.age_range} · {selectedPersona.gender} · {selectedPersona.communication_style}
                  </p>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="status-dot active" style={{ width: 6, height: 6 }} />
                  <span style={{ fontSize: 10, color: 'var(--green)' }}>synthetic agent online</span>
                </div>
              </div>

              {/* Messages */}
              <div
                ref={chatRef}
                style={{
                  flex: 1,
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  overflowY: 'auto',
                  minHeight: 400,
                  maxHeight: '60vh',
                  background: 'var(--gray-50)',
                }}
              >
                {currentChat.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '80px 0' }}>
                    <div style={{
                      width: 64, height: 64, borderRadius: 'var(--radius-xl)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--white)', fontSize: 20, fontWeight: 700,
                      background: selectedColor, margin: '0 auto 16px',
                    }}>
                      {selectedPersona.name.charAt(0)}
                    </div>
                    <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-500)' }}>Start a conversation with {selectedPersona.name}</p>
                    <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 6 }}>Ask about their views, opinions, or experiences</p>
                  </div>
                )}
                {currentChat.map((msg, i) => (
                  <div key={i} className="animate-fade-up" style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                    <div style={{
                      maxWidth: '80%',
                      borderRadius: 'var(--radius-lg)',
                      padding: '12px 16px',
                      ...(msg.role === 'user'
                        ? { background: 'var(--black)', color: 'var(--white)', borderBottomRightRadius: 4 }
                        : msg.role === 'error'
                          ? { background: 'var(--red-light)', color: '#C62828', border: '1px solid rgba(255,23,68,0.15)', borderBottomLeftRadius: 4 }
                          : { background: 'var(--white)', border: '1px solid var(--gray-200)', color: 'var(--gray-600)', borderBottomLeftRadius: 4 }
                      ),
                    }}>
                      <p style={{ fontSize: 14, lineHeight: 1.6 }}>{msg.content}</p>
                      {msg.sentiment && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--gray-200)' }}>
                          {(() => {
                            const s = SENTIMENT_STYLE[msg.sentiment] || SENTIMENT_STYLE.neutral
                            return (
                              <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 500, background: s.bg, color: s.color }}>
                                {msg.sentiment}
                              </span>
                            )
                          })()}
                          {msg.latency_ms && (
                            <span style={{ fontSize: 10, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)' }}>{msg.latency_ms}ms</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="animate-fade-up" style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <div style={{
                      background: 'var(--white)', border: '1px solid var(--gray-200)',
                      borderRadius: 'var(--radius-lg)', borderBottomLeftRadius: 4,
                      padding: '14px 20px',
                    }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {[0, 1, 2].map(i => (
                          <span
                            key={i}
                            style={{
                              width: 8, height: 8, borderRadius: '50%',
                              background: selectedColor, opacity: 0.6,
                              animation: `typing-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <div style={{ padding: '14px 16px', borderTop: '1px solid var(--gray-200)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input
                    type="text"
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder={`Message ${selectedPersona.name}...`}
                    className="input"
                    style={{ flex: 1 }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={sending || !inputMsg.trim()}
                    className="btn-primary"
                    style={{ padding: 10, borderRadius: 'var(--radius)' }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{
              borderRadius: 'var(--radius-lg)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              minHeight: 500,
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 'var(--radius-xl)',
                  background: 'var(--gray-50)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 16px',
                }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
                  </svg>
                </div>
                <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-500)' }}>Select an agent to start chatting</p>
                <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 6 }}>Or use the follow-up survey panel on the left</p>
              </div>
            </div>
          )}
        </div>

        {/* Follow-Up Results (Right) */}
        <div className="animate-fade-up stagger-3">
          <div className="card-strong" style={{ padding: 20, borderRadius: 'var(--radius-lg)', position: 'sticky', top: 84 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
              </svg>
              Follow-Up Results
            </h3>

            {followUpResults?.error && (
              <div className="badge badge-red" style={{ padding: '8px 12px', fontSize: 12, gap: 6, marginBottom: 12 }}>
                <svg style={{ width: 14, height: 14, flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                {followUpResults.error}
              </div>
            )}

            {followUpResults?.results ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '60vh', overflowY: 'auto', paddingRight: 4 }}>
                {followUpResults.sentiment_distribution && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    {Object.entries(followUpResults.sentiment_distribution)
                      .filter(([_, v]) => v > 0)
                      .map(([k, v]) => {
                        const s = SENTIMENT_STYLE[k] || SENTIMENT_STYLE.neutral
                        return (
                          <span key={k} style={{ padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 500, background: s.bg, color: s.color }}>
                            {k}: {v}
                          </span>
                        )
                      })}
                  </div>
                )}

                {followUpResults.results.map((r, i) => {
                  const color = AGENT_COLORS[i % AGENT_COLORS.length]
                  const sent = SENTIMENT_STYLE[r.sentiment] || SENTIMENT_STYLE.neutral
                  return (
                    <div key={r.persona_id} className="card animate-fade-up" style={{ padding: 14, borderRadius: 'var(--radius)', animationDelay: `${i * 50}ms` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <div style={{
                          width: 24, height: 24, borderRadius: 6,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'var(--white)', fontSize: 9, fontWeight: 700,
                          background: color,
                        }}>
                          {r.persona_name.charAt(0)}
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--black)' }}>{r.persona_name}</span>
                        <span style={{
                          marginLeft: 'auto', padding: '2px 8px', borderRadius: 4,
                          fontSize: 10, fontWeight: 500, background: sent.bg, color: sent.color,
                        }}>
                          {r.sentiment}
                        </span>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--gray-500)', lineHeight: 1.5 }}>{r.response}</p>
                    </div>
                  )
                })}
              </div>
            ) : (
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
                <p style={{ fontSize: 12, color: 'var(--gray-400)' }}>Run a follow-up survey to see results here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
