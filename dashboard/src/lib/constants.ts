import type { PhaseInfo } from './types';

export const PHASES: PhaseInfo[] = [
  { id: 0, name: 'Real Session', description: 'End-to-end real coding session simulation' },
  { id: 1, name: 'Tool Competency', description: 'File operations, search, terminal usage' },
  { id: 2, name: 'Code Generation', description: 'Writing new code from specifications' },
  { id: 3, name: 'App Scaffolding', description: 'Project setup and boilerplate generation' },
  { id: 4, name: 'Debugging', description: 'Finding and fixing bugs in existing code' },
  { id: 5, name: 'System Admin', description: 'Server configuration and ops tasks' },
  { id: 6, name: 'Refactoring', description: 'Improving existing code structure' },
  { id: 7, name: 'Full Stack', description: 'Frontend + backend integration tasks' },
  { id: 8, name: 'DevOps', description: 'CI/CD, Docker, deployment tasks' },
  { id: 9, name: 'Data Analysis', description: 'Data processing and visualization tasks' },
  { id: 10, name: 'Media', description: 'Image, audio, video processing tasks' },
  { id: 11, name: 'Agentic Depth', description: 'Multi-step autonomous agent tasks' },
  { id: 13, name: 'Real-World Ops', description: 'Data analysis, CI/CD, security, Docker, log analysis' },
  { id: 15, name: 'Instruction Following', description: 'Ambiguous requirements, constraints, style preservation' },
  { id: 16, name: 'Error Recovery', description: 'Dependency conflicts, corrupt files, misleading errors' },
  { id: 17, name: 'Config Editing', description: 'Modify env, package.json, nginx, docker-compose, tsconfig' },
  { id: 18, name: 'Git Operations', description: 'Branching, merging, reverting, stashing, commit conventions' },
  { id: 19, name: 'Package Management', description: 'Correct installs, no hallucinated packages, vulnerability fixes' },
  { id: 20, name: 'Code Quality', description: 'Clean code, error handling, idiomatic style, no over-engineering' }
];

export const PHASE_MAP: Record<number, PhaseInfo> = Object.fromEntries(
  PHASES.map(p => [p.id, p])
);

export const PROVIDER_COLORS: Record<string, string> = {
  anthropic: '#00D4AA',
  openai: '#6C5CE7',
  google: '#FF6B6B',
  meta: '#FFB347',
  mistral: '#4ECDC4',
  cohere: '#45B7D1',
  xai: '#96CEB4',
  deepseek: '#FFEAA7',
  amazon: '#DDA0DD',
  alibaba: '#98D8C8',
  nvidia: '#F7DC6F',
  microsoft: '#BB8FCE',
  together: '#85C1E9',
  perplexity: '#F0B27A'
};

export const CHART_COLORS = [
  '#00D4AA', '#6C5CE7', '#FF6B6B', '#FFB347',
  '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE',
  '#85C1E9', '#F0B27A'
];

export function getProviderColor(provider: string): string {
  const key = provider.toLowerCase();
  return PROVIDER_COLORS[key] ?? CHART_COLORS[
    Math.abs(hashString(key)) % CHART_COLORS.length
  ];
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash;
}

export const TASK_INFO: Record<string, { label?: string; hint?: string }> = {};

export function getDifficultyColor(d: string | undefined): string {
  switch (d) {
    case 'easy': return '#00D4AA';
    case 'medium': return '#FFB347';
    case 'hard': return '#FF6B6B';
    case 'expert': return '#6C5CE7';
    default: return '#888888';
  }
}

export function scoreColor(score: number | null | undefined): 'green' | 'yellow' | 'red' {
  if (score == null) return 'red';
  if (score > 0.8) return 'green';
  if (score > 0.5) return 'yellow';
  return 'red';
}

export function formatScore(score: number | null | undefined): string {
  if (score == null) return '--';
  return (score * 100).toFixed(1) + '%';
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms == null) return '--';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export function formatCost(usd: number | null | undefined): string {
  if (usd == null) return '--';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  if (usd < 1) return `$${usd.toFixed(3)}`;
  return `$${usd.toFixed(2)}`;
}
