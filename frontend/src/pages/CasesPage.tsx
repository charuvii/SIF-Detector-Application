import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fraudApi, secureApi } from '../services/api';
import { useAuth } from '../store/auth';
import type { FraudAlert, DecryptResponse } from '../types';
import { FileSearch, Filter, ChevronRight, CreditCard, Users, AlertTriangle, Globe, Lock, Unlock, ShieldCheck, ShieldX, TrendingUp, Hash, Layers, Activity } from 'lucide-react';
import GlassCard from '../components/common/GlassCard';
import { ScanLine } from '../components/common/AnimatedBg';

export default function CasesPage() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<FraudAlert | null>(null);
  const [decryptResults, setDecryptResults] = useState<Record<string, DecryptResponse>>({});

  useEffect(() => {
    setLoading(true);
    fraudApi.alerts(filter || undefined)
      .then(data => { setAlerts(data); if (data.length > 0 && !selected) setSelected(data[0]); })
      .catch(() => setError('Run detection pipeline first'))
      .finally(() => setLoading(false));
  }, [filter]);

  const handleDecrypt = async (cardToken: string) => {
    const result = await secureApi.decrypt(cardToken);
    setDecryptResults(prev => ({ ...prev, [cardToken]: result }));
  };

  const riskColor = (band: string) => ({
    high: { bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400', dot: 'bg-red-500', glow: 'shadow-[0_0_15px_rgba(239,68,68,0.08)]' },
    medium: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400', dot: 'bg-amber-500', glow: '' },
    low: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-500', glow: '' },
  }[band] || { bg: 'bg-slate-500/10', border: 'border-slate-500/20', text: 'text-slate-400', dot: 'bg-slate-500', glow: '' });

  return (
    <div className="h-[calc(100vh-3.5rem)] flex bg-[#060910]">
      {/* Left: Case queue */}
      <div className="w-80 lg:w-96 flex-shrink-0 border-r border-[#162033] bg-[#0a0e17] flex flex-col">
        <div className="p-4 border-b border-[#162033]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileSearch size={14} className="text-blue-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Investigation Queue</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">{alerts.length} cases</span>
          </div>
          <div className="flex gap-1">
            {['', 'high', 'medium'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`flex-1 px-2 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition-all duration-200 ${
                  filter === f ? 'bg-blue-500/15 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.08)]' : 'text-slate-500 hover:text-slate-300 border border-transparent hover:bg-white/[0.02]'
                }`}>
                {f || 'All'}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-4 text-xs text-red-400 flex items-center gap-2">
            <AlertTriangle size={12} /> {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="p-8 flex justify-center">
              <div className="w-5 h-5 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
            </div>
          )}
          {alerts.map((alert, idx) => {
            const rc = riskColor(alert.risk_band);
            const isSelected = selected?.card_token === alert.card_token;
            return (
              <motion.button key={alert.card_token}
                initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.02 }}
                onClick={() => setSelected(alert)}
                className={`w-full text-left p-3.5 border-b border-[#162033]/60 transition-all duration-200 ${
                  isSelected ? 'bg-blue-500/5 border-l-2 border-l-blue-500 ' + rc.glow : 'hover:bg-white/[0.02] border-l-2 border-l-transparent'
                }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${rc.dot} ${alert.risk_band === 'high' ? 'animate-pulse' : ''}`} />
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${rc.text}`}>R = {alert.risk_score}</span>
                  </div>
                  <ChevronRight size={12} className={`transition-colors ${isSelected ? 'text-blue-400' : 'text-slate-600'}`} />
                </div>
                <p className="text-xs font-mono text-slate-400 truncate">{alert.card_token.substring(0, 24)}...</p>
                <div className="flex items-center gap-3 mt-1.5 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><Users size={9} /> {alert.client_degree}</span>
                  <span className="flex items-center gap-1"><CreditCard size={9} /> {alert.card_brand}</span>
                  {alert.dark_web_exposure && <span className="flex items-center gap-1 text-red-400"><Globe size={9} /> Exposed</span>}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Right: Case detail */}
      <div className="flex-1 overflow-y-auto p-6 relative">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div key={selected.card_token} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-4xl mx-auto space-y-5">
              {/* Case header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className={`soc-badge ${riskColor(selected.risk_band).bg} ${riskColor(selected.risk_band).text} border ${riskColor(selected.risk_band).border} text-xs`}>
                      {selected.risk_band.toUpperCase()} RISK — R(k) = {selected.risk_score}
                    </span>
                    {selected.dark_web_exposure && (
                      <span className="soc-badge-high flex items-center gap-1"><Globe size={10} /> BREACH EXPOSED</span>
                    )}
                  </div>
                  <p className="text-sm font-mono text-slate-500 mt-1">{selected.card_token}</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
                  <Activity size={10} className="animate-pulse" /> LIVE
                </div>
              </div>

              {/* Evidence metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Risk Score', value: `R(k) = ${selected.risk_score}`, icon: AlertTriangle, color: 'text-red-400', glow: selected.risk_score >= 5 ? 'red' : 'blue' as const },
                  { label: 'Client Links', value: selected.client_degree.toString(), icon: Users, color: 'text-blue-400', glow: 'blue' as const },
                  { label: 'Centrality', value: selected.degree_centrality.toFixed(4), icon: TrendingUp, color: 'text-cyan-400', glow: 'cyan' as const },
                  { label: 'Credit Limit', value: `$${selected.credit_limit.toLocaleString()}`, icon: CreditCard, color: 'text-emerald-400', glow: 'blue' as const },
                ].map((m, i) => (
                  <GlassCard key={m.label} className="p-3 group" hover glow={m.glow} delay={i * 0.05}
                    breathe={m.label === 'Risk Score' && selected.risk_score >= 5}>
                    <div className="flex items-center gap-1.5 mb-2">
                      <m.icon size={12} className="text-slate-500 group-hover:text-slate-400 transition-colors" />
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{m.label}</span>
                    </div>
                    <p className={`text-lg font-bold font-mono ${m.color}`}>{m.value}</p>
                  </GlassCard>
                ))}
              </div>

              {/* Explainability */}
              <GlassCard className="p-5 relative overflow-hidden">
                <ScanLine />
                <div className="flex items-center gap-2 mb-3">
                  <Layers size={14} className="text-violet-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Rule-Based Explanation</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{selected.explanation}</p>
                <div className="mt-3 flex gap-2 flex-wrap">
                  {selected.client_degree > 1 && (
                    <motion.span initial={{ scale: 0.9 }} animate={{ scale: 1 }}
                      className="soc-badge-medium flex items-center gap-1"><Hash size={9} /> Rule 1: Shared Card (deg &gt; 1)</motion.span>
                  )}
                  {selected.dark_web_exposure && (
                    <motion.span initial={{ scale: 0.9 }} animate={{ scale: 1 }} transition={{ delay: 0.1 }}
                      className="soc-badge-high flex items-center gap-1"><Globe size={9} /> Rule 2: Breach Exposure</motion.span>
                  )}
                </div>
              </GlassCard>

              {/* Connected identities */}
              <GlassCard className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Users size={14} className="text-emerald-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Connected Client Identities ({selected.connected_clients.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {selected.connected_clients.map((cid, i) => (
                    <motion.div key={cid}
                      initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                      className="flex items-center gap-2 p-2.5 rounded-lg bg-white/[0.02] border border-[#162033] hover:border-emerald-500/15 transition-all">
                      <Users size={12} className="text-emerald-400 flex-shrink-0" />
                      <span className="text-[11px] font-mono text-slate-400 truncate">{cid}</span>
                    </motion.div>
                  ))}
                </div>
              </GlassCard>

              {/* Card metadata + Decryption */}
              <GlassCard className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard size={14} className="text-blue-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Card Details & Secure Access</span>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">Brand</span><span className="text-slate-300 font-mono">{selected.card_brand}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Type</span><span className="text-slate-300 font-mono">{selected.card_type}</span></div>
                </div>

                {decryptResults[selected.card_token] ? (
                  <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
                    className={`p-4 rounded-lg border ${
                      decryptResults[selected.card_token].access_granted
                        ? 'bg-emerald-500/5 border-emerald-500/20 shadow-[0_0_20px_rgba(52,211,153,0.06)]'
                        : 'bg-red-500/5 border-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.06)]'
                    }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {decryptResults[selected.card_token].access_granted
                        ? <><ShieldCheck size={14} className="text-emerald-400" /><span className="text-xs font-semibold text-emerald-400">DECRYPTION AUTHORIZED</span></>
                        : <><ShieldX size={14} className="text-red-400" /><span className="text-xs font-semibold text-red-400">ACCESS DENIED — ABAC POLICY</span></>
                      }
                    </div>
                    <p className="text-lg font-mono font-bold text-white mb-1">{decryptResults[selected.card_token].card_number}</p>
                    <p className="text-[11px] text-slate-400">{decryptResults[selected.card_token].message}</p>
                  </motion.div>
                ) : (
                  <button onClick={() => handleDecrypt(selected.card_token)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-600/10 border border-amber-500/20 rounded-lg text-sm font-medium text-amber-400 hover:bg-amber-600/20 hover:shadow-[0_0_25px_rgba(245,158,11,0.08)] transition-all duration-300">
                    {user?.role === 'viewer' ? <Lock size={14} /> : <Unlock size={14} />}
                    Request Decryption
                    <span className="text-[10px] opacity-60 font-mono">({user?.role})</span>
                  </button>
                )}
              </GlassCard>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-500/5 border border-[#162033] flex items-center justify-center">
                <FileSearch size={32} className="text-slate-700" />
              </div>
              <p className="text-sm">Select a case from the investigation queue</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
