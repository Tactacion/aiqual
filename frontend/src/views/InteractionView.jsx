import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getReport, getSimulation, getProject, getGraphData, chatWithReport } from '../api'
import GraphPanel from '../components/GraphPanel'

export default function InteractionView() {
  const { reportId } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [graphData, setGraphData] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const chatEndRef = useRef(null)

  useEffect(() => {
    if (!reportId) return
    const load = async () => {
      try {
        const repRes = await getReport(reportId)
        const rep = repRes.data.data
        setReport(rep)

        if (rep.simulation_id) {
          const simRes = await getSimulation(rep.simulation_id)
          const sim = simRes.data.data
          if (sim.project_id) {
            const projRes = await getProject(sim.project_id)
            const proj = projRes.data.data
            if (proj.graph_id) {
              const graphRes = await getGraphData(proj.graph_id)
              setGraphData(graphRes.data.data)
            }
          }
        }

        setMessages([{
          role: 'assistant',
          content: 'Hello! I\'ve analyzed the simulation report and I\'m ready to answer your questions. Ask me anything about the simulation results, agent behaviors, or key findings.',
        }])
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }
    load()
  }, [reportId])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || sending) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setSending(true)

    try {
      const res = await chatWithReport({ report_id: reportId, message: userMsg, history: messages })
      const reply = res.data.data?.reply || res.data.data?.message || res.data.message || 'No response'
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.response?.data?.message || err.message}` }])
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--gray-700)', borderTopColor: 'var(--orange)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <p style={{ color: 'var(--gray-500)', fontSize: 13 }}>Loading…</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid var(--gray-800)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate(`/report/${reportId}`)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 12 }}>← Report</button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-400)', fontWeight: 600 }}>AIQUAL / Interact</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 16, border: '1px solid var(--gray-700)' }}>
          <span className="status-dot active" style={{ width: 6, height: 6 }} />
          <span style={{ fontSize: 10, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)' }}>Report Agent</span>
        </div>
      </header>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 420px', overflow: 'hidden', height: 'calc(100vh - 54px)' }}>
        {/* Graph */}
        <div style={{ padding: 16, overflow: 'hidden' }}>
          <GraphPanel graphData={graphData} loading={false} currentPhase={2} isSimulating={false} onRefresh={() => {}} />
        </div>

        {/* Chat */}
        <div style={{ borderLeft: '1px solid var(--gray-800)', background: 'var(--gray-900)', display: 'flex', flexDirection: 'column' }}>
          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((msg, i) => (
              <ChatBubble key={i} role={msg.role} content={msg.content} />
            ))}
            {sending && (
              <div style={{ display: 'flex', gap: 6, padding: '10px 14px', background: 'var(--gray-800)', borderRadius: 'var(--radius-lg)', width: 'fit-content' }}>
                {[0, 1, 2].map(i => (
                  <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gray-500)', animation: `typing-dot 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                ))}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div style={{ padding: 16, borderTop: '1px solid var(--gray-800)', flexShrink: 0 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about simulation results… (Enter to send)"
                rows={2}
                style={{
                  flex: 1, background: 'var(--gray-800)', border: '1px solid var(--gray-700)',
                  borderRadius: 'var(--radius)', padding: '10px 14px', fontSize: 13,
                  color: 'var(--white)', fontFamily: 'var(--font-sans)', resize: 'none',
                  outline: 'none',
                }}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || sending}
                style={{
                  padding: '0 16px', borderRadius: 'var(--radius)',
                  background: input.trim() && !sending ? 'var(--orange)' : 'var(--gray-700)',
                  border: 'none', cursor: input.trim() && !sending ? 'pointer' : 'not-allowed',
                  color: '#fff', fontSize: 16, transition: 'background 0.2s',
                }}
              >
                ↑
              </button>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--gray-600)', textAlign: 'center' }}>
              Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ChatBubble({ role, content }) {
  const isUser = role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div style={{
        maxWidth: '85%',
        padding: '10px 14px',
        borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
        background: isUser ? 'var(--orange)' : 'var(--gray-800)',
        border: isUser ? 'none' : '1px solid var(--gray-700)',
        fontSize: 13,
        color: isUser ? '#fff' : 'var(--gray-200)',
        lineHeight: 1.6,
        whiteSpace: 'pre-wrap',
      }}>
        {content}
      </div>
    </div>
  )
}
