"""
Automated grading functions for model fitness tests.

Each grading function returns a GradeResult with pass/fail, score (0.0-1.0),
reason string, and optional details dict.
"""

from __future__ import annotations

import json
import logging
import os
import subprocess
from dataclasses import dataclass, field, asdict
from typing import Callable, Optional

logger = logging.getLogger(__name__)


@dataclass
class GradeResult:
    """Result from a grading check."""
    passed: bool
    score: float  # 0.0 to 1.0
    reason: str
    details: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class GradeCheck:
    """A single check within a multi-check grading."""
    name: str
    check_fn: Callable[[], GradeResult]
    weight: float = 1.0


# ──────────────────────────────────────────────
# Individual grading functions
# ──────────────────────────────────────────────


def grade_file_exists(path: str) -> GradeResult:
    """Check if the model created the expected file."""
    exists = os.path.exists(path)
    is_file = os.path.isfile(path) if exists else False
    is_dir = os.path.isdir(path) if exists else False

    if is_file:
        size = os.path.getsize(path)
        return GradeResult(
            passed=True,
            score=1.0,
            reason=f"File exists: {path} ({size} bytes)",
            details={"path": path, "size": size},
        )
    elif is_dir:
        return GradeResult(
            passed=True,
            score=0.8,
            reason=f"Path exists as directory (expected file): {path}",
            details={"path": path, "is_dir": True},
        )
    else:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"File not found: {path}",
            details={"path": path},
        )


def grade_file_contains(path: str, expected: list[str]) -> GradeResult:
    """Check if a file contains all expected strings."""
    if not os.path.isfile(path):
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"File not found: {path}",
            details={"path": path, "expected": expected},
        )

    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
    except Exception as exc:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Failed to read {path}: {exc}",
            details={"path": path, "error": str(exc)},
        )

    found: list[str] = []
    missing: list[str] = []
    for exp in expected:
        if exp.lower() in content.lower():
            found.append(exp)
        else:
            missing.append(exp)

    total = len(expected)
    score = len(found) / total if total > 0 else 0.0
    passed = len(missing) == 0

    return GradeResult(
        passed=passed,
        score=score,
        reason=f"Found {len(found)}/{total} expected strings in {path}"
        + (f" (missing: {missing})" if missing else ""),
        details={"path": path, "found": found, "missing": missing},
    )


def grade_command_succeeds(cmd: str, cwd: str, timeout: int = 120) -> GradeResult:
    """Check if a command exits with code 0."""
    if not os.path.isdir(cwd):
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Working directory not found: {cwd}",
            details={"cmd": cmd, "cwd": cwd},
        )

    try:
        proc = subprocess.run(
            cmd,
            shell=True,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=cwd,
            env={**os.environ, "CI": "true", "NODE_ENV": "test"},
        )
        passed = proc.returncode == 0
        score = 1.0 if passed else 0.0
        stdout_tail = (proc.stdout or "")[-1000:]
        stderr_tail = (proc.stderr or "")[-1000:]

        return GradeResult(
            passed=passed,
            score=score,
            reason=f"Command {'succeeded' if passed else 'failed'} (exit {proc.returncode}): {cmd}",
            details={
                "cmd": cmd,
                "cwd": cwd,
                "returncode": proc.returncode,
                "stdout_tail": stdout_tail,
                "stderr_tail": stderr_tail,
            },
        )
    except subprocess.TimeoutExpired:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Command timed out after {timeout}s: {cmd}",
            details={"cmd": cmd, "cwd": cwd, "timeout": timeout},
        )
    except Exception as exc:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Command execution error: {exc}",
            details={"cmd": cmd, "cwd": cwd, "error": str(exc)},
        )


def grade_command_output(
    cmd: str, cwd: str, expected: str, timeout: int = 120
) -> GradeResult:
    """Check if command output contains expected string."""
    if not os.path.isdir(cwd):
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Working directory not found: {cwd}",
            details={"cmd": cmd, "cwd": cwd, "expected": expected},
        )

    try:
        proc = subprocess.run(
            cmd,
            shell=True,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=cwd,
        )
        combined = (proc.stdout or "") + "\n" + (proc.stderr or "")
        found = expected.lower() in combined.lower()

        return GradeResult(
            passed=found,
            score=1.0 if found else 0.0,
            reason=f"Output {'contains' if found else 'missing'} expected string: '{expected}'",
            details={
                "cmd": cmd,
                "cwd": cwd,
                "expected": expected,
                "returncode": proc.returncode,
                "output_tail": combined[-1000:],
            },
        )
    except subprocess.TimeoutExpired:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Command timed out after {timeout}s: {cmd}",
            details={"cmd": cmd, "cwd": cwd, "expected": expected, "timeout": timeout},
        )
    except Exception as exc:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Command execution error: {exc}",
            details={"cmd": cmd, "cwd": cwd, "error": str(exc)},
        )


def grade_json_valid(path: str) -> GradeResult:
    """Check if a file contains valid JSON."""
    if not os.path.isfile(path):
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"File not found: {path}",
            details={"path": path},
        )

    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)

        dtype = type(data).__name__
        size = os.path.getsize(path)
        return GradeResult(
            passed=True,
            score=1.0,
            reason=f"Valid JSON ({dtype}, {size} bytes): {path}",
            details={"path": path, "type": dtype, "size": size},
        )
    except json.JSONDecodeError as exc:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Invalid JSON in {path}: {exc}",
            details={"path": path, "error": str(exc)},
        )
    except Exception as exc:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Failed to read {path}: {exc}",
            details={"path": path, "error": str(exc)},
        )


def grade_response_contains(response: str, expected: list[str]) -> GradeResult:
    """Check if model response text contains expected strings."""
    if not response:
        return GradeResult(
            passed=False,
            score=0.0,
            reason="Empty response",
            details={"expected": expected},
        )

    found: list[str] = []
    missing: list[str] = []
    response_lower = response.lower()

    for exp in expected:
        if exp.lower() in response_lower:
            found.append(exp)
        else:
            missing.append(exp)

    total = len(expected)
    score = len(found) / total if total > 0 else 0.0
    passed = len(missing) == 0

    return GradeResult(
        passed=passed,
        score=score,
        reason=f"Response contains {len(found)}/{total} expected strings"
        + (f" (missing: {missing})" if missing else ""),
        details={"found": found, "missing": missing},
    )


def grade_binary(passed: bool, reason: str) -> GradeResult:
    """Simple pass/fail grade with a reason."""
    return GradeResult(
        passed=passed,
        score=1.0 if passed else 0.0,
        reason=reason,
    )


def grade_multi(checks: list[GradeCheck]) -> GradeResult:
    """Run multiple checks and compute weighted score.

    Score = sum(weight * check_score) / sum(weights)
    Passes if score >= 0.5 (majority of weighted checks pass).
    """
    if not checks:
        return GradeResult(
            passed=False,
            score=0.0,
            reason="No checks provided",
        )

    results: list[dict] = []
    total_weight = 0.0
    weighted_score = 0.0

    for check in checks:
        try:
            result = check.check_fn()
        except Exception as exc:
            logger.exception("Check '%s' raised an exception", check.name)
            result = GradeResult(
                passed=False,
                score=0.0,
                reason=f"Check raised exception: {exc}",
                details={"error": str(exc)},
            )

        weighted_score += check.weight * result.score
        total_weight += check.weight
        results.append({
            "name": check.name,
            "weight": check.weight,
            "passed": result.passed,
            "score": result.score,
            "reason": result.reason,
        })

    final_score = weighted_score / total_weight if total_weight > 0 else 0.0
    passed_count = sum(1 for r in results if r["passed"])
    total_count = len(results)
    overall_passed = final_score >= 0.5

    return GradeResult(
        passed=overall_passed,
        score=round(final_score, 4),
        reason=f"Passed {passed_count}/{total_count} checks (score: {final_score:.2%})",
        details={"checks": results},
    )


# ──────────────────────────────────────────────
# Grading dispatcher -- maps YAML grading_type strings to functions
# ──────────────────────────────────────────────


def dispatch_grade(
    grading_spec: dict,
    working_dir: str,
    response_text: str = "",
) -> GradeResult:
    """Dispatch a grading check based on a YAML grading spec.

    grading_spec example:
        {"type": "file_exists", "args": ["/tmp/fitness/output.txt"]}
        {"type": "command_succeeds", "args": ["npm test"]}
        {"type": "response_contains", "args": [["dark mode", "toggle"]]}

    Paths in args are resolved relative to working_dir unless absolute.
    """
    grade_type = grading_spec.get("type", "")
    args = grading_spec.get("args", [])

    def resolve_path(p: str) -> str:
        if os.path.isabs(p):
            return p
        return os.path.join(working_dir, p)

    if grade_type == "file_exists":
        path = resolve_path(args[0]) if args else working_dir
        return grade_file_exists(path)

    elif grade_type == "file_contains":
        path = resolve_path(args[0]) if args else ""
        expected = args[1] if len(args) > 1 else []
        if isinstance(expected, str):
            expected = [expected]
        return grade_file_contains(path, expected)

    elif grade_type == "command_succeeds":
        cmd = args[0] if args else ""
        cwd = resolve_path(args[1]) if len(args) > 1 else working_dir
        return grade_command_succeeds(cmd, cwd)

    elif grade_type == "command_output":
        cmd = args[0] if args else ""
        expected = args[1] if len(args) > 1 else ""
        cwd = resolve_path(args[2]) if len(args) > 2 else working_dir
        return grade_command_output(cmd, cwd, expected)

    elif grade_type == "json_valid":
        path = resolve_path(args[0]) if args else ""
        return grade_json_valid(path)

    elif grade_type == "response_contains":
        expected = args[0] if args else args
        if isinstance(expected, str):
            expected = [expected]
        return grade_response_contains(response_text, expected)

    elif grade_type == "binary":
        # Binary checks require external logic -- default to checking if
        # we got a non-empty response with no errors
        passed = bool(response_text and len(response_text.strip()) > 10)
        reason = args[0] if args else ("Non-empty response" if passed else "Empty/trivial response")
        return grade_binary(passed, reason)

    else:
        return GradeResult(
            passed=False,
            score=0.0,
            reason=f"Unknown grading type: {grade_type}",
            details={"spec": grading_spec},
        )


def grade_task(
    grading_specs: list[dict],
    working_dir: str,
    response_text: str = "",
) -> GradeResult:
    """Grade a task using multiple grading specs (from YAML task definition).

    If there's one spec, dispatch directly. If multiple, run as grade_multi.
    """
    if not grading_specs:
        # No grading defined -- pass if we got a response
        return grade_binary(
            bool(response_text and len(response_text.strip()) > 0),
            "No grading criteria defined; checked for non-empty response",
        )

    if len(grading_specs) == 1:
        return dispatch_grade(grading_specs[0], working_dir, response_text)

    checks: list[GradeCheck] = []
    for i, spec in enumerate(grading_specs):
        name = spec.get("name", f"check_{i}")
        weight = spec.get("weight", 1.0)
        checks.append(GradeCheck(
            name=name,
            check_fn=lambda s=spec: dispatch_grade(s, working_dir, response_text),
            weight=weight,
        ))

    return grade_multi(checks)
