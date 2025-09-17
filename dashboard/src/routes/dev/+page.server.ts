import { getDb } from '$lib/server/db';
import fs from 'fs';
import path from 'path';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const db = getDb();

  // Find all fitness log files in /tmp
  const logDir = '/tmp';
  const logFiles: { filename: string; lines: string[] }[] = [];

  try {
    const files = fs.readdirSync(logDir).filter((f: string) => f.startsWith('fitness-') && f.endsWith('.log'));
    for (const file of files) {
      try {
        const content = fs.readFileSync(path.join(logDir, file), 'utf-8');
        const lines = content.split('\n').filter(Boolean);
        const tail = lines.slice(-150);
        logFiles.push({ filename: file, lines: tail });
      } catch { /* skip unreadable */ }
    }
  } catch { /* /tmp not readable */ }

  // Sort log files: most recently modified first
  logFiles.sort((a, b) => {
    try {
      const aStat = fs.statSync(path.join(logDir, a.filename));
      const bStat = fs.statSync(path.join(logDir, b.filename));
      return bStat.mtimeMs - aStat.mtimeMs;
    } catch {
      return 0;
    }
  });

  // Recent runs (last 20)
  const recentRuns = db.prepare(`
    SELECT r.id, r.model_id, r.task_id, r.status, r.score, r.duration_ms,
           r.cost_usd, r.completed_at, r.quality_score, r.efficiency_score,
           r.loop_count, r.tool_call_count,
           t.name as task_name, t.phase as task_phase,
           m.display_name, m.provider
    FROM runs r
    JOIN tasks t ON r.task_id = t.id
    JOIN models m ON r.model_id = m.id
    ORDER BY r.completed_at DESC
    LIMIT 20
  `).all();

  // Active models (runs in last 2 hours)
  const activeModels = db.prepare(`
    SELECT DISTINCT r.model_id, m.display_name, m.provider,
           COUNT(*) as run_count,
           MAX(r.completed_at) as last_run
    FROM runs r
    JOIN models m ON r.model_id = m.id
    WHERE r.completed_at > datetime('now', '-2 hours')
    GROUP BY r.model_id
    ORDER BY last_run DESC
  `).all();

  // Total task count for progress calculation
  const totalTasks = db.prepare('SELECT COUNT(*) as cnt FROM tasks').get() as { cnt: number };

  // Per-model completed task count (for progress bars)
  const modelProgress = db.prepare(`
    SELECT model_id, COUNT(DISTINCT task_id) as completed
    FROM runs
    WHERE status IN ('pass', 'fail')
    GROUP BY model_id
  `).all() as { model_id: string; completed: number }[];

  const progressMap: Record<string, number> = {};
  for (const mp of modelProgress) {
    progressMap[mp.model_id] = mp.completed;
  }

  return {
    logs: logFiles,
    recentRuns,
    activeModels,
    totalTasks: totalTasks.cnt,
    progressMap
  };
};
