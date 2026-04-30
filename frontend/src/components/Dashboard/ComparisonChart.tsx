import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer, LabelList } from 'recharts';
import type { ComparisonResult } from '../../types';
import { TrendingUp } from 'lucide-react';

export default function ComparisonChart({ data }: { data: ComparisonResult }) {
  const chartData = [
    { name: 'Tabular Baseline', value: data.baseline_suspicious, color: '#334155' },
    { name: 'Graph Framework', value: data.graph_suspicious, color: '#3b82f6' },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-1">
        <TrendingUp size={14} className="text-emerald-400" />
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Graph vs Baseline</span>
      </div>
      <p className="text-[10px] text-slate-500 mb-4">
        Coverage increase: <span className="text-emerald-400 font-semibold">+{data.coverage_increase_pct}%</span> (Paper Figure 3)
      </p>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 20, right: 5, bottom: 5, left: -10 }}>
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: '#0e1520', border: '1px solid #162033', borderRadius: '8px', fontSize: '12px', color: '#e2e8f0', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
            cursor={{ fill: 'rgba(59,130,246,0.04)' }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} animationDuration={1200} animationEasing="ease-out">
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.color} fillOpacity={0.9} />
            ))}
            <LabelList dataKey="value" position="top" style={{ fontSize: 12, fontWeight: 700, fill: '#94a3b8' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
