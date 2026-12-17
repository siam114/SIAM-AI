'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';

export type NeuralAICoreState = 'idle' | 'thinking' | 'listening' | 'responding';

export type NeuralAICoreSize = 'sm' | 'md' | 'lg' | number;

interface NeuralAICoreProps {
  size?: NeuralAICoreSize;
  state?: NeuralAICoreState;
  className?: string;
  ariaLabel?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg', number> = {
  sm: 56,
  md: 96,
  lg: 144,
};

interface NeuralNode {
  id: string;
  x: number;
  y: number;
  r: number;
  tone: 'cyan' | 'violet';
}

const OUTER_NODES: NeuralNode[] = [
  { id: 'n1', x: 60, y: 18, r: 2.6, tone: 'cyan' },
  { id: 'n2', x: 90, y: 30, r: 2.2, tone: 'violet' },
  { id: 'n3', x: 102, y: 60, r: 2.6, tone: 'cyan' },
  { id: 'n4', x: 90, y: 90, r: 2.2, tone: 'violet' },
  { id: 'n5', x: 60, y: 102, r: 2.6, tone: 'cyan' },
  { id: 'n6', x: 30, y: 90, r: 2.2, tone: 'violet' },
  { id: 'n7', x: 18, y: 60, r: 2.6, tone: 'cyan' },
  { id: 'n8', x: 30, y: 30, r: 2.2, tone: 'violet' },
];

const INNER_NODES: NeuralNode[] = [
  { id: 'm1', x: 60, y: 36, r: 2.4, tone: 'violet' },
  { id: 'm2', x: 81, y: 48, r: 2.4, tone: 'cyan' },
  { id: 'm3', x: 81, y: 72, r: 2.4, tone: 'violet' },
  { id: 'm4', x: 60, y: 84, r: 2.4, tone: 'cyan' },
  { id: 'm5', x: 39, y: 72, r: 2.4, tone: 'violet' },
  { id: 'm6', x: 39, y: 48, r: 2.4, tone: 'cyan' },
];

const CONNECTIONS: Array<[NeuralNode, NeuralNode]> = [
  // Outer ring connections
  [OUTER_NODES[0], OUTER_NODES[1]],
  [OUTER_NODES[1], OUTER_NODES[2]],
  [OUTER_NODES[2], OUTER_NODES[3]],
  [OUTER_NODES[3], OUTER_NODES[4]],
  [OUTER_NODES[4], OUTER_NODES[5]],
  [OUTER_NODES[5], OUTER_NODES[6]],
  [OUTER_NODES[6], OUTER_NODES[7]],
  [OUTER_NODES[7], OUTER_NODES[0]],
  // Outer to inner bridge
  [OUTER_NODES[0], INNER_NODES[0]],
  [OUTER_NODES[1], INNER_NODES[1]],
  [OUTER_NODES[2], INNER_NODES[1]],
  [OUTER_NODES[3], INNER_NODES[2]],
  [OUTER_NODES[4], INNER_NODES[3]],
  [OUTER_NODES[5], INNER_NODES[4]],
  [OUTER_NODES[6], INNER_NODES[5]],
  [OUTER_NODES[7], INNER_NODES[5]],
  // Inner hex connections
  [INNER_NODES[0], INNER_NODES[1]],
  [INNER_NODES[1], INNER_NODES[2]],
  [INNER_NODES[2], INNER_NODES[3]],
  [INNER_NODES[3], INNER_NODES[4]],
  [INNER_NODES[4], INNER_NODES[5]],
  [INNER_NODES[5], INNER_NODES[0]],
];

export function NeuralAICore({
  size = 'md',
  state = 'idle',
  className = '',
  ariaLabel = 'SIAM AI Neural Core',
}: NeuralAICoreProps) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size];

  const auraId = `aura-${uid}`;
  const coreId = `core-${uid}`;
  const lineGradId = `line-${uid}`;
  const glowId = `glow-${uid}`;

  return (
    <div
      role="img"
      aria-label={`${ariaLabel} (${state})`}
      data-ai-state={state}
      style={{ width: pixelSize, height: pixelSize }}
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={auraId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0b0d12" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={coreId} cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#22d3ee" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.35" />
          </radialGradient>

          <linearGradient id={lineGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.45" />
          </linearGradient>

          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Atmospheric radial aura */}
        <motion.circle
          cx="60"
          cy="60"
          r="54"
          fill={`url(#${auraId})`}
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [0.96, 1.04, 0.96], opacity: [0.75, 1, 0.75] }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ transformOrigin: '60px 60px' }}
        />

        {/* Subtle outer orbital ring */}
        <motion.circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity="0.2"
          strokeWidth="0.8"
          strokeDasharray="4 6"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={
            prefersReducedMotion ? undefined : { duration: 28, repeat: Infinity, ease: 'linear' }
          }
          style={{ transformOrigin: '60px 60px' }}
        />

        {/* Neural connections */}
        <g stroke={`url(#${lineGradId})`} strokeWidth="0.85" strokeLinecap="round">
          {CONNECTIONS.map(([a, b]) => (
            <line key={`${a.id}-${b.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          ))}
          {INNER_NODES.map((node) => (
            <line key={`core-${node.id}`} x1="60" y1="60" x2={node.x} y2={node.y} opacity="0.7" />
          ))}
        </g>

        {/* Outer & inner neural nodes */}
        <g filter={`url(#${glowId})`}>
          {[...OUTER_NODES, ...INNER_NODES].map((node) => (
            <circle
              key={node.id}
              cx={node.x}
              cy={node.y}
              r={node.r}
              fill={node.tone === 'cyan' ? '#22d3ee' : '#8b5cf6'}
              fillOpacity="0.9"
            />
          ))}
        </g>

        {/* Central spherical nucleus */}
        <circle cx="60" cy="60" r="11" fill={`url(#${coreId})`} filter={`url(#${glowId})`} />
        <circle
          cx="60"
          cy="60"
          r="15"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity="0.3"
          strokeWidth="0.75"
        />
      </svg>
    </div>
  );
}
