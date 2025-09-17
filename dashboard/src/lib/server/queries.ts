import { getDb } from './db';
import type {
  Model, Task, Run, Score, LeaderboardRow,
  ModelDetail, CompareData, PhaseDetail, ProviderDetail,
  CostAnalysis, TrendData
} from '$lib/types';
import { PHASES, PHASE_MAP } from '$lib/constants';

// ─── Models ───────────────────────────────────────────

export function getAllModels(): Model[] {
  const db = getDb();
  return db.prepare('SELECT * FROM models ORDER BY display_name').all() as Model[];
}

export function getModel(id: string): Model | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM models WHERE id = ?').get(id) as Model | undefined;
}

export function getProviders(): string[] {
  const db = getDb();
  const rows = db.prepare('SELECT DISTINCT provider FROM models ORDER BY provider').all() as { provider: string }[];
  return rows.map(r => r.provider);
}

// ─── Tasks ────────────────────────────────────────────

export function getAllTasks(): Task[] {
  const db = getDb();
  return db.prepare('SELECT * FROM tasks ORDER BY phase, name').all() as Task[];
}

export function getTasksByPhase(phase: number): Task[] {
  const db = getDb();
  return db.prepare('SELECT * FROM tasks WHERE phase = ? ORDER BY name').all(phase) as Task[];
}

// ─── Scores ───────────────────────────────────────────

export function getAllScores(): Score[] {
  const db = getDb();
  return db.prepare('SELECT * FROM scores ORDER BY model_id, phase').all() as Score[];
}

export function getScoresByModel(modelId: string): Score[] {
  const db = getDb();
  return db.prepare('SELECT * FROM scores WHERE model_id = ? ORDER BY phase').all(modelId) as Score[];
}

export function getScoresByPhase(phase: number): Score[] {
  const db = getDb();
  return db.prepare('SELECT * FROM scores WHERE phase = ? ORDER BY avg_score DESC').all(phase) as Score[];
}

// ─── Runs ─────────────────────────────────────────────

export function getRunsByModel(modelId: string): (Run & { task_name: string; task_phase: number; task_difficulty?: string })[] {
  const db = getDb();
  return db.prepare(`
    SELECT r.*, t.name as task_name, t.phase as task_phase, t.difficulty as task_difficulty
    FROM runs r
    JOIN tasks t ON r.task_id = t.id
    WHERE r.model_id = ?
    ORDER BY t.phase, t.name
  `).all(modelId) as any[];
}

export function getRunsByPhase(phase: number): (Run & { model_display_name: string; model_provider: string; task_name: string })[] {
  const db = getDb();
  return db.prepare(`
    SELECT r.*, m.display_name as model_display_name, m.provider as model_provider, t.name as task_name
    FROM runs r
    JOIN tasks t ON r.task_id = t.id
    JOIN models m ON r.model_id = m.id
    WHERE t.phase = ?
    ORDER BY m.display_name, t.name
  `).all(phase) as any[];
}

// ─── Leaderboard ──────────────────────────────────────

export function getLeaderboard(): LeaderboardRow[] {
  const models = getAllModels();
  const scores = getAllScores();

  if (models.length === 0) return [];

  const scoreMap: Record<string, Score[]> = {};
  for (const s of scores) {
    if (!scoreMap[s.model_id]) scoreMap[s.model_id] = [];
    scoreMap[s.model_id].push(s);
  }

  const rows: Omit<LeaderboardRow, 'rank'>[] = models.map(model => {
    const modelScores = scoreMap[model.id] || [];
    const phaseScores: Record<number, number> = {};
    let totalScore = 0;
    let totalCost = 0;
    let totalDuration = 0;
    let totalTasks = 0;
    let tasksPassed = 0;
    let phaseCount = 0;

    for (const s of modelScores) {
      if (s.avg_score != null) {
        phaseScores[s.phase] = s.avg_score;
        totalScore += s.avg_score;
        phaseCount++;
      }
      totalCost += s.avg_cost_usd ?? 0;
      totalDuration += s.avg_duration_ms ?? 0;
      totalTasks += s.total_tasks ?? 0;
      tasksPassed += s.tasks_passed ?? 0;
    }

    const overallScore = phaseCount > 0 ? totalScore / phaseCount : 0;
    const passRate = totalTasks > 0 ? tasksPassed / totalTasks : 0;

    return {
      model,
      overall_score: overallScore,
      phase_scores: phaseScores,
      avg_cost: phaseCount > 0 ? totalCost / phaseCount : 0,
      avg_duration: phaseCount > 0 ? totalDuration / phaseCount : 0,
      pass_rate: passRate,
      total_tasks: totalTasks,
      tasks_passed: tasksPassed
    };
  });

  rows.sort((a, b) => b.overall_score - a.overall_score);

  return rows.map((row, i) => ({ ...row, rank: i + 1 }));
}

// ─── Model Detail ─────────────────────────────────────

export function getModelDetail(modelId: string): ModelDetail | null {
  const model = getModel(modelId);
  if (!model) return null;

  const phaseScores = getScoresByModel(modelId);
  const runs = getRunsByModel(modelId);

  let totalScore = 0;
  let phaseCount = 0;
  let totalCost = 0;
  let totalDuration = 0;

  for (const s of phaseScores) {
    if (s.avg_score != null) {
      totalScore += s.avg_score;
      phaseCount++;
    }
    totalCost += (s.avg_cost_usd ?? 0) * (s.total_tasks ?? 0);
    totalDuration += (s.avg_duration_ms ?? 0) * (s.total_tasks ?? 0);
  }

  return {
    model,
    overall_score: phaseCount > 0 ? totalScore / phaseCount : 0,
    total_cost: totalCost,
    total_duration: totalDuration,
    phase_scores: phaseScores,
    runs
  };
}

export function getModelAnalytics(modelId: string) {
  const db = getDb();
  const leaderboard = getLeaderboard();
  const thisRow = leaderboard.find(r => r.model.id === modelId);
  const totalModels = leaderboard.length;
  const rank = thisRow?.rank ?? 0;

  // Strengths and weaknesses by phase (compare to field average)
  const allScores = getAllScores();
  const modelScores = allScores.filter(s => s.model_id === modelId);

  // Compute field averages per phase
  const phaseAvgs: Record<number, { sum: number; count: number }> = {};
  for (const s of allScores) {
    if (s.avg_score == null) continue;
    if (!phaseAvgs[s.phase]) phaseAvgs[s.phase] = { sum: 0, count: 0 };
    phaseAvgs[s.phase].sum += s.avg_score;
    phaseAvgs[s.phase].count++;
  }

  const strengths: { phase: number; score: number; delta: number }[] = [];
  const weaknesses: { phase: number; score: number; delta: number }[] = [];

  for (const s of modelScores) {
    if (s.avg_score == null) continue;
    const avg = phaseAvgs[s.phase];
    if (!avg || avg.count === 0) continue;
    const fieldAvg = avg.sum / avg.count;
    const delta = s.avg_score - fieldAvg;
    const entry = { phase: s.phase, score: s.avg_score, delta };
    if (delta >= 0.02) strengths.push(entry);
    if (delta <= -0.02) weaknesses.push(entry);
  }

  strengths.sort((a, b) => b.delta - a.delta);
  weaknesses.sort((a, b) => a.delta - b.delta);

  // Task-level best and worst
  const taskRuns = db.prepare(`
    SELECT r.score, r.status, t.name as task_name, t.phase, t.difficulty
    FROM runs r JOIN tasks t ON r.task_id = t.id
    WHERE r.model_id = ? AND r.score IS NOT NULL
    ORDER BY r.score DESC
  `).all(modelId) as { score: number; status: string; task_name: string; phase: number; difficulty: string }[];

  const bestTasks = taskRuns.slice(0, 5);
  const worstTasks = [...taskRuns].sort((a, b) => a.score - b.score).slice(0, 5);

  // Pass/fail summary
  const statusCounts = db.prepare(`
    SELECT status, COUNT(*) as count FROM runs WHERE model_id = ? GROUP BY status
  `).all(modelId) as { status: string; count: number }[];

  const totalRuns = statusCounts.reduce((s, r) => s + r.count, 0);
  const passes = statusCounts.find(s => s.status === 'pass')?.count ?? 0;
  const fails = statusCounts.find(s => s.status === 'fail')?.count ?? 0;
  const errors = statusCounts.find(s => s.status === 'error')?.count ?? 0;
  const timeouts = statusCounts.find(s => s.status === 'timeout')?.count ?? 0;

  // Percentile (lower rank = better, so invert)
  const percentile = totalModels > 1 ? Math.round(((totalModels - rank) / (totalModels - 1)) * 100) : 100;

  return {
    rank,
    totalModels,
    percentile,
    strengths: strengths.slice(0, 5),
    weaknesses: weaknesses.slice(0, 5),
    bestTasks,
    worstTasks,
    statusBreakdown: { total: totalRuns, passes, fails, errors, timeouts }
  };
}

// ─── Compare ──────────────────────────────────────────

export function getCompareData(modelIds: string[]): CompareData {
  if (modelIds.length === 0) {
    return { models: [], phase_scores: {}, task_scores: [] };
  }

  const db = getDb();
  const models = modelIds
    .map(id => getModel(id))
    .filter((m): m is Model => m != null);

  const phaseScoresMap: Record<string, Score[]> = {};
  for (const m of models) {
    phaseScoresMap[m.id] = getScoresByModel(m.id);
  }

  const tasks = getAllTasks();
  const taskScores: CompareData['task_scores'] = [];

  for (const task of tasks) {
    const scores: Record<string, number | null> = {};
    for (const m of models) {
      const run = db.prepare(`
        SELECT score FROM runs
        WHERE model_id = ? AND task_id = ?
        ORDER BY completed_at DESC LIMIT 1
      `).get(m.id, task.id) as { score: number | null } | undefined;
      scores[m.id] = run?.score ?? null;
    }
    taskScores.push({
      task_id: task.id,
      task_name: task.name,
      phase: task.phase,
      scores
    });
  }

  return { models, phase_scores: phaseScoresMap, task_scores: taskScores };
}

// ─── Phase Detail ─────────────────────────────────────

export function getPhaseDetail(phase: number): PhaseDetail | null {
  const phaseInfo = PHASE_MAP[phase];
  if (!phaseInfo) return null;

  const tasks = getTasksByPhase(phase);
  const scores = getScoresByPhase(phase);
  const models = getAllModels();
  const modelMap = Object.fromEntries(models.map(m => [m.id, m]));
  const runs = getRunsByPhase(phase);

  const modelScores = scores
    .filter(s => modelMap[s.model_id])
    .map(s => ({
      model: modelMap[s.model_id],
      avg_score: s.avg_score ?? 0,
      pass_rate: s.pass_rate ?? 0,
      avg_duration: s.avg_duration_ms ?? 0,
      avg_cost: s.avg_cost_usd ?? 0,
      tasks_passed: s.tasks_passed ?? 0,
      total_tasks: s.total_tasks ?? 0
    }));

  const taskResults = tasks.map(task => {
    const taskRuns = runs.filter(r => r.task_id === task.id);
    const results = taskRuns.map(r => ({
      model: modelMap[r.model_id],
      score: r.score ?? null,
      status: r.status,
      duration_ms: r.duration_ms ?? null
    })).filter(r => r.model);
    return { task, results };
  });

  const scoreDistribution = scores
    .map(s => s.avg_score)
    .filter((s): s is number => s != null);

  return {
    phase: phaseInfo,
    tasks,
    model_scores: modelScores,
    task_results: taskResults,
    score_distribution: scoreDistribution
  };
}

// ─── Provider Detail ──────────────────────────────────

export function getProviderDetail(provider: string): ProviderDetail | null {
  const db = getDb();
  const models = db.prepare(
    'SELECT * FROM models WHERE LOWER(provider) = LOWER(?) ORDER BY display_name'
  ).all(provider) as Model[];

  if (models.length === 0) return null;

  const modelScores = models.map(model => {
    const phaseScores = getScoresByModel(model.id);
    let totalScore = 0;
    let phaseCount = 0;
    let totalCost = 0;
    let bestPhase: { phase: number; score: number } | null = null;
    let worstPhase: { phase: number; score: number } | null = null;

    for (const s of phaseScores) {
      if (s.avg_score != null) {
        totalScore += s.avg_score;
        phaseCount++;
        totalCost += (s.avg_cost_usd ?? 0) * (s.total_tasks ?? 0);

        if (!bestPhase || s.avg_score > bestPhase.score) {
          bestPhase = { phase: s.phase, score: s.avg_score };
        }
        if (!worstPhase || s.avg_score < worstPhase.score) {
          worstPhase = { phase: s.phase, score: s.avg_score };
        }
      }
    }

    const overallScore = phaseCount > 0 ? totalScore / phaseCount : 0;
    const costPerPoint = overallScore > 0 ? totalCost / overallScore : 0;

    return {
      model,
      overall_score: overallScore,
      phase_scores: phaseScores,
      best_phase: bestPhase,
      worst_phase: worstPhase,
      total_cost: totalCost,
      cost_per_point: costPerPoint
    };
  });

  modelScores.sort((a, b) => b.overall_score - a.overall_score);

  return { provider, models, model_scores: modelScores };
}

// ─── Cost Analysis ────────────────────────────────────

export function getCostAnalysis(): CostAnalysis {
  const allModels = getAllModels();
  const allScores = getAllScores();

  if (allModels.length === 0) {
    return { models: [], pareto_frontier: [] };
  }

  const scoreMap: Record<string, Score[]> = {};
  for (const s of allScores) {
    if (!scoreMap[s.model_id]) scoreMap[s.model_id] = [];
    scoreMap[s.model_id].push(s);
  }

  const modelData = allModels.map(model => {
    const scores = scoreMap[model.id] || [];
    let totalScore = 0;
    let totalCost = 0;
    let totalDuration = 0;
    let phaseCount = 0;
    const phaseCosts: Record<number, number> = {};

    for (const s of scores) {
      if (s.avg_score != null) {
        totalScore += s.avg_score;
        phaseCount++;
      }
      const phaseCost = (s.avg_cost_usd ?? 0) * (s.total_tasks ?? 0);
      phaseCosts[s.phase] = phaseCost;
      totalCost += phaseCost;
      totalDuration += (s.avg_duration_ms ?? 0) * (s.total_tasks ?? 0);
    }

    const overallScore = phaseCount > 0 ? totalScore / phaseCount : 0;
    const costPerPoint = overallScore > 0 ? totalCost / overallScore : Infinity;

    return {
      model,
      total_cost: totalCost,
      overall_score: overallScore,
      cost_per_point: costPerPoint,
      avg_duration: phaseCount > 0 ? totalDuration / phaseCount : 0,
      phase_costs: phaseCosts
    };
  });

  // Compute Pareto frontier (no model with both higher score AND lower cost)
  const pareto: string[] = [];
  const sorted = [...modelData].sort((a, b) => a.total_cost - b.total_cost);
  let maxScore = -1;
  for (const m of sorted) {
    if (m.overall_score > maxScore) {
      pareto.push(m.model.id);
      maxScore = m.overall_score;
    }
  }

  return { models: modelData, pareto_frontier: pareto };
}

// ─── Trends ───────────────────────────────────────────

export function getTrends(): TrendData {
  const db = getDb();
  const models = getAllModels();

  if (models.length === 0) {
    return { models: [], runs_over_time: [], provider_trends: [] };
  }

  const runsOverTime = db.prepare(`
    SELECT
      model_id,
      date(started_at) as date,
      AVG(score) as avg_score,
      COUNT(*) as run_count
    FROM runs
    WHERE score IS NOT NULL
    GROUP BY model_id, date(started_at)
    ORDER BY date(started_at)
  `).all() as TrendData['runs_over_time'];

  const providerTrends = db.prepare(`
    SELECT
      m.provider,
      date(r.started_at) as date,
      AVG(r.score) as avg_score
    FROM runs r
    JOIN models m ON r.model_id = m.id
    WHERE r.score IS NOT NULL
    GROUP BY m.provider, date(r.started_at)
    ORDER BY date(r.started_at)
  `).all() as TrendData['provider_trends'];

  return { models, runs_over_time: runsOverTime, provider_trends: providerTrends };
}

// ─── Single Run ──────────────────────────────────────

export function getRun(runId: string) {
  const db = getDb();
  const run = db.prepare(`
    SELECT r.*, t.name as task_name, t.phase as task_phase, t.difficulty as task_difficulty,
           m.display_name as model_display_name, m.provider as model_provider
    FROM runs r
    JOIN tasks t ON r.task_id = t.id
    JOIN models m ON r.model_id = m.id
    WHERE r.id = ?
  `).get(runId) as (Run & { task_name: string; task_phase: number; task_difficulty?: string; model_display_name: string; model_provider: string }) | undefined;
  return run || null;
}

// ─── Single Task + Runs ──────────────────────────────

export function getTask(taskId: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task | undefined || null;
}

export function getRunsForTask(taskId: string) {
  const db = getDb();
  return db.prepare(`
    SELECT r.*, m.display_name as model_display_name, m.provider as model_provider
    FROM runs r
    JOIN models m ON r.model_id = m.id
    WHERE r.task_id = ?
    ORDER BY r.score DESC NULLS LAST
  `).all(taskId) as (Run & { model_display_name: string; model_provider: string })[];
}

// ─── Insights ────────────────────────────────────────

export interface Insight {
  id: number;
  category: string;
  severity: string;
  message: string;
  data: string | null;
  created_at: string;
}

export function getInsights(): Insight[] {
  const db = getDb();
  return db.prepare('SELECT * FROM insights ORDER BY created_at DESC').all() as Insight[];
}
