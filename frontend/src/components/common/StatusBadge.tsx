import { Shield, ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';
import clsx from 'clsx';

type Variant = 'high' | 'medium' | 'low' | 'info' | 'active' | 'inactive';

const config: Record<Variant, { cls: string; icon?: React.ReactNode }> = {
  high: { cls: 'soc-badge-high', icon: <ShieldX size={11} /> },
  medium: { cls: 'soc-badge-medium', icon: <ShieldAlert size={11} /> },
  low: { cls: 'soc-badge-low', icon: <ShieldCheck size={11} /> },
  info: { cls: 'soc-badge-info', icon: <Shield size={11} /> },
  active: { cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' },
  inactive: { cls: 'bg-slate-500/15 text-slate-400 border border-slate-500/20' },
};

export default function StatusBadge({ variant, children, showIcon = true }: {
  variant: Variant; children: React.ReactNode; showIcon?: boolean;
}) {
  const c = config[variant];
  return (
    <span className={clsx('soc-badge', c.cls)}>
      {showIcon && c.icon}
      {children}
    </span>
  );
}
