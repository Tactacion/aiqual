import { useState, useEffect, useRef, useCallback } from 'react'
import { prepareSimulation, getPrepareStatus, getSimulationProfilesRealtime, getSimulationConfigRealtime } from '../api'

export default function Step2EnvSetup({ simulationId, onNextStep, onGoBack }) {
  const [useLLM, setUseLLM] = useState(true)
  const [parallelCount, setParallelCount] = useState(3)
  const [preparing, setPreparing] = useState(false)
  const [prepStatus, setPrepStatus] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [config, setConfig] = useState(null)
  const [configGenerated, setConfigGenerated] = useState(false)
  const [maxRounds, setMaxRounds] = useState(10)
  const [error, setError] = useState('')
  const [logs, setLogs] = useState([])

  const prepIntervalRef = useRef(null)
  const profileIntervalRef = useRef(null)
  const configIntervalRef = useRef(null)
  const seenLogs = useRef(new Set())

  const addLog = useCallback((msg) => {
    if (!msg || seenLogs.current.has(msg)) return
    seenLogs.current.add(msg)
    setLogs(prev => [...prev.slice(-49), msg])
  }, [])

  const stopPolling = useCallback(() => {
    clearInterval(prepIntervalRef.current)
    clearInterval(profileIntervalRef.current)
    clearInterval(configIntervalRef.current)
  }, [])

  useEffect(() => () => stopPolling(), [stopPolling])

  const startPrepare = async () => {
    if (!simulationId) return
    setPreparing(true)
    setError('')
    setProfiles([])
    setConfig(null)
    setConfigGenerated(false)

    try {
      const res = await prepareSimulation({
        simulation_id: simulationId,
        use_llm_for_profiles: useLLM,
        parallel_profile_count: parallelCount,
      })
      const taskId = res.data.data?.task_id
      addLog(`Preparation started (task: ${taskId || 'N/A'})`)

      // Poll prepare status
      prepIntervalRef.current = setInterval(async () => {
        try {
          const r = await getPrepareStatus({ task_id: taskId, simulation_id: simulationId })
          const d = r.data.data
          setPrepStatus(d)
          if (d.message) addLog(d.message)
          if (d.status === 'completed' || d.status === 'failed') {
            clearInterval(prepIntervalRef.current)
            if (d.status === 'failed') {
              setError(d.message || 'Preparation failed')
              setPreparing(false)
            }
          }
        } catch { /* ignore */ }
      }, 2000)

      // Poll profiles
      profileIntervalRef.current = setInterval(async () => {
        try {
          const r = await getSimulationProfilesRealtime(simulationId, 'reddit')
          const d = r.data.data
          if (d?.profiles?.length) setProfiles(d.profiles)
        } catch { /* ignore */ }
      }, 3000)

      // Poll config
      configIntervalRef.current = setInterval(async () => {
        try {
          const r = await getSimulationConfigRealtime(simulationId)
          const d = r.data.data
          if (d?.config) {
            setConfig(d.config)
            if (d.config_generated) {
              setConfigGenerated(true)
              clearInterval(configIntervalRef.current)
              clearInterval(profileIntervalRef.current)
              clearInterval(prepIntervalRef.current)
              setPreparing(false)
              addLog('Configuration generated successfully')
            }
          }
        } catch { /* ignore */ }
      }, 2000)

    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to start preparation')
      setPreparing(false)
    }
  }

  const getStageProgress = () => {
    if (!prepStatus?.progress_detail) return null
    const { current_stage_name, stage_index, total_stages, current_item, total_items } = prepStatus.progress_detail
    return { current_stage_name, stage_index, total_stages, current_item, total_items }
  }

  const stage = getStageProgress()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%', overflowY: 'auto' }}>
      {/* Header */}
      <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
            ENVIRONMENT SETUP
          </p>
          <button onClick={onGoBack} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--gray-500)', display: 'flex', alignItems: 'center', gap: 4 }}>
            ← Back
          </button>
        </div>

        {!preparing && !configGenerated ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <ToggleRow
              label="LLM-generated profiles"
              description="Use AI to create richer agent personas"
              checked={useLLM}
              onChange={setUseLLM}
            />
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--gray-300)' }}>Parallel generation</span>
                <span style={{ fontSize: 12, color: 'var(--orange)', fontFamily: 'var(--font-mono)' }}>{parallelCount}</span>
              </div>
              <input type="range" min={1} max={10} value={parallelCount} onChange={e => setParallelCount(+e.target.value)} />
            </div>
            <button className="btn-primary" onClick={startPrepare} style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}>
              → Prepare Simulation
            </button>
          </div>
        ) : preparing ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ width: 10, height: 10, border: '2px solid var(--gray-600)', borderTopColor: 'var(--orange)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
              <span style={{ fontSize: 12, color: 'var(--gray-300)' }}>
                {stage?.current_stage_name || prepStatus?.message || 'Preparing…'}
              </span>
            </div>
            {stage && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Stage {(stage.stage_index || 0) + 1} / {stage.total_stages || '?'}</span>
                  {stage.total_items > 0 && (
                    <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>{stage.current_item || 0} / {stage.total_items}</span>
                  )}
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${prepStatus?.progress ?? 0}%` }} />
                </div>
              </div>
            )}
          </div>
        ) : null}

        {error && (
          <div style={{ padding: '8px 12px', background: 'var(--red-light)', border: '1px solid var(--red)', borderRadius: 'var(--radius)', marginTop: 10, fontSize: 12, color: '#C62828' }}>
            {error}
          </div>
        )}
      </div>

      {/* Profiles Preview */}
      {profiles.length > 0 && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16, animation: 'fadeIn 0.4s var(--ease-smooth)' }}>
          <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
            AGENT PROFILES ({profiles.length})
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
            {profiles.slice(0, 10).map((p, i) => (
              <div key={i} style={{
                padding: '8px 12px',
                background: 'var(--gray-700)',
                borderRadius: 'var(--radius)',
                border: '1px solid var(--gray-600)',
                animation: `slideUpFade 0.4s var(--ease-smooth) ${i * 40}ms forwards`,
                opacity: 0,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--white)' }}>{p.name || p.username}</span>
                  <span className="badge badge-gray" style={{ fontSize: 10 }}>{p.entity_type}</span>
                  {p.mbti && <span className="badge badge-orange" style={{ fontSize: 10 }}>{p.mbti}</span>}
                </div>
                {p.bio && <p style={{ margin: 0, fontSize: 11, color: 'var(--gray-500)', lineHeight: 1.4 }}>{p.bio.slice(0, 80)}{p.bio.length > 80 ? '…' : ''}</p>}
              </div>
            ))}
            {profiles.length > 10 && <p style={{ fontSize: 11, color: 'var(--gray-600)', textAlign: 'center', margin: 0 }}>+{profiles.length - 10} more</p>}
          </div>
        </div>
      )}

      {/* Config Preview */}
      {config && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
          <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
            SIMULATION CONFIG
          </p>
          {config.time_config && (
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
              <ConfigChip label="Duration" value={`${config.time_config.total_simulation_hours}h`} />
              <ConfigChip label="Rounds" value={`${config.time_config.minutes_per_round}min/round`} />
              {config.agent_configs && <ConfigChip label="Agents" value={config.agent_configs.length} />}
            </div>
          )}
          {config.event_config?.hot_topics?.length > 0 && (
            <div>
              <p style={{ margin: '0 0 6px', fontSize: 11, color: 'var(--gray-500)' }}>Hot Topics:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {config.event_config.hot_topics.slice(0, 5).map((t, i) => (
                  <span key={i} className="badge badge-amber" style={{ fontSize: 10 }}>{t}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Next Step */}
      {configGenerated && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <span style={{ color: 'var(--green)', fontSize: 16 }}>✓</span>
            <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>Environment ready</span>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--gray-300)' }}>Max Rounds</span>
              <span style={{ fontSize: 12, color: 'var(--orange)', fontFamily: 'var(--font-mono)' }}>{maxRounds}</span>
            </div>
            <input type="range" min={1} max={50} value={maxRounds} onChange={e => setMaxRounds(+e.target.value)} />
          </div>
          <button className="btn-primary" onClick={() => onNextStep({ maxRounds })} style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}>
            → Launch Simulation
          </button>
        </div>
      )}

      {/* Logs */}
      {logs.length > 0 && (
        <div className="console-box" style={{ padding: 12, fontSize: 11, maxHeight: 100, overflowY: 'auto' }}>
          {logs.slice(-15).map((l, i) => (
            <div key={i} style={{ marginBottom: 2, color: 'var(--gray-400)' }}>› {l}</div>
          ))}
        </div>
      )}
    </div>
  )
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--gray-200)', fontWeight: 500 }}>{label}</p>
        <p style={{ margin: 0, fontSize: 11, color: 'var(--gray-500)' }}>{description}</p>
      </div>
      <label style={{ position: 'relative', display: 'inline-block', width: 36, height: 20, cursor: 'pointer', flexShrink: 0 }}>
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
        <span style={{ position: 'absolute', inset: 0, background: checked ? 'var(--orange)' : 'var(--gray-600)', borderRadius: 10, transition: 'background 0.2s' }}>
          <span style={{ position: 'absolute', top: 3, left: checked ? 19 : 3, width: 14, height: 14, background: '#fff', borderRadius: '50%', transition: 'left 0.2s' }} />
        </span>
      </label>
    </div>
  )
}

function ConfigChip({ label, value }) {
  return (
    <div style={{ padding: '4px 10px', background: 'var(--gray-700)', borderRadius: 'var(--radius)', border: '1px solid var(--gray-600)' }}>
      <span style={{ fontSize: 10, color: 'var(--gray-500)', display: 'block' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--white)', fontFamily: 'var(--font-mono)' }}>{value}</span>
    </div>
  )
}
