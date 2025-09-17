"""
Main orchestrator CLI for the Model Fitness Framework.

Usage:
    python -m runner.runner --model <model> --provider <provider> [--phases 0,1,2] [--task <id>]
    python -m runner.runner --list-models
    python -m runner.runner --results <model>
    python -m runner.runner --compare <model1,model2>
    python -m runner.runner --export csv --output results.csv
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Optional

from runner.harness import ClaudeTestHarness, SessionResult, CLAUDE_X_BIN
from runner.grader import grade_task, GradeResult
from runner.task_loader import load_tasks, get_task_by_id, list_phases, TaskDefinition
from runner import db

logger = logging.getLogger(__name__)

PROJECT_ROOT = Path("/media/MasterControl-Share/model-fitness")
FIXTURES_DIR = PROJECT_ROOT / "fixtures"


# ──────────────────────────────────────────────
# Summary/Report Formatting
# ──────────────────────────────────────────────


def _format_duration(ms: float) -> str:
    """Format milliseconds into human-readable duration."""
    if ms < 1000:
        return f"{ms:.0f}ms"
    secs = ms / 1000
    if secs < 60:
        return f"{secs:.1f}s"
    mins = secs / 60
    return f"{mins:.1f}m"


def _format_cost(usd: float) -> str:
    """Format cost in USD."""
    if usd < 0.01:
        return f"${usd:.4f}"
    return f"${usd:.2f}"


def _status_icon(status: str) -> str:
    """Return a plain-text status indicator."""
    return {
        "pass": "[PASS]",
        "fail": "[FAIL]",
        "error": "[ERR ]",
        "timeout": "[TIME]",
    }.get(status, "[????]")


def print_run_summary(
    task: TaskDefinition,
    session: SessionResult,
    grade: GradeResult,
) -> None:
    """Print a summary line for a single task run."""
    icon = _status_icon(session.status if session.status in ("error", "timeout") else ("pass" if grade.passed else "fail"))
    score_str = f"{grade.score:.0%}"
    dur = _format_duration(session.total_duration_ms)
    cost = _format_cost(session.total_cost_usd)

    print(f"  {icon} P{task.phase:02d} | {task.id:<30s} | score: {score_str:>5s} | {dur:>8s} | {cost:>8s} | {grade.reason[:60]}")


def print_model_report(model_id: str, conn) -> None:
    """Print a full report for a model from the database."""
    results = db.get_model_results(conn, model_id)
    scores = db.get_model_scores(conn, model_id)

    if not results:
        print(f"\nNo results found for model: {model_id}")
        return

    print(f"\n{'='*90}")
    print(f"  MODEL FITNESS REPORT: {model_id}")
    print(f"{'='*90}")

    # Overall summary
    total_runs = len(results)
    passed = sum(1 for r in results if r["status"] == "pass")
    failed = sum(1 for r in results if r["status"] == "fail")
    errors = sum(1 for r in results if r["status"] == "error")
    timeouts = sum(1 for r in results if r["status"] == "timeout")
    total_cost = sum(r["cost_usd"] or 0 for r in results)
    total_tokens = sum((r["tokens_in"] or 0) + (r["tokens_out"] or 0) for r in results)
    avg_score = sum(r["score"] or 0 for r in results) / total_runs if total_runs else 0

    print(f"\n  Overall: {passed}/{total_runs} passed ({avg_score:.0%} avg score)")
    print(f"  Status:  {passed} pass, {failed} fail, {errors} error, {timeouts} timeout")
    print(f"  Cost:    {_format_cost(total_cost)} total | Tokens: {total_tokens:,}")

    # Per-phase breakdown
    if scores:
        print(f"\n  {'Phase':<10s} {'Score':>8s} {'Pass Rate':>10s} {'Avg Time':>10s} {'Avg Cost':>10s} {'Tasks':>8s}")
        print(f"  {'-'*56}")
        for s in scores:
            phase_str = f"Phase {s['phase']}"
            score_str = f"{s['avg_score']:.0%}" if s["avg_score"] is not None else "N/A"
            rate_str = f"{s['pass_rate']:.0%}" if s["pass_rate"] is not None else "N/A"
            dur_str = _format_duration(s["avg_duration_ms"]) if s["avg_duration_ms"] else "N/A"
            cost_str = _format_cost(s["avg_cost_usd"]) if s["avg_cost_usd"] else "N/A"
            tasks_str = f"{s['tasks_passed']}/{s['total_tasks']}"
            print(f"  {phase_str:<10s} {score_str:>8s} {rate_str:>10s} {dur_str:>10s} {cost_str:>10s} {tasks_str:>8s}")

    # Per-task detail
    print(f"\n  {'Status':<8s} {'Phase':>5s} {'Task':<30s} {'Score':>7s} {'Time':>10s} {'Cost':>10s}")
    print(f"  {'-'*75}")
    for r in results:
        icon = _status_icon(r["status"])
        score_str = f"{r['score']:.0%}" if r["score"] is not None else "N/A"
        dur_str = _format_duration(r["duration_ms"]) if r["duration_ms"] else "N/A"
        cost_str = _format_cost(r["cost_usd"]) if r["cost_usd"] else "N/A"
        name = (r["task_name"] or r["task_id"])[:28]
        print(f"  {icon} {r['phase']:>5d} {name:<30s} {score_str:>7s} {dur_str:>10s} {cost_str:>10s}")
        if r["error_message"]:
            print(f"           Error: {r['error_message'][:70]}")

    print(f"\n{'='*90}\n")


def print_comparison(comparison: dict) -> None:
    """Print a model comparison report."""
    models = comparison.get("models", [])
    phases = comparison.get("phases", [])

    if not models:
        print("\nNo comparison data available.")
        return

    print(f"\n{'='*100}")
    print(f"  MODEL COMPARISON")
    print(f"{'='*100}")

    # Overall rankings
    print(f"\n  {'#':>3s}  {'Model':<35s} {'Provider':<12s} {'Score':>7s} {'Pass%':>7s} {'Avg Time':>10s} {'Total$':>9s} {'Runs':>6s}")
    print(f"  {'-'*92}")
    for i, m in enumerate(models, 1):
        score = f"{m['overall_avg_score']:.0%}" if m["overall_avg_score"] is not None else "N/A"
        rate = f"{m['overall_pass_rate']:.0%}" if m["overall_pass_rate"] is not None else "N/A"
        dur = _format_duration(m["overall_avg_duration_ms"]) if m["overall_avg_duration_ms"] else "N/A"
        cost = _format_cost(m["total_cost_usd"]) if m["total_cost_usd"] else "N/A"
        name = (m["display_name"] or m["model_id"])[:33]
        print(f"  {i:>3d}. {name:<35s} {m['provider']:<12s} {score:>7s} {rate:>7s} {dur:>10s} {cost:>9s} {m['total_runs']:>6d}")

    # Per-phase comparison grid
    if phases:
        # Get unique phases
        phase_nums = sorted(set(p["phase"] for p in phases))
        model_ids = [m["model_id"] for m in models]

        print(f"\n  Per-Phase Scores:")
        header = f"  {'Model':<35s}" + "".join(f" P{p:<5d}" for p in phase_nums)
        print(header)
        print(f"  {'-'*(35 + 7 * len(phase_nums))}")

        for mid in model_ids:
            model_phases = {p["phase"]: p for p in phases if p["model_id"] == mid}
            name = mid[:33]
            cells = []
            for pn in phase_nums:
                if pn in model_phases:
                    s = model_phases[pn]["avg_score"]
                    cells.append(f" {s:.0%}  " if s is not None else "  N/A  ")
                else:
                    cells.append("   -   ")
            print(f"  {name:<35s}{''.join(cells)}")

    print(f"\n{'='*100}\n")


# ──────────────────────────────────────────────
# Task execution
# ──────────────────────────────────────────────


def create_working_dir(model: str, task: TaskDefinition) -> str:
    """Create an isolated working directory for a task run.

    Initializes a git repo so Claude Code anchors its project root here
    instead of walking up the tree and potentially resolving to ~/ .
    """
    safe_model = model.replace("/", "_").replace(":", "_")
    dirname = f"fitness-{safe_model}-p{task.phase}-{task.id}"
    workdir = os.path.join(tempfile.gettempdir(), dirname)

    # Clean up any previous run
    if os.path.exists(workdir):
        shutil.rmtree(workdir, ignore_errors=True)

    os.makedirs(workdir, exist_ok=True)

    # git init so Claude Code locks onto this dir as project root
    subprocess.run(
        ["git", "init", "-q"],
        cwd=workdir,
        capture_output=True,
        timeout=10,
    )

    return workdir


def copy_fixture(fixture_name: str, dest: str) -> bool:
    """Copy a fixture directory into the working directory. Returns success."""
    fixture_path = FIXTURES_DIR / fixture_name
    if not fixture_path.is_dir():
        logger.warning("Fixture not found: %s", fixture_path)
        return False

    contents = list(fixture_path.iterdir())
    if not contents:
        logger.warning("Fixture directory is empty: %s", fixture_path)
        return False

    for item in contents:
        target = Path(dest) / item.name
        if item.is_dir():
            shutil.copytree(str(item), str(target), dirs_exist_ok=True)
        else:
            shutil.copy2(str(item), str(target))

    logger.info("Copied fixture '%s' (%d items) to '%s'", fixture_name, len(contents), dest)
    return True


def run_task(
    model: str,
    task: TaskDefinition,
    timeout: int = 300,
    budget: float = 5.0,
) -> tuple[SessionResult, GradeResult]:
    """Execute a single task and grade the result.

    Returns (SessionResult, GradeResult).
    """
    workdir = create_working_dir(model, task)

    # Copy fixture if specified
    if task.fixture:
        copy_fixture(task.fixture, workdir)

    harness = ClaudeTestHarness(
        model=model,
        timeout=timeout,
        budget=budget,
        working_dir=workdir,
    )

    try:
        if task.multi_turn and len(task.prompts) > 1:
            session = harness.run_multi_turn(
                task_id=task.id,
                prompts=task.prompts,
                fixture=None,  # Already copied
            )
        else:
            prompt = task.prompts[0] if task.prompts else f"Task: {task.name}"
            session = harness.run_single_turn(
                task_id=task.id,
                prompt=prompt,
                fixture=None,  # Already copied
            )
    except Exception as exc:
        logger.exception("Task %s crashed", task.id)
        session = SessionResult(
            model_id=model,
            task_id=task.id,
            session_id="error",
            status="error",
            error_message=str(exc),
        )

    # Grade the result
    response_text = "\n".join(t.response_text for t in session.turns if t.response_text)

    try:
        grade = grade_task(
            grading_specs=task.grading,
            working_dir=workdir,
            response_text=response_text,
        )
    except Exception as exc:
        logger.exception("Grading failed for task %s", task.id)
        grade = GradeResult(
            passed=False,
            score=0.0,
            reason=f"Grading error: {exc}",
        )

    # Update session status based on grade
    if session.status not in ("error", "timeout"):
        session.status = "pass" if grade.passed else "fail"

    return session, grade


def run_model(
    model: str,
    provider: str,
    phases: Optional[list[int]] = None,
    task_id: Optional[str] = None,
    timeout: int = 300,
    budget: float = 5.0,
    db_path: Optional[str] = None,
) -> None:
    """Run the full fitness test suite for a model."""
    conn = db.init_db(db_path)

    # Register model
    db.register_model(conn, model_id=model, provider=provider)

    # Load tasks
    if task_id:
        task = get_task_by_id(task_id)
        if not task:
            print(f"ERROR: Task '{task_id}' not found.")
            conn.close()
            return
        tasks = [task]
    else:
        tasks = load_tasks(phases=phases)

    if not tasks:
        print("No tasks found to run.")
        if phases:
            available = list_phases()
            print(f"  Available phases: {available}")
            print(f"  Requested phases: {phases}")
            print(f"  Note: Phase directories need .yaml task definition files.")
        conn.close()
        return

    # Register all tasks
    for task in tasks:
        db.register_task(conn, task)

    total = len(tasks)
    print(f"\n{'='*90}")
    print(f"  MODEL FITNESS TEST: {model}")
    print(f"  Provider: {provider}")
    print(f"  Tasks: {total}")
    print(f"  Phases: {sorted(set(t.phase for t in tasks))}")
    print(f"  Timeout: {timeout}s/turn | Budget: ${budget:.2f}")
    print(f"{'='*90}\n")

    passed = 0
    failed = 0
    errors = 0
    total_cost = 0.0
    suite_start = time.monotonic_ns() // 1_000_000

    for i, task in enumerate(tasks, 1):
        print(f"\n  [{i}/{total}] Running: {task.id} (Phase {task.phase}, {task.difficulty})")
        print(f"          Prompts: {len(task.prompts)}, Multi-turn: {task.multi_turn}")

        try:
            session, grade = run_task(model, task, timeout=timeout, budget=budget)
        except Exception as exc:
            logger.exception("Fatal error on task %s", task.id)
            session = SessionResult(
                model_id=model,
                task_id=task.id,
                session_id="fatal",
                status="error",
                error_message=f"Fatal: {exc}",
            )
            grade = GradeResult(passed=False, score=0.0, reason=f"Fatal error: {exc}")

        # Store results
        try:
            db.save_run(conn, session, grade)
        except Exception as exc:
            logger.error("Failed to save run for %s: %s", task.id, exc)

        # Track totals
        total_cost += session.total_cost_usd
        if session.status in ("error", "timeout"):
            errors += 1
        elif grade.passed:
            passed += 1
        else:
            failed += 1

        print_run_summary(task, session, grade)

        # Budget check
        if total_cost >= budget:
            print(f"\n  ** BUDGET EXHAUSTED ** (${total_cost:.2f} >= ${budget:.2f})")
            print(f"  Stopping after {i}/{total} tasks.")
            break

    suite_elapsed = (time.monotonic_ns() // 1_000_000) - suite_start

    # Rebuild aggregated scores
    try:
        db.rebuild_scores(conn)
    except Exception as exc:
        logger.error("Failed to rebuild scores: %s", exc)

    # Print final summary
    print(f"\n{'='*90}")
    print(f"  SUITE COMPLETE: {model}")
    print(f"{'='*90}")
    print(f"  Results:  {passed} pass, {failed} fail, {errors} error/timeout")
    print(f"  Score:    {passed}/{passed + failed + errors} ({passed / (passed + failed + errors):.0%})" if (passed + failed + errors) > 0 else "  Score:    N/A")
    print(f"  Duration: {_format_duration(suite_elapsed)}")
    print(f"  Cost:     {_format_cost(total_cost)}")
    print(f"  DB:       {db_path or db.DEFAULT_DB_PATH}")
    print(f"{'='*90}\n")

    conn.close()


# ──────────────────────────────────────────────
# List models from claude-x
# ──────────────────────────────────────────────


def list_claude_x_models() -> None:
    """List available models by running claude-x --list-models (if supported).

    Falls back to a provider listing from the known set.
    """
    try:
        proc = subprocess.run(
            [CLAUDE_X_BIN, "--help"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        # Check if there's a model listing capability
        if "--list-models" in proc.stdout or "--list-models" in (proc.stderr or ""):
            proc2 = subprocess.run(
                [CLAUDE_X_BIN, "--list-models"],
                capture_output=True,
                text=True,
                timeout=30,
            )
            if proc2.returncode == 0 and proc2.stdout.strip():
                print(proc2.stdout)
                return
    except Exception:
        pass

    # Fallback: print known providers
    print("\nClaude X supported providers and example models:")
    print(f"{'='*65}")
    providers = [
        ("zai", "Z.ai (default)", "glm-4.7, glm-5.1"),
        ("xai", "xAI", "grok-4, grok-4-vision"),
        ("gemini", "Google Gemini", "gemini-3.1-pro, gemini-2.5-pro"),
        ("openai", "OpenAI", "gpt-5, o4-mini"),
        ("deepseek", "DeepSeek", "deepseek-chat, deepseek-reasoner"),
        ("minimax", "Minimax", "MiniMax-M1"),
        ("moonshot", "Moonshot", "moonshot-v1-128k"),
        ("groq", "Groq", "llama-4-scout-17b"),
        ("mistral", "Mistral", "mistral-large-latest"),
        ("nvidia", "NVIDIA NIM", "meta/llama-4-maverick"),
        ("nvidia-free", "NVIDIA Free", "meta/llama-4-scout"),
        ("openrouter", "OpenRouter", "various"),
        ("openrouter-free", "OpenRouter Free", "various"),
        ("ollama", "Ollama (local)", "qwen3:32b"),
    ]
    for code, name, models in providers:
        print(f"  {code:<16s} {name:<22s} {models}")
    print(f"\nUsage: ./fitness-test --model <model-id> --provider <provider-code>")
    print(f"Full model list depends on provider API keys configured in ~/.bashrc\n")


# ──────────────────────────────────────────────
# CLI
# ──────────────────────────────────────────────


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="fitness-test",
        description="Model Fitness Framework - Benchmark AI coding models on real-world tasks",
    )

    # Run mode
    run_group = parser.add_argument_group("Run tests")
    run_group.add_argument("--model", type=str, help="Model identifier (e.g., 'gemini-3.1-pro-preview')")
    run_group.add_argument("--provider", type=str, help="Provider name (e.g., 'gemini', 'xai', 'zai')")
    run_group.add_argument("--phases", type=str, help="Comma-separated phase numbers (default: all)")
    run_group.add_argument("--task", type=str, help="Run a specific task by ID")
    run_group.add_argument("--timeout", type=int, default=300, help="Per-turn timeout in seconds (default: 300)")
    run_group.add_argument("--budget", type=float, default=5.00, help="Max budget per model in USD (default: 5.00)")

    # Info mode
    info_group = parser.add_argument_group("Information")
    info_group.add_argument("--list-models", action="store_true", help="List available models from claude-x")
    info_group.add_argument("--list-tasks", action="store_true", help="List loaded task definitions")
    info_group.add_argument("--list-phases", action="store_true", help="List available phases")

    # Results mode
    results_group = parser.add_argument_group("Results")
    results_group.add_argument("--results", type=str, metavar="MODEL", help="Show results for a model")
    results_group.add_argument("--compare", type=str, metavar="MODELS", help="Compare models (comma-separated)")

    # Export mode
    export_group = parser.add_argument_group("Export")
    export_group.add_argument("--export", type=str, choices=["csv", "json"], help="Export results format")
    export_group.add_argument("--output", type=str, help="Output file for export")

    # Database
    parser.add_argument("--db", type=str, default=None, help=f"SQLite DB path (default: {db.DEFAULT_DB_PATH})")

    # Logging
    parser.add_argument("--verbose", "-v", action="store_true", help="Verbose logging")
    parser.add_argument("--debug", action="store_true", help="Debug logging")

    return parser


def main(argv: Optional[list[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    # Configure logging
    log_level = logging.WARNING
    if args.verbose:
        log_level = logging.INFO
    if args.debug:
        log_level = logging.DEBUG

    logging.basicConfig(
        level=log_level,
        format="%(asctime)s [%(levelname)-5s] %(name)s: %(message)s",
        datefmt="%H:%M:%S",
    )

    # List models
    if args.list_models:
        list_claude_x_models()
        return 0

    # List phases
    if args.list_phases:
        phases = list_phases()
        print(f"\nAvailable phases: {phases}")
        for p in phases:
            tasks = load_tasks(phases=[p])
            print(f"  Phase {p}: {len(tasks)} tasks")
            for t in tasks:
                print(f"    - {t.id}: {t.name} ({t.difficulty}, {len(t.prompts)} prompts)")
        return 0

    # List tasks
    if args.list_tasks:
        phase_filter = None
        if args.phases:
            phase_filter = [int(p.strip()) for p in args.phases.split(",")]
        tasks = load_tasks(phases=phase_filter)
        print(f"\nLoaded {len(tasks)} tasks:")
        for t in tasks:
            multi = "multi-turn" if t.multi_turn else "single-turn"
            print(f"  P{t.phase:02d} | {t.id:<30s} | {t.name:<35s} | {t.difficulty:<8s} | {multi} | {len(t.prompts)} prompts")
        return 0

    # Show results
    if args.results:
        conn = db.init_db(args.db)
        print_model_report(args.results, conn)
        conn.close()
        return 0

    # Compare models
    if args.compare:
        model_ids = [m.strip() for m in args.compare.split(",")]
        conn = db.init_db(args.db)
        comparison = db.get_comparison(conn, model_ids)
        print_comparison(comparison)
        conn.close()
        return 0

    # Export
    if args.export:
        conn = db.init_db(args.db)
        result = db.export_results(conn, args.export, args.output)
        if args.output:
            print(f"Exported to: {result}")
        else:
            print(result)
        conn.close()
        return 0

    # Run mode -- requires model and provider
    if args.model and args.provider:
        phase_filter = None
        if args.phases:
            phase_filter = [int(p.strip()) for p in args.phases.split(",")]

        run_model(
            model=args.model,
            provider=args.provider,
            phases=phase_filter,
            task_id=args.task,
            timeout=args.timeout,
            budget=args.budget,
            db_path=args.db,
        )
        return 0

    if args.model and not args.provider:
        print("ERROR: --provider is required when running tests (e.g., --provider gemini)")
        return 1

    # No action specified
    parser.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())
