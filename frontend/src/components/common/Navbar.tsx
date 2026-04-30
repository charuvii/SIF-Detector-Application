import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { LayoutDashboard, Network, FileSearch, ScrollText, Shield, LogOut, ChevronRight, Activity } from 'lucide-react';
import clsx from 'clsx';

const ROLE_STYLES: Record<string, string> = {
  fraud_analyst: 'bg-red-500/15 text-red-400 border-red-500/20',
  auditor: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  viewer: 'bg-slate-500/15 text-slate-400 border-slate-500/20',
};

const ROLE_LABELS: Record<string, string> = {
  fraud_analyst: 'FRAUD ANALYST',
  auditor: 'AUDITOR',
  viewer: 'VIEWER',
};

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/graph', label: 'Graph Explorer', icon: Network },
  { to: '/cases', label: 'Case Review', icon: FileSearch },
  { to: '/audit', label: 'Audit Log', icon: ScrollText },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <nav className="sticky top-0 z-50 bg-[#060910]/80 backdrop-blur-2xl border-b border-[#162033]/80">
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="relative">
              <Shield size={22} className="text-blue-500 group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.4)] transition-all" />
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full status-live" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-white tracking-tight">SIF</span>
              <span className="text-sm font-medium text-slate-500">Detector</span>
              <span className="hidden sm:inline-flex ml-2 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest bg-blue-500/15 text-blue-400 rounded border border-blue-500/20">
                v1.0
              </span>
            </div>
          </Link>

          {/* Navigation links */}
          <div className="hidden md:flex items-center gap-0.5">
            {links.map(l => {
              const active = location.pathname === l.to;
              const Icon = l.icon;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200 relative',
                    active
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.08)]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]',
                  )}
                >
                  <Icon size={15} className={active ? 'text-blue-400' : 'text-slate-500'} />
                  {l.label}
                  {active && <div className="absolute -bottom-[9px] left-1/2 -translate-x-1/2 w-6 h-0.5 bg-blue-500 rounded-full" />}
                </Link>
              );
            })}
          </div>

          {/* User section */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-[#162033]">
                  <Activity size={10} className="text-emerald-400 animate-pulse" />
                  <span className="text-xs text-slate-300 font-medium">{user.username}</span>
                  <ChevronRight size={10} className="text-slate-600" />
                  <span className={clsx(
                    'text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border',
                    ROLE_STYLES[user.role] || 'text-slate-400',
                  )}>
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                </div>
              </div>
            )}
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-500/5 transition-all duration-200"
              title="Logout"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
