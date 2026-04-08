import { useRef, useEffect, useState, useMemo } from 'react'
import * as d3 from 'd3'

const COLORS = ['#FF6B35', '#004E89', '#7B2D8E', '#1A936F', '#C5283D', '#E9724C', '#3498db', '#9b59b6', '#27ae60', '#f39c12']

function getEntityTypes(nodes) {
  const typeMap = {}
  nodes.forEach(node => {
    const type = node.labels?.find(l => l !== 'Entity') || 'Entity'
    if (!typeMap[type]) {
      typeMap[type] = { name: type, color: COLORS[Object.keys(typeMap).length % COLORS.length] }
    }
  })
  return Object.values(typeMap)
}

function formatDateTime(dateStr) {
  if (!dateStr) return ''
  try {
    return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
  } catch { return dateStr }
}

export default function GraphPanel({ graphData, loading, currentPhase, isSimulating, onRefresh }) {
  const svgRef = useRef(null)
  const containerRef = useRef(null)
  const simulationRef = useRef(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [showEdgeLabels, setShowEdgeLabels] = useState(true)
  const [expandedSelfLoops, setExpandedSelfLoops] = useState(new Set())

  const entityTypes = useMemo(() => {
    if (!graphData?.nodes) return []
    return getEntityTypes(graphData.nodes)
  }, [graphData])

  const colorMap = useMemo(() => {
    const m = {}
    entityTypes.forEach(t => { m[t.name] = t.color })
    return m
  }, [entityTypes])

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || !graphData?.nodes?.length) return

    if (simulationRef.current) simulationRef.current.stop()

    const container = containerRef.current
    const width = container.clientWidth || 600
    const height = container.clientHeight || 400

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`)

    svg.selectAll('*').remove()

    const nodesData = graphData.nodes || []
    const edgesData = graphData.edges || []

    const nodeMap = {}
    nodesData.forEach(n => { nodeMap[n.uuid] = n })

    const nodes = nodesData.map(n => ({
      id: n.uuid,
      name: n.name || 'Unnamed',
      type: n.labels?.find(l => l !== 'Entity') || 'Entity',
      rawData: n,
    }))

    const nodeIds = new Set(nodes.map(n => n.id))

    const edgePairCount = {}
    const selfLoopEdges = {}
    const tempEdges = edgesData.filter(e => nodeIds.has(e.source_node_uuid) && nodeIds.has(e.target_node_uuid))

    tempEdges.forEach(e => {
      if (e.source_node_uuid === e.target_node_uuid) {
        if (!selfLoopEdges[e.source_node_uuid]) selfLoopEdges[e.source_node_uuid] = []
        selfLoopEdges[e.source_node_uuid].push({ ...e, source_name: nodeMap[e.source_node_uuid]?.name, target_name: nodeMap[e.target_node_uuid]?.name })
      } else {
        const pairKey = [e.source_node_uuid, e.target_node_uuid].sort().join('_')
        edgePairCount[pairKey] = (edgePairCount[pairKey] || 0) + 1
      }
    })

    const edgePairIndex = {}
    const processedSelfLoopNodes = new Set()
    const edges = []

    tempEdges.forEach(e => {
      const isSelfLoop = e.source_node_uuid === e.target_node_uuid
      if (isSelfLoop) {
        if (processedSelfLoopNodes.has(e.source_node_uuid)) return
        processedSelfLoopNodes.add(e.source_node_uuid)
        const allSelfLoops = selfLoopEdges[e.source_node_uuid]
        edges.push({
          source: e.source_node_uuid, target: e.target_node_uuid,
          name: `Self Relations (${allSelfLoops.length})`, curvature: 0, isSelfLoop: true,
          rawData: { isSelfLoopGroup: true, source_name: nodeMap[e.source_node_uuid]?.name, selfLoopCount: allSelfLoops.length, selfLoopEdges: allSelfLoops }
        })
        return
      }
      const pairKey = [e.source_node_uuid, e.target_node_uuid].sort().join('_')
      const totalCount = edgePairCount[pairKey]
      const currentIndex = edgePairIndex[pairKey] || 0
      edgePairIndex[pairKey] = currentIndex + 1
      const isReversed = e.source_node_uuid > e.target_node_uuid
      let curvature = 0
      if (totalCount > 1) {
        const curvatureRange = Math.min(1.2, 0.6 + totalCount * 0.15)
        curvature = ((currentIndex / (totalCount - 1)) - 0.5) * curvatureRange * 2
        if (isReversed) curvature = -curvature
      }
      edges.push({
        source: e.source_node_uuid, target: e.target_node_uuid,
        name: e.name || e.fact_type || 'RELATED', curvature, isSelfLoop: false,
        pairIndex: currentIndex, pairTotal: totalCount,
        rawData: { ...e, source_name: nodeMap[e.source_node_uuid]?.name, target_name: nodeMap[e.target_node_uuid]?.name }
      })
    })

    const getLinkPath = (d) => {
      const sx = d.source.x, sy = d.source.y, tx = d.target.x, ty = d.target.y
      if (d.isSelfLoop) {
        const lr = 30
        return `M${sx + 8},${sy - 4} A${lr},${lr} 0 1,1 ${sx + 8},${sy + 4}`
      }
      if (d.curvature === 0) return `M${sx},${sy} L${tx},${ty}`
      const dx = tx - sx, dy = ty - sy
      const dist = Math.sqrt(dx * dx + dy * dy)
      const pairTotal = d.pairTotal || 1
      const offsetRatio = 0.25 + pairTotal * 0.05
      const baseOffset = Math.max(35, dist * offsetRatio)
      const offsetX = -dy / dist * d.curvature * baseOffset
      const offsetY = dx / dist * d.curvature * baseOffset
      return `M${sx},${sy} Q${(sx + tx) / 2 + offsetX},${(sy + ty) / 2 + offsetY} ${tx},${ty}`
    }

    const getLinkMidpoint = (d) => {
      const sx = d.source.x, sy = d.source.y, tx = d.target.x, ty = d.target.y
      if (d.isSelfLoop) return { x: sx + 70, y: sy }
      if (d.curvature === 0) return { x: (sx + tx) / 2, y: (sy + ty) / 2 }
      const dx = tx - sx, dy = ty - sy
      const dist = Math.sqrt(dx * dx + dy * dy)
      const pairTotal = d.pairTotal || 1
      const offsetRatio = 0.25 + pairTotal * 0.05
      const baseOffset = Math.max(35, dist * offsetRatio)
      const offsetX = -dy / dist * d.curvature * baseOffset
      const offsetY = dx / dist * d.curvature * baseOffset
      const cx = (sx + tx) / 2 + offsetX, cy = (sy + ty) / 2 + offsetY
      return { x: 0.25 * sx + 0.5 * cx + 0.25 * tx, y: 0.25 * sy + 0.5 * cy + 0.25 * ty }
    }

    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(edges).id(d => d.id).distance(d => 150 + ((d.pairTotal || 1) - 1) * 50))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide(50))
      .force('x', d3.forceX(width / 2).strength(0.04))
      .force('y', d3.forceY(height / 2).strength(0.04))

    simulationRef.current = simulation

    const g = svg.append('g')
    svg.call(d3.zoom().extent([[0, 0], [width, height]]).scaleExtent([0.1, 4]).on('zoom', e => g.attr('transform', e.transform)))

    const linkGroup = g.append('g').attr('class', 'links')

    const link = linkGroup.selectAll('path').data(edges).enter().append('path')
      .attr('stroke', '#555').attr('stroke-width', 1.5).attr('fill', 'none').style('cursor', 'pointer')
      .on('click', (event, d) => {
        event.stopPropagation()
        linkGroup.selectAll('path').attr('stroke', '#555').attr('stroke-width', 1.5)
        d3.select(event.target).attr('stroke', '#3498db').attr('stroke-width', 3)
        setSelectedItem({ type: 'edge', data: d.rawData })
      })

    const linkLabelBg = linkGroup.selectAll('rect').data(edges).enter().append('rect')
      .attr('fill', 'rgba(26,26,26,0.9)').attr('rx', 3).attr('ry', 3)
      .style('display', showEdgeLabels ? '' : 'none')

    const linkLabels = linkGroup.selectAll('text').data(edges).enter().append('text')
      .attr('font-size', '10px').attr('fill', '#999').attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle').attr('pointer-events', 'none')
      .style('display', showEdgeLabels ? '' : 'none')
      .text(d => d.name)

    const nodeGroup = g.append('g').attr('class', 'nodes')

    const drag = d3.drag()
      .on('start', (event, d) => { if (!event.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y })
      .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y })
      .on('end', (event, d) => { if (!event.active) simulation.alphaTarget(0); d.fx = null; d.fy = null })

    const node = nodeGroup.selectAll('g').data(nodes).enter().append('g')
      .style('cursor', 'pointer')
      .call(drag)
      .on('click', (event, d) => {
        event.stopPropagation()
        setSelectedItem({ type: 'node', color: colorMap[d.type] || '#999', entityType: d.type, data: d.rawData })
      })

    node.append('circle')
      .attr('r', 8)
      .attr('fill', d => colorMap[d.type] || '#999')
      .attr('stroke', '#1a1a1a')
      .attr('stroke-width', 2)

    node.append('text')
      .attr('dx', 12).attr('dy', '0.35em')
      .attr('font-size', '11px').attr('fill', '#ccc')
      .text(d => d.name.length > 20 ? d.name.slice(0, 20) + '…' : d.name)

    svg.on('click', () => setSelectedItem(null))

    simulation.on('tick', () => {
      link.attr('d', getLinkPath)
      const updateLabelPos = (d) => {
        const m = getLinkMidpoint(d)
        return m
      }
      linkLabelBg.each(function(d) {
        const m = updateLabelPos(d)
        const el = d3.select(this)
        const label = linkLabels.filter(ld => ld === d)
        const textNode = label.node()
        if (textNode) {
          const bbox = textNode.getBBox()
          el.attr('x', m.x - bbox.width / 2 - 3).attr('y', m.y - bbox.height / 2 - 2)
            .attr('width', bbox.width + 6).attr('height', bbox.height + 4)
        }
      })
      linkLabels.attr('x', d => getLinkMidpoint(d).x).attr('y', d => getLinkMidpoint(d).y)
      node.attr('transform', d => `translate(${d.x},${d.y})`)
    })

    return () => { simulation.stop() }
  }, [graphData, colorMap, showEdgeLabels])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'var(--gray-800)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid var(--gray-700)', flexShrink: 0 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-300)', fontFamily: 'var(--font-mono)' }}>
          KNOWLEDGE GRAPH
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={onRefresh}
            disabled={loading}
            style={{ background: 'none', border: '1px solid var(--gray-600)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 12, color: 'var(--gray-400)', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <span style={{ display: 'inline-block', animation: loading ? 'spin 0.8s linear infinite' : 'none' }}>↻</span>
            Refresh
          </button>
        </div>
      </div>

      {/* Graph Area */}
      <div ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {graphData && graphData.nodes?.length > 0 ? (
          <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
        ) : loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
            <div style={{ width: 28, height: 28, border: '3px solid var(--gray-600)', borderTopColor: 'var(--orange)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ color: 'var(--gray-500)', fontSize: 13 }}>Loading graph data…</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
            <span style={{ fontSize: 32, opacity: 0.3 }}>❖</span>
            <p style={{ color: 'var(--gray-600)', fontSize: 13 }}>Waiting for ontology generation…</p>
          </div>
        )}

        {/* Building hint */}
        {graphData && (currentPhase === 1 || isSimulating) && (
          <div style={{
            position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.7)', borderRadius: 20, padding: '6px 14px',
            fontSize: 12, color: 'var(--orange)', display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--orange)', animation: 'pulse-dot 1.5s ease-in-out infinite' }} />
            {isSimulating ? 'GraphRAG memory updating in real-time' : 'Updating in real-time…'}
          </div>
        )}

        {/* Detail Panel */}
        {selectedItem && (
          <div style={{
            position: 'absolute', top: 8, right: 8, width: 260,
            background: 'var(--gray-800)', border: '1px solid var(--gray-600)',
            borderRadius: 'var(--radius-lg)', padding: 14, maxHeight: 'calc(100% - 16px)',
            overflowY: 'auto', zIndex: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-300)' }}>
                {selectedItem.type === 'node' ? 'Node Details' : 'Relationship'}
              </span>
              {selectedItem.type === 'node' && (
                <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: selectedItem.color, color: '#fff' }}>
                  {selectedItem.entityType}
                </span>
              )}
              <button onClick={() => setSelectedItem(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 18, lineHeight: 1, padding: 0, marginLeft: 6 }}>×</button>
            </div>

            {selectedItem.type === 'node' ? (
              <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <DetailRow label="Name" value={selectedItem.data.name} />
                {selectedItem.data.uuid && <DetailRow label="UUID" value={selectedItem.data.uuid} mono />}
                {selectedItem.data.created_at && <DetailRow label="Created" value={formatDateTime(selectedItem.data.created_at)} />}
                {selectedItem.data.summary && (
                  <div>
                    <span style={{ color: 'var(--gray-500)', display: 'block', marginBottom: 4 }}>Summary:</span>
                    <span style={{ color: 'var(--gray-300)', lineHeight: 1.5 }}>{selectedItem.data.summary}</span>
                  </div>
                )}
              </div>
            ) : selectedItem.data.isSelfLoopGroup ? (
              <div style={{ fontSize: 12, color: 'var(--gray-300)' }}>
                <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{selectedItem.data.source_name} — Self Relations ({selectedItem.data.selfLoopCount})</p>
                {selectedItem.data.selfLoopEdges?.map((loop, i) => (
                  <div key={i} style={{ borderTop: '1px solid var(--gray-700)', paddingTop: 6, marginTop: 6 }}>
                    <p style={{ margin: '0 0 4px', color: 'var(--gray-400)' }}>#{i + 1} {loop.name || loop.fact_type || 'RELATED'}</p>
                    {loop.fact && <p style={{ margin: 0, color: 'var(--gray-500)', fontSize: 11 }}>{loop.fact}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ margin: 0, color: 'var(--gray-300)', fontWeight: 600 }}>
                  {selectedItem.data.source_name} → {selectedItem.data.name || 'RELATED_TO'} → {selectedItem.data.target_name}
                </p>
                {selectedItem.data.fact && <DetailRow label="Fact" value={selectedItem.data.fact} />}
                {selectedItem.data.fact_type && <DetailRow label="Type" value={selectedItem.data.fact_type} />}
                {selectedItem.data.created_at && <DetailRow label="Created" value={formatDateTime(selectedItem.data.created_at)} />}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Legend */}
      {graphData && entityTypes.length > 0 && (
        <div style={{ padding: '8px 14px', borderTop: '1px solid var(--gray-700)', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', flexShrink: 0 }}>
          <span style={{ fontSize: 10, color: 'var(--gray-500)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>TYPES</span>
          {entityTypes.map(t => (
            <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: t.color, flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>{t.name}</span>
            </div>
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Edge Labels</span>
            <label style={{ position: 'relative', display: 'inline-block', width: 28, height: 16, cursor: 'pointer' }}>
              <input type="checkbox" checked={showEdgeLabels} onChange={e => setShowEdgeLabels(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
              <span style={{
                position: 'absolute', inset: 0, background: showEdgeLabels ? 'var(--orange)' : 'var(--gray-600)',
                borderRadius: 8, transition: 'background 0.2s',
              }}>
                <span style={{
                  position: 'absolute', top: 2, left: showEdgeLabels ? 14 : 2,
                  width: 12, height: 12, background: '#fff', borderRadius: '50%', transition: 'left 0.2s',
                }} />
              </span>
            </label>
          </div>
        </div>
      )}
    </div>
  )
}

function DetailRow({ label, value, mono }) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <span style={{ color: 'var(--gray-500)', minWidth: 60, flexShrink: 0 }}>{label}:</span>
      <span style={{ color: 'var(--gray-300)', fontFamily: mono ? 'var(--font-mono)' : undefined, fontSize: mono ? 10 : undefined, wordBreak: 'break-all' }}>{value}</span>
    </div>
  )
}
