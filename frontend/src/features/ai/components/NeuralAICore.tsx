'use client';

import { motion, useReducedMotion, type Transition } from 'framer-motion';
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

const ALL_NODES: NeuralNode[] = [...OUTER_NODES, ...INNER_NODES];

const CONNECTIONS: Array<[NeuralNode, NeuralNode]> = [
  [OUTER_NODES[0], OUTER_NODES[1]],
  [OUTER_NODES[1], OUTER_NODES[2]],
  [OUTER_NODES[2], OUTER_NODES[3]],
  [OUTER_NODES[3], OUTER_NODES[4]],
  [OUTER_NODES[4], OUTER_NODES[5]],
  [OUTER_NODES[5], OUTER_NODES[6]],
  [OUTER_NODES[6], OUTER_NODES[7]],
  [OUTER_NODES[7], OUTER_NODES[0]],
  [OUTER_NODES[0], INNER_NODES[0]],
  [OUTER_NODES[1], INNER_NODES[1]],
  [OUTER_NODES[2], INNER_NODES[1]],
  [OUTER_NODES[3], INNER_NODES[2]],
  [OUTER_NODES[4], INNER_NODES[3]],
  [OUTER_NODES[5], INNER_NODES[4]],
  [OUTER_NODES[6], INNER_NODES[5]],
  [OUTER_NODES[7], INNER_NODES[5]],
  [INNER_NODES[0], INNER_NODES[1]],
  [INNER_NODES[1], INNER_NODES[2]],
  [INNER_NODES[2], INNER_NODES[3]],
  [INNER_NODES[3], INNER_NODES[4]],
  [INNER_NODES[4], INNER_NODES[5]],
  [INNER_NODES[5], INNER_NODES[0]],
];

const STATE_CONFIG: Record<
  NeuralAICoreState,
  {
    auraScale: number[];
    auraOpacity: number[];
    auraDuration: number;
    orbitDuration: number;
    orbitOpacity: number;
    nucleusScale: number[];
    nucleusDuration: number;
    staticAuraOpacity: number;
    staticOrbitOpacity: number;
    staticNucleusScale: number;
  }
> = {
  idle: {
    auraScale: [0.96, 1.03, 0.96],
    auraOpacity: [0.7, 0.95, 0.7],
    auraDuration: 4.5,
    orbitDuration: 28,
    orbitOpacity: 0.2,
    nucleusScale: [0.98, 1.04, 0.98],
    nucleusDuration: 4,
    staticAuraOpacity: 0.75,
    staticOrbitOpacity: 0.2,
    staticNucleusScale: 1,
  },
  thinking: {
    auraScale: [0.97, 1.08, 0.97],
    auraOpacity: [0.8, 1, 0.8],
    auraDuration: 2.2,
    orbitDuration: 10,
    orbitOpacity: 0.38,
    nucleusScale: [0.95, 1.1, 0.95],
    nucleusDuration: 1.6,
    staticAuraOpacity: 0.92,
    staticOrbitOpacity: 0.42,
    staticNucleusScale: 1.06,
  },
  listening: {
    auraScale: [1, 1.12, 1],
    auraOpacity: [0.85, 1, 0.85],
    auraDuration: 2.4,
    orbitDuration: 18,
    orbitOpacity: 0.48,
    nucleusScale: [1, 1.08, 1],
    nucleusDuration: 2,
    staticAuraOpacity: 0.98,
    staticOrbitOpacity: 0.55,
    staticNucleusScale: 1.08,
  },
  responding: {
    auraScale: [0.98, 1.1, 0.98],
    auraOpacity: [0.82, 1, 0.82],
    auraDuration: 1.8,
    orbitDuration: 14,
    orbitOpacity: 0.34,
    nucleusScale: [0.97, 1.09, 0.97],
    nucleusDuration: 1.8,
    staticAuraOpacity: 0.95,
    staticOrbitOpacity: 0.35,
    staticNucleusScale: 1.1,
  },
};

const SMOOTH_TRANSITION: Transition = {
  duration: 0.45,
  ease: 'easeInOut',
};

export function NeuralAICore({
  size = 'md',
  state = 'idle',
  className = '',
  ariaLabel = 'SIAM AI Neural Core',
}: NeuralAICoreProps) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size];
  const isCompact = pixelSize <= 28;
  const cfg = STATE_CONFIG[state];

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
            <stop
              offset="0%"
              stopColor="#22d3ee"
              stopOpacity={state === 'listening' ? 0.38 : 0.28}
            />
            <stop
              offset="55%"
              stopColor="#8b5cf6"
              stopOpacity={state === 'listening' ? 0.12 : 0.16}
            />
            <stop offset="100%" stopColor="#0b0d12" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={coreId} cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#22d3ee" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.38" />
          </radialGradient>

          <linearGradient id={lineGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.48" />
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
              ? { scale: 1, opacity: cfg.staticAuraOpacity }
              : { scale: cfg.auraScale, opacity: cfg.auraOpacity }
          }
          transition={
            prefersReducedMotion
              ? SMOOTH_TRANSITION
              : { duration: cfg.auraDuration, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ transformOrigin: '60px 60px' }}
        />

        {/* Listening: subtle expanding cyan waves */}
        {!prefersReducedMotion && state === 'listening' && (
          <>
            <motion.circle
              cx="60"
              cy="60"
              r="22"
              fill="none"
              stroke="#22d3ee"
              strokeWidth="0.9"
              initial={{ scale: 0.9, opacity: 0.55 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeOut' }}
              style={{ transformOrigin: '60px 60px' }}
            />
            <motion.circle
              cx="60"
              cy="60"
              r="22"
              fill="none"
              stroke="#22d3ee"
              strokeWidth="0.7"
              initial={{ scale: 0.9, opacity: 0.45 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 2.1, delay: 1.05, repeat: Infinity, ease: 'easeOut' }}
              style={{ transformOrigin: '60px 60px' }}
            />
          </>
        )}

        {/* Responding: smooth outward energy pulse */}
        {!prefersReducedMotion && state === 'responding' && (
          <motion.circle
            cx="60"
            cy="60"
            r="18"
            fill="none"
            stroke="#8b5cf6"
            strokeWidth="1"
            initial={{ scale: 0.95, opacity: 0.6 }}
            animate={{ scale: 2.4, opacity: 0 }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
            style={{ transformOrigin: '60px 60px' }}
          />
        )}

        {/* Subtle outer orbital ring */}
        <motion.circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#22d3ee"
          strokeWidth={state === 'listening' ? '1.1' : '0.8'}
          strokeDasharray={state === 'listening' ? 'none' : '4 6'}
          animate={
            prefersReducedMotion
              ? { rotate: 0, strokeOpacity: cfg.staticOrbitOpacity }
              : { rotate: 360, strokeOpacity: cfg.orbitOpacity }
          }
          transition={
            prefersReducedMotion
              ? SMOOTH_TRANSITION
              : {
                  rotate: { duration: cfg.orbitDuration, repeat: Infinity, ease: 'linear' },
                  strokeOpacity: SMOOTH_TRANSITION,
                }
          }
          style={{ transformOrigin: '60px 60px' }}
        />

        {/* Neural connections */}
        <g
          stroke={`url(#${lineGradId})`}
          strokeWidth={isCompact ? '1.35' : '0.85'}
          strokeLinecap="round"
        >
          {CONNECTIONS.map(([a, b], index) => (
            <motion.line
              key={`${a.id}-${b.id}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              animate={
                prefersReducedMotion
                  ? { opacity: state === 'idle' ? 0.55 : 0.8 }
                  : state === 'thinking' || state === 'responding'
                    ? { opacity: [0.35, 0.95, 0.35] }
                    : { opacity: state === 'listening' ? 0.78 : 0.58 }
              }
              transition={
                prefersReducedMotion
                  ? SMOOTH_TRANSITION
                  : state === 'thinking' || state === 'responding'
                    ? {
                        duration: state === 'thinking' ? 1.8 : 1.4,
                        delay: (index % 6) * 0.14,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                    : SMOOTH_TRANSITION
              }
            />
          ))}
          {INNER_NODES.map((node) => (
            <line key={`core-${node.id}`} x1="60" y1="60" x2={node.x} y2={node.y} opacity="0.7" />
          ))}
        </g>

        {/* Outer & inner neural nodes */}
        <g filter={`url(#${glowId})`}>
          {ALL_NODES.map((node, index) => (
            <motion.circle
              key={node.id}
              cx={node.x}
              cy={node.y}
              r={isCompact ? node.r * 1.25 : node.r}
              fill={
                state === 'listening' ? '#22d3ee' : node.tone === 'cyan' ? '#22d3ee' : '#8b5cf6'
              }
              animate={
                prefersReducedMotion
                  ? { fillOpacity: state === 'idle' ? 0.8 : 0.95, scale: 1 }
                  : state === 'thinking'
                    ? { fillOpacity: [0.45, 1, 0.45], scale: [0.9, 1.2, 0.9] }
                    : state === 'listening'
                      ? { fillOpacity: [0.7, 1, 0.7], scale: [0.95, 1.12, 0.95] }
                      : state === 'responding'
                        ? { fillOpacity: [0.6, 1, 0.6], scale: [0.95, 1.15, 0.95] }
                        : { fillOpacity: 0.88, scale: 1 }
              }
              transition={
                prefersReducedMotion
                  ? SMOOTH_TRANSITION
                  : state === 'thinking'
                    ? {
                        duration: 1.6,
                        delay: (index % 7) * 0.18,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                    : state === 'listening' || state === 'responding'
                      ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                      : SMOOTH_TRANSITION
              }
              style={{ transformOrigin: `${node.x}px ${node.y}px` }}
            />
          ))}
        </g>

        {/* Central spherical nucleus */}
        <motion.circle
          cx="60"
          cy="60"
          r="11"
          fill={`url(#${coreId})`}
          filter={`url(#${glowId})`}
          animate={
            prefersReducedMotion ? { scale: cfg.staticNucleusScale } : { scale: cfg.nucleusScale }
          }
          transition={
            prefersReducedMotion
              ? SMOOTH_TRANSITION
              : { duration: cfg.nucleusDuration, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ transformOrigin: '60px 60px' }}
        />
        <circle
          cx="60"
          cy="60"
          r="15"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity={state === 'listening' ? 0.5 : 0.3}
          strokeWidth="0.75"
        />
      </svg>
    </div>
  );
}
