import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { secureApi } from '../services/api';
import { useAuth } from '../store/auth';
import type { AuditLogEntry } from '../types';
import { ScrollText, ShieldCheck, ShieldX, Clock, User, Search, ChevronLeft, ChevronRight, Lock, Filter, Activity, BarChart3, AlertTriangle } from 'lucide-react';
import GlassCard from '../components/common/GlassCard';
import { ScanLine } from '../components/common/AnimatedBg';

export default function AuditPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const canView = user?.role === 'fraud_analyst' || user?.role === 'auditor';

  useEffect(() => {
    if (!canView) return;
    setLoading(true);
    secureApi.auditLog(page)
      .then(setLogs)
      .catch(() => setError('Failed to load audit trail'))
      .finally(() => setLoading(false));
  }, [page, canView]);

  const grantedCount = logs.filter(l => l.policy_result).length;
  const deniedCount = logs.filter(l => !l.policy_result).length;
  const grantRate = logs.length > 0 ? Math.round((grantedCount / logs.length) * 100) : 0;

  const filteredLogs = searchTerm
    ? logs.filter(l => l.username.includes(searchTerm) || l.resource_id.includes(searchTerm) || l.action.includes(searchTerm))
    : logs;

  if (!canView) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-8">
        <GlassCard className="p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 dot-matrix opacity-5" />
          <div className="relative z-10">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/8 border border-red-500/15 flex items-center justify-center">
              <Lock size={32} className="text-red-500/50" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">Access Restricted</h2>
            <p className="text-sm text-slate-400 mb-1">
              Your clearance level (<span className="font-mono text-slate-300">{user?.role}</span>) does not permit audit log access.
            </p>
            <p className="text-xs text-slate-500">
              Required: <span className="text-blue-400 font-mono">fraud_analyst</span> or <span className="text-blue-400 font-mono">auditor</span> role
            </p>
            <p className="text-xs text-slate-600 mt-4 font-mono">Policy: ABAC Equation (3) — (role=fraud_analyst) ∨ (role=auditor)</p>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ScrollText size={18} className="text-blue-400" />
              <h1 className="text-xl font-bold text-white">Compliance Audit Trail</h1>
            </div>
            <p className="text-sm text-slate-500">Complete record of all encrypted field access requests and ABAC policy decisions</p>
          </div>
          <div className="hidden md:flex items-center gap-2 text-[10px] text-emerald-400 font-mono">
            <Activity size={10} className="animate-pulse" /> MONITORING
          </div>
        </div>

        {/* Summary metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <GlassCard className="p-4" delay={0.05} hover glow="blue">
            <div className="flex items-center gap-2 mb-2">
              <ScrollText size={13} className="text-slate-500" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Total Events</span>
            </div>
            <p className="text-2xl font-bold text-white">{logs.length}</p>
          </GlassCard>
          <GlassCard className="p-4" delay={0.1} hover glow="cyan">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck size={13} className="text-emerald-500" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Granted</span>
            </div>
            <p className="text-2xl font-bold text-emerald-400">{grantedCount}</p>
          </GlassCard>
          <GlassCard className="p-4" delay={0.15} hover glow="red">
            <div className="flex items-center gap-2 mb-2">
              <ShieldX size={13} className="text-red-500" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Denied</span>
            </div>
            <p className="text-2xl font-bold text-red-400">{deniedCount}</p>
          </GlassCard>
          <GlassCard className="p-4" delay={0.2} hover glow="violet">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 size={13} className="text-violet-500" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Grant Rate</span>
            </div>
            <p className="text-2xl font-bold text-violet-400">{grantRate}%</p>
          </GlassCard>
        </div>

        {/* Search + Table */}
        <GlassCard className="overflow-hidden relative" delay={0.25}>
          <ScanLine />
          <div className="p-4 border-b border-[#162033] flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                className="soc-input w-full pl-9 text-xs" placeholder="Search by user, resource, action..." />
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
              <Filter size={11} />
              <span>{filteredLogs.length} records</span>
            </div>
          </div>

          {error && <div className="p-4 text-xs text-red-400 flex items-center gap-2"><AlertTriangle size={12} /> {error}</div>}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#162033] bg-white/[0.01]">
                  {['Timestamp', 'User', 'Role', 'Action', 'Resource', 'Policy Result'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-12">
                    <div className="flex items-center justify-center gap-2 text-slate-500">
                      <div className="w-4 h-4 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                      Loading audit trail...
                    </div>
                  </td></tr>
                ) : filteredLogs.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-12 text-slate-500">No audit entries recorded</td></tr>
                ) : (
                  filteredLogs.map((log, i) => (
                    <motion.tr key={log.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                      className="border-b border-[#162033]/40 hover:bg-white/[0.02] transition-colors group">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
                          <Clock size={11} className="text-slate-600" />
                          {new Date(log.timestamp).toLocaleString()}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <User size={11} className="text-slate-600" />
                          <span className="font-medium text-slate-300">{log.username}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`soc-badge text-[9px] ${
                          log.user_role === 'fraud_analyst' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                          log.user_role === 'auditor' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                          'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                        }`}>
                          {log.user_role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 uppercase tracking-wider font-mono">{log.action}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-slate-500">{log.resource_type}:</span>
                        <span className="font-mono text-slate-400 ml-1">{log.resource_id.substring(0, 16)}...</span>
                      </td>
                      <td className="px-4 py-3">
                        {log.policy_result ? (
                          <span className="soc-badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] flex items-center gap-1 w-fit">
                            <ShieldCheck size={10} /> GRANTED
                          </span>
                        ) : (
                          <span className="soc-badge bg-red-500/10 text-red-400 border border-red-500/20 text-[9px] flex items-center gap-1 w-fit">
                            <ShieldX size={10} /> DENIED
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-[#162033] flex items-center justify-between bg-white/[0.01]">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              className="soc-btn-ghost flex items-center gap-1 text-xs disabled:opacity-30">
              <ChevronLeft size={12} /> Previous
            </button>
            <span className="text-[11px] text-slate-500 font-mono">Page {page}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={logs.length < 50}
              className="soc-btn-ghost flex items-center gap-1 text-xs disabled:opacity-30">
              Next <ChevronRight size={12} />
            </button>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
