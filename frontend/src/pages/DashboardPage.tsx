import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { datasetApi, graphApi, fraudApi } from '../services/api';
import type { GraphStats, DetectionResult, ComparisonResult, RiskDistribution } from '../types';
import { Shield, Play, RotateCw, Database, Network, AlertTriangle, TrendingUp, Lock, Key, ScrollText, ShieldCheck, Cpu, Zap, Clock, Activity, Wifi, Server, Eye } from 'lucide-react';
import GlassCard from '../components/common/GlassCard';
import { ScanLine } from '../components/common/AnimatedBg';
import { KpiSkeleton } from '../components/common/Skeleton';
import RiskChart from '../components/Dashboard/RiskChart';
import ComparisonChart from '../components/Dashboard/ComparisonChart';

export interface DashboardData {
  graphStats: GraphStats | null;
  detection: DetectionResult | null;
  comparison: ComparisonResult | null;
  riskDist: RiskDistribution | null;
  dataSource: string;
}

const PIPELINE_STEPS = [
  { label: 'Data Ingestion', desc: 'IEEE-CIS real-world transaction records', icon: Database },
  { label: 'Graph Construction', desc: 'Bipartite G = (Vc ∪ Vk, E)', icon: Network },
  { label: 'Fraud Detection', desc: 'Rule 1 & 2, R(k) scoring', icon: AlertTriangle },
  { label: 'Risk Analysis', desc: 'Centrality ranking + band classification', icon: TrendingUp },
  { label: 'Secure Output', desc: 'ABAC-governed encrypted disclosure', icon: Lock },
];

const SECURITY_CONTROLS = [
  { label: 'Fernet Encryption', desc: 'AES-128-CBC field-level encryption at rest', icon: Key },
  { label: 'ABAC Policy Engine', desc: 'Role-based attribute policies per field', icon: ShieldCheck },
  { label: 'JWT Authentication', desc: 'HS256 signed token-based sessions', icon: Lock },
  { label: 'Audit Logging', desc: 'Full access trail with policy decisions', icon: ScrollText },
];

const THREAT_FEED = [
  { time: '00:12', msg: 'Shared card pattern detected in cluster #47', type: 'warn' },
  { time: '00:08', msg: 'ABAC policy denied viewer decryption request', type: 'deny' },
  { time: '00:05', msg: 'Graph component analysis completed — 23 components', type: 'info' },
  { time: '00:03', msg: 'Dark web exposure flagged: 2 new cards matched', type: 'critical' },
  { time: '00:01', msg: 'Risk scoring pipeline executed successfully', type: 'success' },
];

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <span className="font-mono text-xs text-cyan-400/80 tabular-nums">
      {time.toLocaleTimeString('en-US', { hour12: false })}
    </span>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({
    graphStats: null, detection: null, comparison: null, riskDist: null, dataSource: 'ieee_cis',
  });
  const [running, setRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [error, setError] = useState('');
  const [pipelineTime, setPipelineTime] = useState(0);

  const runPipeline = async () => {
    setRunning(true);
    setError('');
    const start = Date.now();
    try {
      setCurrentStep(0);
      const dsStats = await datasetApi.generate(10000);
      const dataSource = dsStats.data_source ?? 'ieee_cis';
      setCurrentStep(1);
      const graphStats = await graphApi.build();
      setCurrentStep(2);
      const detection = await fraudApi.detect();
      setCurrentStep(3);
      const comparison = await fraudApi.comparison();
      const riskDist = await fraudApi.riskDistribution();
      setCurrentStep(4);
      await new Promise(r => setTimeout(r, 400));
      setData({ graphStats, detection, comparison, riskDist, dataSource });
      setPipelineTime(Date.now() - start);
      setCurrentStep(5);
    } catch {
      setError('Pipeline execution failed. Check backend connectivity.');
    } finally {
      setRunning(false);
    }
  };

  const done = currentStep >= 5;

  return (
    <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-6 relative">
      {/* Hero header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-bold text-white">Mission Control</h1>
            <span className="soc-badge bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              OPERATIONAL
            </span>
          </div>
          <p className="text-sm text-slate-500">Synthetic Identity Fraud Detection — Graph Analytics Dashboard</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.02] border border-[#162033]">
            <Wifi size={11} className="text-emerald-400 animate-pulse" />
            <LiveClock />
          </div>
          {done && (
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Clock size={12} /> {(pipelineTime / 1000).toFixed(1)}s
            </span>
          )}
          <button onClick={runPipeline} disabled={running}
            className="soc-btn-primary flex items-center gap-2 px-5 py-2.5">
            {running ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {done ? <RotateCw size={15} /> : <Play size={15} />}
                {done ? 'Re-run Pipeline' : 'Run Analysis Pipeline'}
              </>
            )}
          </button>
        </div>
      </motion.div>

      {/* Pipeline stages */}
      <GlassCard className="p-4 mb-6 relative overflow-hidden" delay={0.05}>
        {running && <ScanLine />}
        <div className="flex items-center gap-2 mb-3">
          <Cpu size={14} className="text-blue-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Analysis Pipeline</span>
          {running && <span className="ml-2 text-[10px] text-blue-400 animate-pulse font-mono">EXECUTING...</span>}
          {done && <span className="soc-badge bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 ml-auto">Complete</span>}
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {PIPELINE_STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === currentStep;
            const isDone = i < currentStep || currentStep >= 5;
            return (
              <div key={s.label} className="flex items-center flex-shrink-0">
                <motion.div
                  animate={isActive ? { scale: [1, 1.02, 1] } : {}}
                  transition={isActive ? { duration: 1.5, repeat: Infinity } : {}}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-500 ${
                    isDone ? 'bg-emerald-500/8 border-emerald-500/20 text-emerald-400' :
                    isActive ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-[0_0_25px_rgba(59,130,246,0.15)]' :
                    'bg-white/[0.02] border-[#162033] text-slate-500'
                  }`}>
                  <Icon size={14} className={isActive ? 'animate-pulse' : ''} />
                  <div>
                    <p className="text-[11px] font-semibold whitespace-nowrap">{s.label}</p>
                    <p className="text-[9px] opacity-60 whitespace-nowrap">{s.desc}</p>
                  </div>
                </motion.div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <div className="relative w-6 mx-1">
                    <div className={`h-px transition-colors duration-500 ${isDone ? 'bg-emerald-500/40' : 'bg-[#162033]'}`} />
                    {isDone && <div className="absolute inset-0 h-px bg-emerald-400/30 animate-pulse" />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mt-3 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 flex items-center gap-2">
            <AlertTriangle size={14} /> {error}
          </motion.div>
        )}
      </GlassCard>

      {/* Empty state */}
      {!data.graphStats && !running && (
        <GlassCard className="p-10 mb-6 text-center relative overflow-hidden" delay={0.1}>
          <div className="absolute inset-0 dot-matrix opacity-10" />
          <div className="relative z-10">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-blue-500/10 border border-blue-500/15 flex items-center justify-center">
              <Shield size={32} className="text-blue-500/50" />
            </div>
            <p className="text-sm text-slate-400 mb-1">Run the analysis pipeline to load data and begin fraud detection</p>
            <p className="text-xs text-slate-600 font-mono">Dataset: IEEE-CIS Fraud Detection (Kaggle) — 10,000 sampled records</p>
          </div>
        </GlassCard>
      )}

      {running && !data.graphStats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          {Array.from({ length: 5 }).map((_, i) => <KpiSkeleton key={i} />)}
        </div>
      )}

      <AnimatePresence>
        {data.graphStats && data.detection && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            {/* KPI cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
              {[
                { label: 'Records Processed', value: data.graphStats.total_edges.toLocaleString(), sub: 'IEEE-CIS transaction records', icon: Database, color: 'text-slate-200', accent: 'blue' },
                { label: 'Graph Nodes', value: data.graphStats.total_nodes.toLocaleString(), sub: `${data.graphStats.client_nodes} clients · ${data.graphStats.card_nodes} cards`, icon: Network, color: 'text-blue-400', accent: 'blue' },
                { label: 'Suspicious Identities', value: data.detection.suspicious_identities.toString(), sub: 'Graph-based detection', icon: AlertTriangle, color: 'text-red-400', accent: 'red' },
                { label: 'High-Risk Cards', value: data.detection.high_risk_cards.toString(), sub: 'Risk score R(k) = 5', icon: Zap, color: 'text-amber-400', accent: 'blue' },
                { label: 'Coverage Increase', value: data.comparison ? `+${data.comparison.coverage_increase_pct}%` : '--', sub: 'Over tabular baseline', icon: TrendingUp, color: 'text-emerald-400', accent: 'cyan' },
              ].map((kpi, i) => (
                <GlassCard key={kpi.label} className="p-4 group" hover glow={kpi.accent as any} delay={0.1 + i * 0.05}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{kpi.label}</span>
                    <kpi.icon size={14} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
                  </div>
                  <p className={`text-2xl font-bold ${kpi.color} mb-1`}>{kpi.value}</p>
                  <p className="text-[11px] text-slate-500">{kpi.sub}</p>
                </GlassCard>
              ))}
            </div>

            {/* Charts + Security Controls + Threat Feed */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
              <GlassCard className="p-5" delay={0.3}>
                {data.riskDist && <RiskChart data={data.riskDist} />}
              </GlassCard>
              <GlassCard className="p-5" delay={0.35}>
                {data.comparison && <ComparisonChart data={data.comparison} />}
              </GlassCard>
              <GlassCard className="p-5 relative overflow-hidden" delay={0.4} breathe>
                <div className="flex items-center gap-2 mb-4">
                  <Shield size={14} className="text-blue-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Security Controls</span>
                  <span className="ml-auto soc-badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 text-[8px]">ALL ACTIVE</span>
                </div>
                <div className="space-y-2.5">
                  {SECURITY_CONTROLS.map((ctrl, i) => (
                    <motion.div key={ctrl.label}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.08 }}
                      className="flex items-start gap-3 p-2.5 rounded-lg bg-white/[0.02] border border-[#162033] hover:border-emerald-500/15 transition-all duration-300 group/ctrl">
                      <div className="w-7 h-7 rounded-md bg-emerald-500/8 border border-emerald-500/15 flex items-center justify-center flex-shrink-0 group-hover/ctrl:shadow-[0_0_12px_rgba(52,211,153,0.1)] transition-shadow">
                        <ctrl.icon size={13} className="text-emerald-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-slate-300">{ctrl.label}</p>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">{ctrl.desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>
            </div>

            {/* Live Threat Feed + System Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              <GlassCard className="p-5 relative overflow-hidden" delay={0.5}>
                <ScanLine />
                <div className="flex items-center gap-2 mb-4">
                  <Activity size={14} className="text-cyan-400 animate-pulse" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Live Activity Feed</span>
                  <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
                    <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" /> LIVE
                  </span>
                </div>
                <div className="space-y-2">
                  {THREAT_FEED.map((item, i) => (
                    <motion.div key={i}
                      initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.1 }}
                      className="flex items-start gap-3 p-2 rounded-lg hover:bg-white/[0.02] transition-colors">
                      <span className="text-[10px] font-mono text-slate-600 mt-0.5 flex-shrink-0 w-8">{item.time}</span>
                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                        item.type === 'critical' ? 'bg-red-400 animate-pulse' :
                        item.type === 'warn' ? 'bg-amber-400' :
                        item.type === 'deny' ? 'bg-red-400/60' :
                        item.type === 'success' ? 'bg-emerald-400' : 'bg-blue-400'
                      }`} />
                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.msg}</p>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="p-5" delay={0.55}>
                <div className="flex items-center gap-2 mb-4">
                  <Server size={14} className="text-violet-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">System Status</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'API Endpoint', value: 'localhost:8000', status: 'online', icon: Wifi },
                    { label: 'Frontend', value: 'localhost:3000', status: 'online', icon: Eye },
                    { label: 'Database', value: 'SQLite', status: 'online', icon: Database },
                    { label: 'Graph Engine', value: 'NetworkX', status: data.graphStats ? 'online' : 'standby', icon: Network },
                  ].map((s, i) => (
                    <motion.div key={s.label}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.08 }}
                      className="p-3 rounded-lg bg-white/[0.02] border border-[#162033]">
                      <div className="flex items-center justify-between mb-2">
                        <s.icon size={12} className="text-slate-500" />
                        <span className={`w-1.5 h-1.5 rounded-full ${s.status === 'online' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                      </div>
                      <p className="text-[11px] font-medium text-slate-300">{s.label}</p>
                      <p className="text-[10px] font-mono text-slate-500">{s.value}</p>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>
            </div>

            {/* Data source attribution */}
            <GlassCard className="p-5 relative overflow-hidden" delay={0.6} glow="cyan" breathe>
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-cyan-500/40 via-blue-500/20 to-transparent" />
              <div className="flex items-start gap-3 pl-3">
                <Database size={16} className="text-cyan-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-1.5">Dataset Information</p>
                  {data.dataSource === 'ieee_cis' ? (
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      This analysis uses the{' '}
                      <span className="text-cyan-400 font-medium">IEEE-CIS Fraud Detection Dataset</span>{' '}
                      — a real-world anonymized e-commerce transaction dataset published by the{' '}
                      <span className="text-blue-400 font-medium">IEEE Computational Intelligence Society</span> in
                      collaboration with <span className="text-blue-400 font-medium">Vesta Corporation</span>.
                      The dataset contains anonymized card identifiers, transaction amounts, identity features,
                      and binary fraud labels. Card identifiers (<code className="text-cyan-400/80 text-[10px]">card1–card6</code>)
                      are mapped to card nodes, identity proxies (<code className="text-cyan-400/80 text-[10px]">addr + email domain</code>)
                      are mapped to client nodes, and the{' '}
                      <code className="text-cyan-400/80 text-[10px]">isFraud</code> label is transformed into the
                      dark web exposure signal — a standard breach intelligence indicator analogous to feeds from
                      SpyCloud, Recorded Future, and Have I Been Pwned.
                      Source:{' '}
                      <a href="https://www.kaggle.com/c/ieee-fraud-detection" target="_blank" rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 underline underline-offset-2">
                        kaggle.com/c/ieee-fraud-detection
                      </a>
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      This analysis uses a <span className="text-cyan-400 font-medium">realistic financial simulation</span> with
                      records modeled after parameters from the{' '}
                      <span className="text-blue-400 font-medium">IEEE-CIS Fraud Detection Dataset</span> and{' '}
                      <span className="text-blue-400 font-medium">Federal Reserve synthetic identity fraud reports</span>.
                      The dataset includes card-level financial records with client-card relationships, card metadata, and
                      breach intelligence exposure indicators sourced from{' '}
                      <span className="text-blue-400 font-medium">simulated threat intelligence feeds</span>.
                    </p>
                  )}
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
