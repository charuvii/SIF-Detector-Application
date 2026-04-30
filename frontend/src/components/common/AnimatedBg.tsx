import { useMemo } from 'react';

export default function AnimatedBg() {
  const particles = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: 1 + Math.random() * 2,
      duration: 8 + Math.random() * 15,
      delay: Math.random() * 10,
      color: ['rgba(59,130,246,0.3)', 'rgba(6,182,212,0.25)', 'rgba(139,92,246,0.2)'][i % 3],
    })), []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="absolute inset-0 bg-gradient-to-b from-blue-600/[0.02] via-transparent to-violet-600/[0.02]" />
      <div className="absolute inset-0 dot-matrix opacity-30" />
      {particles.map(p => (
        <div key={p.id} className="particle" style={{
          left: p.left,
          bottom: '-10px',
          width: `${p.size}px`,
          height: `${p.size}px`,
          backgroundColor: p.color,
          animationDuration: `${p.duration}s`,
          animationDelay: `${p.delay}s`,
        }} />
      ))}
    </div>
  );
}

export function ScanLine() {
  return <div className="scan-line" />;
}
