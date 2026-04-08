import { useState } from 'react'
import { createSimulation } from '../api'

const PHASE_LABELS = ['Generating Ontology', 'Building Graph', 'Complete']

export default function Step1GraphBuild({
  currentPhase, projectData, ontologyProgress, buildProgress, graphData, systemLogs,
  simulationId, onNextStep,
}) {
  const [enableTwitter, setEnableTwitter] = useState(true)
  const [enableReddit, setEnableReddit] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const ontology = projectData?.ontology || {}
  const entityTypes = ontology.entity_types || []
  const edgeTypes = ontology.edge_types || []

  const handleCreateSim = async () => {
    if (!projectData?.project_id) return
    setCreating(true)
    setError('')
    try {
      const res = await createSimulation({
        project_id: projectData.project_id,
        graph_id: projectData.graph_id,
        enable_twitter: enableTwitter,
        enable_reddit: enableReddit,
      })
      onNextStep(res.data.data.simulation_id)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create simulation')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%', overflowY: 'auto' }}>
      {/* Phase Progress */}
      <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
        <div style={{ display: 'flex', gap: 0, marginBottom: 16 }}>
          {PHASE_LABELS.map((label, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: i < currentPhase ? 'var(--green)' : i === currentPhase ? 'var(--orange)' : 'var(--gray-700)',
                  fontSize: 12, fontWeight: 700, color: '#fff', marginBottom: 6,
                }}>
                  {i < currentPhase ? '✓' : i + 1}
                </div>
                <span style={{ fontSize: 11, color: i <= currentPhase ? 'var(--gray-300)' : 'var(--gray-600)', textAlign: 'center' }}>
                  {label}
                </span>
              </div>
              {i < PHASE_LABELS.length - 1 && (
                <div style={{ flex: 1, height: 2, background: i < currentPhase ? 'var(--green)' : 'var(--gray-700)', marginBottom: 20 }} />
              )}
            </div>
          ))}
        </div>

        {/* Progress Message */}
        {currentPhase === 0 && ontologyProgress?.message && (
          <StatusMsg message={ontologyProgress.message} />
        )}
        {currentPhase === 1 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>{buildProgress?.message || 'Building…'}</span>
              <span style={{ fontSize: 12, color: 'var(--orange)', fontFamily: 'var(--font-mono)' }}>
                {buildProgress?.progress ?? 0}%
              </span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill" style={{ width: `${buildProgress?.progress ?? 0}%` }} />
            </div>
          </div>
        )}
        {currentPhase === 2 && graphData && (
          <div style={{ display: 'flex', gap: 16 }}>
            <StatChip label="Nodes" value={graphData.node_count || 0} />
            <StatChip label="Edges" value={graphData.edge_count || 0} />
          </div>
        )}
      </div>

      {/* Ontology Preview */}
      {entityTypes.length > 0 && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
          <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
            ENTITY TYPES ({entityTypes.length})
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {entityTypes.map((et, i) => (
              <span key={i} className="badge badge-gray" style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                {et.name || et}
              </span>
            ))}
          </div>
          {edgeTypes.length > 0 && (
            <>
              <p style={{ margin: '12px 0 8px', fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
                EDGE TYPES ({edgeTypes.length})
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {edgeTypes.map((et, i) => (
                  <span key={i} className="badge badge-orange" style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    {et.name || et}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Platform Selection + Next Step (only when phase === 2 and no simId yet) */}
      {currentPhase === 2 && !simulationId && (
        <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
          <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' }}>
            SIMULATION PLATFORMS
          </p>
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <PlatformToggle label="Twitter / X" enabled={enableTwitter} onToggle={() => setEnableTwitter(v => !v)} emoji="𝕏" />
            <PlatformToggle label="Reddit" enabled={enableReddit} onToggle={() => setEnableReddit(v => !v)} emoji="🤖" />
          </div>

          {error && (
            <div style={{ padding: '8px 12px', background: 'var(--red-light)', border: '1px solid var(--red)', borderRadius: 'var(--radius)', marginBottom: 12, fontSize: 12, color: '#C62828' }}>
              {error}
            </div>
          )}

          <button
            className="btn-primary"
            onClick={handleCreateSim}
            disabled={creating || (!enableTwitter && !enableReddit)}
            style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}
          >
            {creating ? (
              <><span style={{ display: 'inline-block', width: 12, height: 12, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> Creating…</>
            ) : '→ Setup Simulation Environment'}
          </button>
        </div>
      )}

      {/* System Logs */}
      {systemLogs?.length > 0 && (
        <div className="console-box" style={{ padding: 12, fontSize: 11, maxHeight: 120, overflowY: 'auto' }}>
          {systemLogs.slice(-20).map((log, i) => (
            <div key={i} style={{ marginBottom: 2, opacity: i < systemLogs.length - 5 ? 0.5 : 1 }}>
              <span style={{ color: 'var(--gray-500)' }}>[{new Date().toLocaleTimeString()}] </span>
              {log}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusMsg({ message }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--gray-400)' }}>
      <span style={{ display: 'inline-block', width: 10, height: 10, border: '2px solid var(--gray-600)', borderTopColor: 'var(--orange)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
      {message}
    </div>
  )
}

function StatChip({ label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
      <span style={{ fontSize: 22, fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--white)' }}>{value}</span>
      <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{label}</span>
    </div>
  )
}

function PlatformToggle({ label, enabled, onToggle, emoji }) {
  return (
    <div
      onClick={onToggle}
      style={{
        flex: 1, padding: '10px 14px', borderRadius: 'var(--radius)',
        border: `1px solid ${enabled ? 'var(--orange)' : 'var(--gray-600)'}`,
        background: enabled ? 'rgba(255,69,0,0.08)' : 'var(--gray-700)',
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s',
      }}
    >
      <span style={{ fontSize: 16 }}>{emoji}</span>
      <span style={{ fontSize: 13, fontWeight: 500, color: enabled ? 'var(--white)' : 'var(--gray-500)' }}>{label}</span>
      <span style={{ marginLeft: 'auto', fontSize: 11, color: enabled ? 'var(--green)' : 'var(--gray-600)' }}>
        {enabled ? '●' : '○'}
      </span>
    </div>
  )
}
