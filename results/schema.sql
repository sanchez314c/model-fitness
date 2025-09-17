-- Model Fitness Framework - SQLite Schema
-- Initialize with: sqlite3 results/fitness.db < results/schema.sql

PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- Models registry
CREATE TABLE IF NOT EXISTS models (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  context_window INTEGER,
  pricing_input REAL,
  pricing_output REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Task definitions
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  phase INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  prompt_file TEXT NOT NULL,
  difficulty TEXT CHECK(difficulty IN ('easy', 'medium', 'hard', 'expert')),
  grading_type TEXT NOT NULL CHECK(grading_type IN ('binary', 'score', 'manual')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Individual test runs
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES models(id),
  task_id TEXT NOT NULL REFERENCES tasks(id),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  status TEXT NOT NULL CHECK(status IN ('running', 'pass', 'fail', 'error', 'timeout')),
  score REAL CHECK(score >= 0.0 AND score <= 1.0),
  duration_ms REAL,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_usd REAL,
  num_turns INTEGER,
  error_message TEXT,
  session_id TEXT,
  transcript_path TEXT
);

-- Detailed metrics per run
CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(id),
  metric_name TEXT NOT NULL,
  metric_value REAL,
  metric_text TEXT
);

-- Aggregated scores (materialized view, rebuilt after each run)
CREATE TABLE IF NOT EXISTS scores (
  model_id TEXT NOT NULL REFERENCES models(id),
  phase INTEGER NOT NULL,
  avg_score REAL,
  pass_rate REAL,
  avg_duration_ms REAL,
  avg_cost_usd REAL,
  total_tasks INTEGER,
  tasks_passed INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (model_id, phase)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_runs_model ON runs(model_id);
CREATE INDEX IF NOT EXISTS idx_runs_task ON runs(task_id);
CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
CREATE INDEX IF NOT EXISTS idx_runs_model_task ON runs(model_id, task_id);
CREATE INDEX IF NOT EXISTS idx_metrics_run ON metrics(run_id);
CREATE INDEX IF NOT EXISTS idx_scores_model ON scores(model_id);
CREATE INDEX IF NOT EXISTS idx_scores_phase ON scores(phase);
CREATE INDEX IF NOT EXISTS idx_tasks_phase ON tasks(phase);
