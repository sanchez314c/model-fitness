"""
Database helper for the Model Fitness Framework.

Wraps SQLite operations for storing/querying models, tasks, runs, metrics,
and aggregated scores.
"""

from __future__ import annotations

import csv
import io
import json
import logging
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from runner.harness import SessionResult
from runner.grader import GradeResult
from runner.task_loader import TaskDefinition

logger = logging.getLogger(__name__)

DEFAULT_DB_PATH = "/media/MasterControl-Share/model-fitness/results/fitness.db"
SCHEMA_PATH = "/media/MasterControl-Share/model-fitness/results/schema.sql"


def _now_iso() -> str:
    """Current UTC time as ISO-8601 string."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def get_connection(db_path: str | Path | None = None) -> sqlite3.Connection:
    """Open a connection to the SQLite database with standard pragmas."""
    path = str(db_path) if db_path else DEFAULT_DB_PATH
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db(db_path: str | Path | None = None) -> sqlite3.Connection:
    """Initialize the database from the schema file.

    Creates tables if they don't exist. Safe to call multiple times.
    """
    path = str(db_path) if db_path else DEFAULT_DB_PATH
    os.makedirs(os.path.dirname(path), exist_ok=True)

    conn = get_connection(path)

    if os.path.isfile(SCHEMA_PATH):
        with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
            schema_sql = f.read()
        conn.executescript(schema_sql)
        logger.info("Database initialized from schema: %s", path)
    else:
        # Inline fallback schema
        conn.executescript(_FALLBACK_SCHEMA)
        logger.warning("Schema file not found at %s; used inline fallback", SCHEMA_PATH)

    return conn


# ──────────────────────────────────────────────
# Model operations
# ──────────────────────────────────────────────


def register_model(
    conn: sqlite3.Connection,
    model_id: str,
    provider: str,
    display_name: Optional[str] = None,
    context_window: Optional[int] = None,
    pricing_input: Optional[float] = None,
    pricing_output: Optional[float] = None,
) -> str:
    """Insert or update a model in the registry.

    Uses model_id as the primary key. Returns the model_id.
    """
    if not display_name:
        display_name = model_id

    conn.execute(
        """
        INSERT INTO models (id, provider, model_id, display_name, context_window, pricing_input, pricing_output, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            provider = excluded.provider,
            display_name = excluded.display_name,
            context_window = COALESCE(excluded.context_window, models.context_window),
            pricing_input = COALESCE(excluded.pricing_input, models.pricing_input),
            pricing_output = COALESCE(excluded.pricing_output, models.pricing_output)
        """,
        (model_id, provider, model_id, display_name, context_window, pricing_input, pricing_output, _now_iso()),
    )
    conn.commit()
    logger.info("Registered model: %s (provider: %s)", model_id, provider)
    return model_id


# ──────────────────────────────────────────────
# Task operations
# ──────────────────────────────────────────────


def register_task(conn: sqlite3.Connection, task_def: TaskDefinition) -> str:
    """Insert or update a task definition. Returns the task id."""
    prompt_file = task_def.source_file or f"tasks/phase{task_def.phase}/{task_def.id}.yaml"

    conn.execute(
        """
        INSERT INTO tasks (id, phase, name, description, prompt_file, difficulty, grading_type, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            phase = excluded.phase,
            name = excluded.name,
            description = COALESCE(excluded.description, tasks.description),
            prompt_file = excluded.prompt_file,
            difficulty = excluded.difficulty,
            grading_type = excluded.grading_type
        """,
        (task_def.id, task_def.phase, task_def.name, task_def.description,
         prompt_file, task_def.difficulty, task_def.grading_type, _now_iso()),
    )
    conn.commit()
    logger.debug("Registered task: %s", task_def.id)
    return task_def.id


# ──────────────────────────────────────────────
# Run operations
# ──────────────────────────────────────────────


def save_run(
    conn: sqlite3.Connection,
    session: SessionResult,
    grade: GradeResult,
) -> str:
    """Insert a run record and associated metrics. Returns the run id."""
    run_id = uuid.uuid4().hex[:16]
    started_at = _now_iso()
    completed_at = _now_iso()

    # Map grade to status if session didn't error/timeout
    if session.status in ("error", "timeout"):
        status = session.status
    elif grade.passed:
        status = "pass"
    else:
        status = "fail"

    conn.execute(
        """
        INSERT INTO runs (id, model_id, task_id, started_at, completed_at, status,
                         score, duration_ms, tokens_in, tokens_out, cost_usd,
                         num_turns, error_message, session_id, transcript_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            run_id,
            session.model_id,
            session.task_id,
            started_at,
            completed_at,
            status,
            grade.score,
            session.total_duration_ms,
            session.total_tokens_in,
            session.total_tokens_out,
            session.total_cost_usd,
            len(session.turns),
            session.error_message,
            session.session_id,
            session.transcript_path,
        ),
    )

    # Save per-turn metrics
    for turn in session.turns:
        _save_metric(conn, run_id, f"turn_{turn.turn_index}_duration_ms", turn.duration_ms)
        _save_metric(conn, run_id, f"turn_{turn.turn_index}_tokens_in", float(turn.tokens_in))
        _save_metric(conn, run_id, f"turn_{turn.turn_index}_tokens_out", float(turn.tokens_out))
        _save_metric(conn, run_id, f"turn_{turn.turn_index}_cost_usd", turn.cost_usd)
        if turn.tool_calls:
            _save_metric(conn, run_id, f"turn_{turn.turn_index}_tool_calls", float(len(turn.tool_calls)))
        if turn.error:
            _save_metric_text(conn, run_id, f"turn_{turn.turn_index}_error", turn.error)

    # Save grade details as metrics
    _save_metric(conn, run_id, "grade_score", grade.score)
    _save_metric_text(conn, run_id, "grade_reason", grade.reason)
    if grade.details:
        _save_metric_text(conn, run_id, "grade_details", json.dumps(grade.details, default=str))

    conn.commit()
    logger.info("Saved run %s: model=%s task=%s status=%s score=%.2f",
                run_id, session.model_id, session.task_id, status, grade.score)
    return run_id


def _save_metric(conn: sqlite3.Connection, run_id: str, name: str, value: float) -> None:
    """Insert a numeric metric."""
    conn.execute(
        "INSERT INTO metrics (run_id, metric_name, metric_value) VALUES (?, ?, ?)",
        (run_id, name, value),
    )


def _save_metric_text(conn: sqlite3.Connection, run_id: str, name: str, text: str) -> None:
    """Insert a text metric."""
    conn.execute(
        "INSERT INTO metrics (run_id, metric_name, metric_text) VALUES (?, ?, ?)",
        (run_id, name, text),
    )


# ──────────────────────────────────────────────
# Score aggregation
# ──────────────────────────────────────────────


def rebuild_scores(conn: sqlite3.Connection) -> int:
    """Recalculate the aggregated scores table from runs.

    Deletes existing scores and rebuilds from scratch.
    Returns the number of score rows inserted.
    """
    conn.execute("DELETE FROM scores")

    cursor = conn.execute(
        """
        SELECT
            r.model_id,
            t.phase,
            AVG(r.score) AS avg_score,
            CAST(SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) AS REAL) / COUNT(*) AS pass_rate,
            AVG(r.duration_ms) AS avg_duration_ms,
            AVG(r.cost_usd) AS avg_cost_usd,
            COUNT(*) AS total_tasks,
            SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) AS tasks_passed
        FROM runs r
        JOIN tasks t ON r.task_id = t.id
        GROUP BY r.model_id, t.phase
        """
    )

    rows = cursor.fetchall()
    now = _now_iso()

    for row in rows:
        conn.execute(
            """
            INSERT INTO scores (model_id, phase, avg_score, pass_rate, avg_duration_ms, avg_cost_usd,
                              total_tasks, tasks_passed, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (row["model_id"], row["phase"], row["avg_score"], row["pass_rate"],
             row["avg_duration_ms"], row["avg_cost_usd"], row["total_tasks"],
             row["tasks_passed"], now),
        )

    conn.commit()
    logger.info("Rebuilt scores table: %d rows", len(rows))
    return len(rows)


# ──────────────────────────────────────────────
# Query operations
# ──────────────────────────────────────────────


def get_model_results(conn: sqlite3.Connection, model_id: str) -> list[dict]:
    """Get all runs for a model, joined with task info."""
    cursor = conn.execute(
        """
        SELECT
            r.id AS run_id,
            r.task_id,
            t.name AS task_name,
            t.phase,
            t.difficulty,
            r.status,
            r.score,
            r.duration_ms,
            r.tokens_in,
            r.tokens_out,
            r.cost_usd,
            r.num_turns,
            r.error_message,
            r.started_at,
            r.completed_at,
            r.transcript_path
        FROM runs r
        JOIN tasks t ON r.task_id = t.id
        WHERE r.model_id = ?
        ORDER BY t.phase, t.name
        """,
        (model_id,),
    )
    return [dict(row) for row in cursor.fetchall()]


def get_model_scores(conn: sqlite3.Connection, model_id: str) -> list[dict]:
    """Get aggregated scores per phase for a model."""
    cursor = conn.execute(
        """
        SELECT phase, avg_score, pass_rate, avg_duration_ms, avg_cost_usd,
               total_tasks, tasks_passed, updated_at
        FROM scores
        WHERE model_id = ?
        ORDER BY phase
        """,
        (model_id,),
    )
    return [dict(row) for row in cursor.fetchall()]


def get_comparison(conn: sqlite3.Connection, model_ids: list[str]) -> list[dict]:
    """Get comparative data for multiple models.

    Returns per-model per-phase scores plus overall aggregates.
    """
    if not model_ids:
        return []

    placeholders = ",".join("?" for _ in model_ids)

    # Per-phase scores
    cursor = conn.execute(
        f"""
        SELECT
            s.model_id,
            m.display_name,
            m.provider,
            s.phase,
            s.avg_score,
            s.pass_rate,
            s.avg_duration_ms,
            s.avg_cost_usd,
            s.total_tasks,
            s.tasks_passed
        FROM scores s
        JOIN models m ON s.model_id = m.id
        WHERE s.model_id IN ({placeholders})
        ORDER BY s.model_id, s.phase
        """,
        model_ids,
    )
    phase_scores = [dict(row) for row in cursor.fetchall()]

    # Overall aggregates
    cursor = conn.execute(
        f"""
        SELECT
            r.model_id,
            m.display_name,
            m.provider,
            AVG(r.score) AS overall_avg_score,
            CAST(SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) AS REAL) / COUNT(*) AS overall_pass_rate,
            AVG(r.duration_ms) AS overall_avg_duration_ms,
            SUM(r.cost_usd) AS total_cost_usd,
            COUNT(*) AS total_runs,
            SUM(r.tokens_in) AS total_tokens_in,
            SUM(r.tokens_out) AS total_tokens_out
        FROM runs r
        JOIN models m ON r.model_id = m.id
        WHERE r.model_id IN ({placeholders})
        GROUP BY r.model_id
        ORDER BY overall_avg_score DESC
        """,
        model_ids,
    )
    overall = [dict(row) for row in cursor.fetchall()]

    return {
        "models": overall,
        "phases": phase_scores,
    }


def list_models(conn: sqlite3.Connection) -> list[dict]:
    """List all registered models."""
    cursor = conn.execute(
        "SELECT id, provider, display_name, context_window, pricing_input, pricing_output, created_at FROM models ORDER BY provider, id"
    )
    return [dict(row) for row in cursor.fetchall()]


# ──────────────────────────────────────────────
# Export
# ──────────────────────────────────────────────


def export_results(
    conn: sqlite3.Connection,
    fmt: str,
    output: Optional[str] = None,
    model_id: Optional[str] = None,
) -> str:
    """Export results to CSV or JSON.

    If model_id is provided, exports only that model. Otherwise exports all.
    Returns the output as a string if output is None, else writes to file and returns path.
    """
    if model_id:
        rows = get_model_results(conn, model_id)
    else:
        cursor = conn.execute(
            """
            SELECT
                r.id AS run_id,
                r.model_id,
                m.display_name,
                m.provider,
                r.task_id,
                t.name AS task_name,
                t.phase,
                t.difficulty,
                r.status,
                r.score,
                r.duration_ms,
                r.tokens_in,
                r.tokens_out,
                r.cost_usd,
                r.num_turns,
                r.error_message,
                r.started_at,
                r.completed_at
            FROM runs r
            JOIN tasks t ON r.task_id = t.id
            JOIN models m ON r.model_id = m.id
            ORDER BY m.provider, r.model_id, t.phase, t.name
            """
        )
        rows = [dict(row) for row in cursor.fetchall()]

    if not rows:
        content = "No results found.\n" if fmt == "csv" else "[]"
    elif fmt == "json":
        content = json.dumps(rows, indent=2, default=str)
    elif fmt == "csv":
        buf = io.StringIO()
        if rows:
            writer = csv.DictWriter(buf, fieldnames=rows[0].keys())
            writer.writeheader()
            writer.writerows(rows)
        content = buf.getvalue()
    else:
        content = json.dumps(rows, indent=2, default=str)

    if output:
        os.makedirs(os.path.dirname(output) or ".", exist_ok=True)
        with open(output, "w", encoding="utf-8") as f:
            f.write(content)
        logger.info("Exported %d rows to %s (%s)", len(rows), output, fmt)
        return output

    return content


# ──────────────────────────────────────────────
# Fallback schema (used if schema.sql is missing)
# ──────────────────────────────────────────────

_FALLBACK_SCHEMA = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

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

CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(id),
  metric_name TEXT NOT NULL,
  metric_value REAL,
  metric_text TEXT
);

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

CREATE INDEX IF NOT EXISTS idx_runs_model ON runs(model_id);
CREATE INDEX IF NOT EXISTS idx_runs_task ON runs(task_id);
CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
CREATE INDEX IF NOT EXISTS idx_runs_model_task ON runs(model_id, task_id);
CREATE INDEX IF NOT EXISTS idx_metrics_run ON metrics(run_id);
CREATE INDEX IF NOT EXISTS idx_scores_model ON scores(model_id);
CREATE INDEX IF NOT EXISTS idx_scores_phase ON scores(phase);
CREATE INDEX IF NOT EXISTS idx_tasks_phase ON tasks(phase);
"""
