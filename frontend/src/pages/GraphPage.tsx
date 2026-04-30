import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { graphApi } from '../services/api';
import type { CytoscapeGraph } from '../types';
import GraphViewer from '../components/GraphViewer/GraphViewer';
import GlassCard from '../components/common/GlassCard';
import { Network, Search, ZoomIn, ZoomOut, Maximize2, Filter, ChevronRight, X, Users, CreditCard, AlertTriangle, Globe, Layers, Activity, Hash, TrendingUp } from 'lucide-react';

export default function GraphPage() {
  const [graphData, setGraphData] = useState<CytoscapeGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [searchId, setSearchId] = useState('');
  const [maxNodes, setMaxNodes] = useState(300);
  const [showPanel, setShowPanel] = useState(true);
  const [riskFilter, setRiskFilter] = useState<string>('all');

  const loadFullGraph = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await graphApi.export(maxNodes);
      setGraphData(data);
      setSelectedNode(null);
    } catch {
      setError('Graph not available. Run the pipeline from Dashboard first.');
    } finally {
      setLoading(false);
    }
  }, [maxNodes]);

  const loadSubgraph = useCallback(async (nodeId: string) => {
    setLoading(true);
    try {
      const data = await graphApi.subgraph(nodeId, 1);
      setGraphData(data);
      setSelectedNode(nodeId);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  const selectedNodeData = graphData?.nodes.find(n => n.data.id === selectedNode)?.data;
  const connectedEdges = graphData?.edges.filter(e => e.data.source === selectedNode || e.data.target === selectedNode) || [];

  const clientCount = graphData?.nodes.filter(n => n.data.node_type === 'client').length ?? 0;
  const cardCount = graphData?.nodes.filter(n => n.data.node_type === 'card').length ?? 0;
  const exposedCount = graphData?.nodes.filter(n => n.data.dark_web_exposure).length ?? 0;

  return (
    <div className="h-[calc(100vh-3.5rem)] flex bg-[#060910]">
      {/* Left control panel */}
      <motion.div initial={{ x: -8, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
        className="w-64 flex-shrink-0 border-r border-[#162033] bg-[#0a0e17] flex flex-col">
        <div className="p-4 border-b border-[#162033]">
          <div className="flex items-center gap-2 mb-3">
            <Network size={14} className="text-blue-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Graph Controls</span>
          </div>
          <button onClick={loadFullGraph} disabled={loading}
            className="soc-btn-primary w-full flex items-center justify-center gap-2 text-xs py-2.5">
            {loading ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Network size={13} />}
            {loading ? 'Loading...' : 'Load Graph'}
          </button>
        </div>

        <div className="p-4 border-b border-[#162033] space-y-3">
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">Max Nodes</label>
            <input type="number" value={maxNodes} onChange={e => setMaxNodes(Number(e.target.value))}
              className="soc-input w-full text-xs" min={10} max={2000} />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">Search Node</label>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type="text" value={searchId} onChange={e => setSearchId(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchId && loadSubgraph(searchId)}
                className="soc-input w-full text-xs pl-7" placeholder="Node ID..." />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">Risk Filter</label>
            <select value={riskFilter} onChange={e => setRiskFilter(e.target.value)}
              className="soc-input w-full text-xs appearance-none cursor-pointer">
              <option value="all">All Nodes</option>
              <option value="high">High Risk Only</option>
              <option value="exposed">Dark Web Exposed</option>
              <option value="shared">Shared Cards</option>
            </select>
          </div>
        </div>

        {/* Legend */}
        <div className="p-4 border-b border-[#162033]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5 block">Node Legend</span>
          <div className="space-y-2">
            {[
              { color: 'bg-emerald-500', shape: 'rounded-full', label: 'Client Node', shadow: '' },
              { color: 'bg-blue-500', shape: 'rounded-sm rotate-45', label: 'Card Node', shadow: '' },
              { color: 'bg-red-500', shape: 'rounded-sm rotate-45', label: 'Dark Web Exposed', shadow: 'shadow-[0_0_6px_rgba(239,68,68,0.4)]' },
              { color: 'bg-amber-500', shape: 'rounded-full', label: 'High Centrality', shadow: 'shadow-[0_0_6px_rgba(245,158,11,0.4)]' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-2.5 group">
                <span className={`w-3 h-3 ${l.color} ${l.shape} ${l.shadow} inline-block flex-shrink-0 transition-shadow group-hover:shadow-lg`} />
                <span className="text-[11px] text-slate-400 group-hover:text-slate-300 transition-colors">{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        {graphData && (
          <div className="p-4 mt-auto">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5 block">Graph Stats</span>
            <div className="space-y-1.5 text-[11px]">
              {[
                { label: 'Nodes', value: graphData.nodes.length, color: 'text-slate-300' },
                { label: 'Edges', value: graphData.edges.length, color: 'text-slate-300' },
                { label: 'Clients', value: clientCount, color: 'text-emerald-400' },
                { label: 'Cards', value: cardCount, color: 'text-blue-400' },
                { label: 'Exposed', value: exposedCount, color: 'text-red-400' },
              ].map(s => (
                <div key={s.label} className="flex justify-between">
                  <span className="text-slate-500">{s.label}</span>
                  <span className={`${s.color} font-mono font-medium`}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Main graph area */}
      <div className="flex-1 relative bg-[#060910]">
        {error && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 flex items-center gap-2 backdrop-blur-xl">
            <AlertTriangle size={14} /> {error}
          </motion.div>
        )}

        {/* Toolbar */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-1">
          {[
            { icon: ZoomIn, title: 'Zoom In' },
            { icon: ZoomOut, title: 'Zoom Out' },
            { icon: Maximize2, title: 'Fit' },
            { icon: Layers, title: 'Toggle Panel', onClick: () => setShowPanel(!showPanel) },
          ].map(btn => (
            <button key={btn.title} onClick={btn.onClick} title={btn.title}
              className="p-2 bg-[#0e1520]/90 backdrop-blur-xl border border-[#162033] rounded-lg text-slate-400 hover:text-white hover:border-blue-500/30 hover:shadow-[0_0_15px_rgba(59,130,246,0.08)] transition-all">
              <btn.icon size={14} />
            </button>
          ))}
        </div>

        <div className="absolute inset-0 grid-bg opacity-10" />
        <div className="absolute inset-0 dot-matrix opacity-5" />

        {graphData ? (
          <GraphViewer data={graphData} onNodeClick={setSelectedNode} onNodeDoubleClick={loadSubgraph} selectedNode={selectedNode} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
            <div className="w-20 h-20 rounded-2xl bg-blue-500/5 border border-blue-500/10 flex items-center justify-center">
              <Network size={36} className="text-slate-700" />
            </div>
            <div className="text-center">
              <p className="text-sm text-slate-500 mb-1">Load the bipartite graph to begin exploration</p>
              <p className="text-xs text-slate-600 font-mono">G = (V<sub>c</sub> ∪ V<sub>k</sub>, E) — Client-Card Identity Network</p>
            </div>
          </div>
        )}
      </div>

      {/* Right intelligence drawer */}
      <AnimatePresence>
        {showPanel && selectedNodeData && (
          <motion.div
            initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 20, opacity: 0 }}
            className="w-80 flex-shrink-0 border-l border-[#162033] bg-[#0a0e17] overflow-y-auto"
          >
            <div className="p-4 border-b border-[#162033] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={12} className="text-cyan-400 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Node Intelligence</span>
              </div>
              <button onClick={() => setShowPanel(false)} className="text-slate-500 hover:text-slate-300 transition-colors"><X size={14} /></button>
            </div>

            <div className="p-4 space-y-4">
              {/* Node header */}
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  selectedNodeData.node_type === 'card'
                    ? 'bg-blue-500/15 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]'
                    : 'bg-emerald-500/15 border border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]'
                }`}>
                  {selectedNodeData.node_type === 'card' ? <CreditCard size={18} className="text-blue-400" /> : <Users size={18} className="text-emerald-400" />}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{String(selectedNodeData.node_type).toUpperCase()} NODE</p>
                  <p className="text-[10px] text-slate-500 font-mono">{String(selectedNodeData.id).substring(0, 20)}...</p>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Degree', value: String(selectedNodeData.degree), color: 'text-white', icon: Hash },
                  { label: 'Centrality', value: Number(selectedNodeData.degree_centrality).toFixed(4), color: 'text-cyan-400', icon: TrendingUp },
                ].map(m => (
                  <div key={m.label} className="p-2.5 rounded-lg bg-white/[0.02] border border-[#162033] hover:border-blue-500/15 transition-all">
                    <div className="flex items-center gap-1 mb-1">
                      <m.icon size={9} className="text-slate-600" />
                      <p className="text-[9px] uppercase tracking-wider text-slate-500">{m.label}</p>
                    </div>
                    <p className={`text-lg font-bold font-mono ${m.color}`}>{m.value}</p>
                  </div>
                ))}
              </div>

              {selectedNodeData.node_type === 'card' && (
                <div className="space-y-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Card Metadata</span>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-[#162033] space-y-2">
                    {[
                      { k: 'Brand', v: String(selectedNodeData.card_brand || '--') },
                      { k: 'Type', v: String(selectedNodeData.card_type || '--') },
                      { k: 'Credit Limit', v: `$${Number(selectedNodeData.credit_limit || 0).toLocaleString()}` },
                    ].map(m => (
                      <div key={m.k} className="flex justify-between text-[11px]">
                        <span className="text-slate-500">{m.k}</span>
                        <span className="text-slate-300 font-mono">{m.v}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-[11px] pt-1 border-t border-[#162033]">
                      <span className="text-slate-500">Breach Exposure</span>
                      {selectedNodeData.dark_web_exposure ? (
                        <span className="soc-badge-high text-[9px] flex items-center gap-1"><Globe size={9} /> EXPOSED</span>
                      ) : (
                        <span className="soc-badge bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 text-[9px]">CLEAN</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Connected entities */}
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Connected Entities ({connectedEdges.length})
                </span>
                <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                  {connectedEdges.map((e, i) => {
                    const targetId = e.data.source === selectedNode ? e.data.target : e.data.source;
                    const targetNode = graphData?.nodes.find(n => n.data.id === targetId);
                    return (
                      <motion.button key={i}
                        initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        onClick={() => setSelectedNode(targetId)}
                        className="w-full flex items-center gap-2 p-2 rounded-lg bg-white/[0.02] border border-[#162033] hover:border-blue-500/20 hover:bg-white/[0.04] transition-all text-left group">
                        {targetNode?.data.node_type === 'card' ? <CreditCard size={11} className="text-blue-400" /> : <Users size={11} className="text-emerald-400" />}
                        <span className="text-[10px] font-mono text-slate-400 truncate">{targetId.substring(0, 20)}...</span>
                        <ChevronRight size={10} className="text-slate-600 ml-auto flex-shrink-0 group-hover:text-blue-400 transition-colors" />
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-[#162033]">
                <button onClick={() => loadSubgraph(selectedNode!)}
                  className="w-full soc-btn-primary text-xs py-2.5 flex items-center justify-center gap-2">
                  <Filter size={12} /> Expand Neighborhood
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
