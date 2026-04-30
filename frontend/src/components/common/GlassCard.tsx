import clsx from 'clsx';
import { motion } from 'framer-motion';

interface Props {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: 'blue' | 'cyan' | 'red' | 'violet' | 'none';
  delay?: number;
  breathe?: boolean;
}

const glowHover: Record<string, string> = {
  blue: 'hover:shadow-[0_0_30px_rgba(59,130,246,0.1)]',
  cyan: 'hover:shadow-[0_0_30px_rgba(6,182,212,0.1)]',
  red: 'hover:shadow-[0_0_30px_rgba(239,68,68,0.1)]',
  violet: 'hover:shadow-[0_0_30px_rgba(139,92,246,0.1)]',
  none: '',
};

export default function GlassCard({ children, className, hover = false, glow = 'blue', delay = 0, breathe = false }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
      className={clsx(
        'bg-[#0e1520]/85 backdrop-blur-2xl border border-[#162033] rounded-xl relative overflow-hidden',
        hover && 'transition-all duration-300 hover:border-[#1e3a5f] hover:bg-[#131c2d]/85',
        hover && glowHover[glow],
        breathe && (glow === 'cyan' ? 'glow-breathe-cyan' : 'glow-breathe'),
        className,
      )}
    >
      {children}
    </motion.div>
  );
}
