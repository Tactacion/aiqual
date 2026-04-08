import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import AnimatedStatCard from './AnimatedStatCard'

const SENTIMENT_COLORS = {
  positive: '#00C853',
  negative: '#FF1744',
  neutral: '#999999',
  mixed: '#FF9100',
}

const CHART_COLORS = ['#FF4500', '#000000', '#00C853', '#FF9100', '#FF1744', '#06b6d4', '#8b5cf6', '#84cc16']

const AGENT_COLORS = ['#FF4500', '#000000', '#00C853', '#FF9100', '#FF1744', '#06b6d4', '#8b5cf6', '#84cc16']

const SENTIMENT_STYLE = {
  positive: { bg: 'var(--green-light)', color: '#2E7D32' },
  negative: { bg: 'var(--red-light)', color: '#C62828' },
  mixed: { bg: 'var(--amber-light)', color: '#E65100' },
  neutral: { bg: 'var(--gray-100)', color: 'var(--gray-600)' },
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--white)',
      border: '1px solid var(--gray-200)',
      borderRadius: 'var(--radius)',
      padding: '8px 12px',
      boxShadow: 'var(--shadow-lg)',
    }}>
      <p style={{ fontSize: 11, fontWeight: 500, color: 'var(--black)', marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ fontSize: 10, color: 'var(--gray-500)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.fill || p.color, flexShrink: 0 }} />
          <span style={{ textTransform: 'capitalize' }}>{p.name || p.dataKey}:</span>
          <span style={{ color: 'var(--black)', fontWeight: 500 }}>{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function ResultsScreen({ personas, results, question, onRerun, onReport }) {
  if (!results) return null

  const { sentiment_distribution, demographic_breakdowns, results: agentResults } = results

  const sentimentData = Object.entries(sentiment_distribution)
    .filter(([_, v]) => v > 0)
    .map(([k, v]) => ({ name: k, value: v, fill: SENTIMENT_COLORS[k] }))

  const demoCharts = Object.entries(demographic_breakdowns).map(([dim, groups]) => ({
    dimension: dim.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    data: Object.entries(groups).map(([group, sentiments]) => ({
      group,
      ...sentiments,
    })),
  }))

  const themeCounts = {}
  agentResults.forEach(r => {
    (r.themes || []).forEach(t => {
      themeCounts[t] = (themeCounts[t] || 0) + 1
    })
  })
  const themeData = Object.entries(themeCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([theme, count]) => ({ theme, count }))

  const avgLatency = Math.round(
    agentResults.reduce((s, r) => s + (r.latency_ms || 0), 0) / agentResults.length
  )

  const dominantSentiment = Object.entries(sentiment_distribution).sort((a, b) => b[1] - a[1])[0]

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <div className="badge badge-gray" style={{ marginBottom: 12, display: 'inline-flex' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
            <span>Analysis Dashboard</span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, color: 'var(--black)', letterSpacing: '-0.5px', marginBottom: 6 }}>
            Survey Analysis
          </h2>
          <p style={{ fontSize: 14, color: 'var(--gray-400)', maxWidth: 520, lineHeight: 1.5 }}>
            "{question}"
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onRerun} className="btn-secondary">
            <svg style={{ width: 16, height: 16 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M2.985 14.652" />
            </svg>
            Re-run
          </button>
          {onReport && (
            <button onClick={onReport} className="btn-primary">
              Generate Report
              <svg style={{ width: 16, height: 16, marginLeft: 4 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
        <AnimatedStatCard
          label="Total Agents"
          value={agentResults.length}
          sub="personas simulated"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          }
          delay={100}
        />
        <AnimatedStatCard
          label="Avg Latency"
          value={avgLatency}
          suffix="ms"
          sub="per agent response"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          delay={200}
        />
        <AnimatedStatCard
          label="Dominant Sentiment"
          value={dominantSentiment?.[0] || 'n/a'}
          sub={`${dominantSentiment?.[1] || 0}/${agentResults.length} agents`}
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
            </svg>
          }
          delay={300}
        />
        <AnimatedStatCard
          label="Themes Detected"
          value={Object.keys(themeCounts).length}
          sub="unique topics"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
            </svg>
          }
          delay={400}
        />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 32 }}>
        {/* Sentiment Distribution Pie */}
        <div className="card animate-fade-up stagger-5" style={{ padding: 24, borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)' }}>Sentiment Distribution</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              {sentimentData.map(s => (
                <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.fill }} />
                  <span style={{ fontSize: 10, color: 'var(--gray-500)', textTransform: 'capitalize' }}>{s.name}</span>
                </div>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={sentimentData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
                dataKey="value"
                strokeWidth={0}
              >
                {sentimentData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ textAlign: 'center', marginTop: -168, marginBottom: 108, pointerEvents: 'none' }}>
            <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--black)', fontFamily: 'var(--font-mono)' }}>{agentResults.length}</p>
            <p style={{ fontSize: 10, color: 'var(--gray-400)' }}>agents</p>
          </div>
        </div>

        {/* Theme Frequency Bar */}
        <div className="card animate-fade-up stagger-6" style={{ padding: 24, borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)', marginBottom: 20 }}>Response Themes</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={themeData} layout="vertical" margin={{ left: 60, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-100)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#666666', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="theme" tick={{ fill: '#999999', fontSize: 11 }} width={55} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 69, 0, 0.04)' }} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {themeData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Demographic Breakdowns */}
      {demoCharts.length > 0 && (
        <div className="animate-fade-up stagger-7" style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" />
            </svg>
            Sentiment by Demographic
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
            {demoCharts.slice(0, 4).map(chart => (
              <div key={chart.dimension} className="card" style={{ padding: 24, borderRadius: 'var(--radius-lg)' }}>
                <h4 style={{ fontSize: 12, fontWeight: 500, color: 'var(--gray-500)', marginBottom: 16 }}>{chart.dimension}</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chart.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-100)" />
                    <XAxis dataKey="group" tick={{ fill: '#999999', fontSize: 9 }} interval={0} angle={-20} textAnchor="end" height={50} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#666666', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 69, 0, 0.04)' }} />
                    <Bar dataKey="positive" stackId="a" fill={SENTIMENT_COLORS.positive} />
                    <Bar dataKey="neutral" stackId="a" fill={SENTIMENT_COLORS.neutral} />
                    <Bar dataKey="mixed" stackId="a" fill={SENTIMENT_COLORS.mixed} />
                    <Bar dataKey="negative" stackId="a" fill={SENTIMENT_COLORS.negative} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Individual Responses */}
      <div className="animate-fade-up stagger-8">
        <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
          </svg>
          Individual Agent Responses
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {agentResults.map((r, i) => {
            const color = AGENT_COLORS[i % AGENT_COLORS.length]
            const sent = SENTIMENT_STYLE[r.sentiment] || SENTIMENT_STYLE.neutral
            return (
              <div
                key={r.persona_id}
                className="card"
                style={{ padding: 20, borderRadius: 'var(--radius-lg)', transition: 'all 0.3s var(--ease-smooth)' }}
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--black)' }}>{r.persona_name}</span>
                      <span style={{ fontSize: 10, color: 'var(--gray-400)' }}>{r.age_range} · {r.gender} · {r.education}</span>
                      <span style={{
                        marginLeft: 'auto', padding: '2px 8px', borderRadius: 4,
                        fontSize: 10, fontWeight: 500, background: sent.bg, color: sent.color,
                      }}>
                        {r.sentiment}
                      </span>
                    </div>
                    <p style={{ fontSize: 14, color: 'var(--gray-600)', lineHeight: 1.6, marginBottom: 10 }}>{r.response}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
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
    </div>
  )
}
