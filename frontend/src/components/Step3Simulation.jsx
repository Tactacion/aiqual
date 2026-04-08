import { useState, useEffect, useRef } from 'react'
import { startSimulation, stopSimulation, getRunStatus, getRunStatusDetail, generateReport } from '../api'

export default function Step3Simulation({ simulationId, maxRounds, onSimulationDone, onBack }) {
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [status, setStatus] = useState(null)
  const [actions, setActions] = useState([])
  const [error, setError] = useState('')
  const [generatingReport, setGeneratingReport] = useState(false)

  const statusIntervalRef = useRef(null)
  const detailIntervalRef = useRef(null)
  const seenActionIds = useRef(new Set())

  const stopPolling = () => {
    clearInterval(statusIntervalRef.current)
    clearInterval(detailIntervalRef.current)
  }

  useEffect(() => () => stopPolling(), [])

  const startPoll = () => {
    statusIntervalRef.current = setInterval(async () => {
      try {
        const res = await getRunStatus(simulationId)
        const d = res.data.data
        setStatus(d)

        const isDone = d.runner_status === 'completed' || d.runner_status === 'stopped' ||
          ((!d.twitter_running || d.twitter_completed) && (!d.reddit_running || d.reddit_completed))

        if (isDone) {
          stopPolling()
          setRunning(false)
          setCompleted(true)
        }
      } catch { /* ignore */ }
    }, 2000)

    detailIntervalRef.current = setInterval(async () => {
      try {
        const res = await getRunStatusDetail(simulationId)
        const allActions = res.data.data?.all_actions || []
        const newActions = allActions.filter(a => {
          const id = `${a.round_num}_${a.agent_id}_${a.action_type}_${a.timestamp}`
          if (seenActionIds.current.has(id)) return false
          seenActionIds.current.add(id)
          return true
        })
        if (newActions.length) {
          setActions(prev => [...prev, ...newActions].slice(-200))
        }
      } catch { /* ignore */ }
    }, 3000)
  }

  const handleStart = async () => {
    setError('')
    setRunning(true)
    setActions([])
    seenActionIds.current.clear()
    try {
      await startSimulation({ simulation_id: simulationId, max_rounds: maxRounds })
      startPoll()
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to start')
      setRunning(false)
    }
  }

  const handleStop = async () => {
    stopPolling()
    try {
      await stopSimulation({ simulation_id: simulationId })
    } catch { /* ignore */ }
    setRunning(false)
    setCompleted(true)
  }

  const handleGenerateReport = async () => {
    setGeneratingReport(true)
    try {
      const res = await generateReport({ simulation_id: simulationId })
      onSimulationDone(res.data.data.report_id)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to generate report')
      setGeneratingReport(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
      {/* Header */}
      <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
            SIMULATION CONTROL
          </p>
          {running && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="status-dot processing" />
              <span style={{ fontSize: 11, color: 'var(--orange)' }}>Running</span>
            </div>
          )}
          {completed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="status-dot" style={{ background: 'var(--green)' }} />
              <span style={{ fontSize: 11, color: 'var(--green)' }}>Completed</span>
            </div>
          )}
        </div>

        {/* Stats */}
        {status && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
            {status.twitter_running !== undefined && (
              <StatBox platform="Twitter" running={status.twitter_running} completed={status.twitter_completed}
                round={status.twitter_current_round} actions={status.twitter_actions_count} total={status.total_rounds} />
            )}
            {status.reddit_running !== undefined && (
              <StatBox platform="Reddit" running={status.reddit_running} completed={status.reddit_completed}
                round={status.reddit_current_round} actions={status.reddit_actions_count} total={status.total_rounds} />
            )}
          </div>
        )}

        {error && (
          <div style={{ padding: '8px 12px', background: 'var(--red-light)', border: '1px solid var(--red)', borderRadius: 'var(--radius)', marginBottom: 12, fontSize: 12, color: '#C62828' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          {!running && !completed && (
            <button className="btn-primary" onClick={handleStart} style={{ flex: 1, justifyContent: 'center', fontSize: 13 }}>
              ▶ Start Simulation ({maxRounds} rounds)
            </button>
          )}
          {running && (
            <button onClick={handleStop} style={{
              flex: 1, padding: '10px', borderRadius: 'var(--radius)', border: '1px solid var(--red)',
              background: 'rgba(255,23,68,0.1)', color: 'var(--red)', cursor: 'pointer', fontSize: 13, fontWeight: 600,
            }}>
              ■ Stop
            </button>
          )}
          {completed && (
            <button className="btn-primary" onClick={handleGenerateReport} disabled={generatingReport} style={{ flex: 1, justifyContent: 'center', fontSize: 13 }}>
              {generatingReport ? (
                <><span style={{ display: 'inline-block', width: 12, height: 12, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> Generating…</>
              ) : '→ Generate Report'}
            </button>
          )}
        </div>
      </div>

      {/* Action Feed */}
      {actions.length > 0 && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--gray-700)', flexShrink: 0 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
              ACTION FEED ({actions.length})
            </span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
            {actions.slice().reverse().map((a, i) => (
              <ActionRow key={i} action={a} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function StatBox({ platform, running, completed, round, actions, total }) {
  return (
    <div style={{ padding: '10px 12px', background: 'var(--gray-700)', borderRadius: 'var(--radius)', border: `1px solid ${running ? 'var(--orange)' : completed ? 'var(--green)' : 'var(--gray-600)'}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-300)' }}>{platform}</span>
        <span className={`status-dot ${running ? 'processing' : completed ? 'active' : 'idle'}`} />
      </div>
      {total > 0 && (
        <div>
          <div className="progress-bar" style={{ marginBottom: 4 }}>
            <div className="progress-bar-fill" style={{ width: `${Math.min(100, ((round || 0) / total) * 100)}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 10, color: 'var(--gray-500)' }}>Round {round || 0}/{total}</span>
            <span style={{ fontSize: 10, color: 'var(--gray-500)' }}>{actions || 0} actions</span>
          </div>
        </div>
      )}
    </div>
  )
}

const ACTION_COLORS = {
  CREATE_POST: 'var(--orange)',
  LIKE_POST: 'var(--green)',
  REPOST: '#3498db',
  FOLLOW: '#9b59b6',
  QUOTE_POST: '#f39c12',
  CREATE_COMMENT: 'var(--amber)',
  DO_NOTHING: 'var(--gray-600)',
}

function ActionRow({ action }) {
  const color = ACTION_COLORS[action.action_type] || 'var(--gray-500)'
  return (
    <div style={{ padding: '6px 14px', borderBottom: '1px solid var(--gray-700)', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
      <div style={{ flexShrink: 0, marginTop: 2 }}>
        <span className="badge" style={{ background: 'transparent', border: `1px solid ${color}`, color, fontSize: 9, padding: '1px 5px' }}>
          {action.platform?.slice(0, 2).toUpperCase() || '??'}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--gray-200)' }}>{action.agent_name}</span>
          <span style={{ fontSize: 10, color, fontFamily: 'var(--font-mono)' }}>{action.action_type}</span>
          <span style={{ fontSize: 10, color: 'var(--gray-600)', marginLeft: 'auto' }}>R{action.round_num}</span>
        </div>
        {action.action_args?.content && (
          <p style={{ margin: 0, fontSize: 11, color: 'var(--gray-500)', lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {action.action_args.content}
          </p>
        )}
      </div>
    </div>
  )
}
