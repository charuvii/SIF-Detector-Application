import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer } from 'recharts';
import type { RiskDistribution } from '../../types';
import { AlertTriangle } from 'lucide-react';

const COLORS: Record<string, string> = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };

export default function RiskChart({ data }: { data: RiskDistribution }) {
  const chartData = [
    { name: 'High (R=5)', value: data.high, key: 'high' },
    { name: 'Medium (R=2,3)', value: data.medium, key: 'medium' },
    { name: 'Low', value: data.low, key: 'low' },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle size={14} className="text-amber-400" />
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Risk Distribution</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: '#0e1520', border: '1px solid #162033', borderRadius: '8px', fontSize: '12px', color: '#e2e8f0', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
            cursor={{ fill: 'rgba(59,130,246,0.04)' }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} animationDuration={1200} animationEasing="ease-out">
            {chartData.map(entry => (
              <Cell key={entry.key} fill={COLORS[entry.key]} fillOpacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
