import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { motion } from 'framer-motion';
import { Shield, Lock, User, ChevronRight, Eye, EyeOff, Fingerprint, Network, ShieldCheck, FileSearch, Activity } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { user: 'analyst', pass: 'analyst123', role: 'Fraud Analyst', level: 'LEVEL 3', color: 'red', desc: 'Full investigation access, card decryption, audit logs', icon: Fingerprint },
  { user: 'auditor', pass: 'auditor123', role: 'Auditor', level: 'LEVEL 2', color: 'blue', desc: 'Case review, card decryption, compliance monitoring', icon: ShieldCheck },
  { user: 'viewer', pass: 'viewer123', role: 'Viewer', level: 'LEVEL 1', color: 'slate', desc: 'Aggregated metrics only, masked identifiers', icon: Eye },
];

const colorMap: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  red: { bg: 'bg-red-500/8', border: 'border-red-500/20', text: 'text-red-400', glow: 'hover:shadow-[0_0_30px_rgba(239,68,68,0.12)]' },
  blue: { bg: 'bg-blue-500/8', border: 'border-blue-500/20', text: 'text-blue-400', glow: 'hover:shadow-[0_0_30px_rgba(59,130,246,0.12)]' },
  slate: { bg: 'bg-slate-500/8', border: 'border-slate-500/20', text: 'text-slate-400', glow: 'hover:shadow-[0_0_30px_rgba(148,163,184,0.08)]' },
};

const FEATURES = [
  { icon: Network, label: 'Graph-Based Detection', desc: 'Bipartite graph G = (Vc ∪ Vk, E) with degree centrality analysis' },
  { icon: Shield, label: 'ABAC Access Control', desc: 'Attribute-based policy engine over Fernet-encrypted fields' },
  { icon: FileSearch, label: 'Risk Scoring', desc: 'R(k) = 2·I[deg>1] + 3·I[xk=1] with explainable alerts' },
];

function FloatingNodes() {
  const nodes = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => ({
      id: i,
      x: 10 + Math.random() * 80,
      y: 10 + Math.random() * 80,
      size: 3 + Math.random() * 5,
      duration: 6 + Math.random() * 8,
      delay: Math.random() * 4,
      color: ['rgba(59,130,246,0.4)', 'rgba(6,182,212,0.35)', 'rgba(139,92,246,0.3)'][i % 3],
    })), []);

  const edges = useMemo(() => {
    const result: { id: number; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i < nodes.length - 1; i += 2) {
      result.push({ id: i, x1: nodes[i].x, y1: nodes[i].y, x2: nodes[i + 1].x, y2: nodes[i + 1].y });
    }
    return result;
  }, [nodes]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg className="absolute inset-0 w-full h-full opacity-20">
        {edges.map(e => (
          <motion.line key={e.id} x1={`${e.x1}%`} y1={`${e.y1}%`} x2={`${e.x2}%`} y2={`${e.y2}%`}
            stroke="rgba(59,130,246,0.2)" strokeWidth="1"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3, delay: e.id * 0.3 }}
          />
        ))}
      </svg>
      {nodes.map(n => (
        <motion.div key={n.id} className="absolute rounded-full"
          style={{ left: `${n.x}%`, top: `${n.y}%`, width: n.size, height: n.size, backgroundColor: n.color }}
          animate={{ y: [0, -15, 0], x: [0, 8, 0], opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: n.duration, delay: n.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/dashboard');
    } catch {
      setError('Authentication failed. Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#060910]">
      {/* Left panel -- branding */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[50%] relative overflow-hidden">
        <div className="absolute inset-0 dot-matrix opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/[0.04] via-transparent to-violet-600/[0.04]" />
        <FloatingNodes />

        {/* Animated scan line */}
        <div className="scan-line" />

        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16">
          <div>
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="flex items-center gap-3 mb-2">
              <div className="relative">
                <Shield size={28} className="text-blue-500" />
                <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full animate-glow-pulse" />
              </div>
              <span className="text-xl font-bold text-white">SIF Detector</span>
              <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest bg-blue-500/15 text-blue-400 rounded border border-blue-500/20">v1.0</span>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="flex items-center gap-2">
              <Activity size={12} className="text-emerald-400 animate-pulse" />
              <p className="text-sm text-slate-500 font-medium">Fraud Intelligence Platform</p>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="space-y-8">
            <div>
              <h1 className="text-3xl xl:text-4xl font-bold text-white leading-tight mb-4">
                Synthetic Identity<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-violet-400">
                  Fraud Detection
                </span>
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-md">
                Graph-based framework for detecting synthetic identity fraud with
                attribute-based access control over encrypted financial data.
                Powered by bipartite network analysis and explainable risk scoring.
              </p>
            </div>

            <div className="space-y-3">
              {FEATURES.map((f, i) => (
                <motion.div
                  key={f.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.15 }}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-[#162033] backdrop-blur-sm hover:border-blue-500/20 hover:bg-white/[0.04] transition-all duration-300 group"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/15 flex items-center justify-center flex-shrink-0 group-hover:shadow-[0_0_15px_rgba(59,130,246,0.15)] transition-shadow">
                    <f.icon size={15} className="text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{f.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="flex items-center gap-3">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400/60 animate-pulse" />
            <p className="text-[11px] text-slate-600">
              Powered by IEEE-CIS Fraud Detection Dataset — real-world anonymized transaction records
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right panel -- login form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative">
        <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#060910]/80 pointer-events-none lg:hidden" />

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-sm relative z-10">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <Shield size={24} className="text-blue-500" />
            <span className="text-lg font-bold text-white">SIF Detector</span>
          </div>

          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-1">Secure Access</h2>
            <p className="text-sm text-slate-500">Authenticate to access the fraud intelligence platform</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 mb-8">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Username</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                  className="soc-input w-full pl-10 py-2.5" placeholder="Enter username" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  className="soc-input w-full pl-10 pr-10 py-2.5" placeholder="Enter password" required />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
                <ShieldCheck size={14} className="text-red-400" />
                <span className="text-xs text-red-400">{error}</span>
              </motion.div>
            )}

            <button type="submit" disabled={loading}
              className="soc-btn-primary w-full py-2.5 flex items-center justify-center gap-2 text-sm">
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Lock size={14} />
                  Authenticate
                  <ChevronRight size={14} />
                </>
              )}
            </button>
          </form>

          <div>
            <p className="soc-section-title mb-3">Quick Access -- Demo Accounts</p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc, i) => {
                const c = colorMap[acc.color];
                return (
                  <motion.button
                    key={acc.user}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + i * 0.1 }}
                    onClick={() => { setUsername(acc.user); setPassword(acc.pass); }}
                    className={`w-full text-left p-3 rounded-xl border ${c.border} ${c.bg} ${c.glow} transition-all duration-300 group hover:scale-[1.01]`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <acc.icon size={14} className={c.text} />
                        <span className={`text-sm font-semibold ${c.text}`}>{acc.role}</span>
                      </div>
                      <span className="text-[10px] font-bold tracking-wider text-slate-600">{acc.level}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">{acc.desc}</p>
                    <p className="text-[10px] text-slate-600 mt-1 font-mono">{acc.user} / {acc.pass}</p>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
