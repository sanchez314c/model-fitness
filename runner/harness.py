"""
ClaudeTestHarness - Manages claude-x subprocess for running model fitness tests.

Supports two modes:
  1. stream-json bidirectional (multi-turn): stdin/stdout NDJSON
  2. pipe mode (single-turn): echo prompt | claude-x -p
"""

from __future__ import annotations

import json
import logging
import os
import shutil
import subprocess
import tempfile
import time
import uuid
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)

CLAUDE_X_BIN = os.path.expanduser("~/bin/claude-x")
DEFAULT_TIMEOUT = 300  # seconds per turn
DEFAULT_BUDGET = 5.00  # USD per session
TRANSCRIPTS_DIR = Path("/media/MasterControl-Share/model-fitness/transcripts")


@dataclass
class TurnResult:
    """Result from a single conversational turn."""
    turn_index: int
    prompt: str
    response_text: str = ""
    tool_calls: list[dict] = field(default_factory=list)
    duration_ms: float = 0.0
    tokens_in: int = 0
    tokens_out: int = 0
    cost_usd: float = 0.0
    error: Optional[str] = None

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class SessionResult:
    """Aggregate result from a full test session (one or more turns)."""
    model_id: str
    task_id: str
    session_id: str
    turns: list[TurnResult] = field(default_factory=list)
    total_duration_ms: float = 0.0
    total_cost_usd: float = 0.0
    total_tokens_in: int = 0
    total_tokens_out: int = 0
    status: str = "error"  # pass, fail, error, timeout
    transcript_path: Optional[str] = None
    error_message: Optional[str] = None

    def to_dict(self) -> dict:
        d = asdict(self)
        return d


class ClaudeTestHarness:
    """Manages claude-x subprocess for running model fitness tests."""

    def __init__(
        self,
        model: str,
        timeout: int = DEFAULT_TIMEOUT,
        budget: float = DEFAULT_BUDGET,
        working_dir: Optional[str] = None,
        claude_x_bin: str = CLAUDE_X_BIN,
    ):
        self.model = model
        self.timeout = timeout
        self.budget = budget
        self.claude_x_bin = claude_x_bin
        self._working_dir_provided = working_dir
        self._working_dir: Optional[str] = None
        self._owns_working_dir = False

    def _ensure_working_dir(self) -> str:
        """Create or use the working directory for this session."""
        if self._working_dir:
            return self._working_dir
        if self._working_dir_provided:
            os.makedirs(self._working_dir_provided, exist_ok=True)
            self._working_dir = self._working_dir_provided
            self._owns_working_dir = False
        else:
            self._working_dir = tempfile.mkdtemp(prefix="fitness-")
            self._owns_working_dir = True
        return self._working_dir

    def _save_transcript(
        self, task_id: str, session_id: str, turns: list[TurnResult]
    ) -> str:
        """Save full session transcript as JSONL."""
        TRANSCRIPTS_DIR.mkdir(parents=True, exist_ok=True)
        safe_model = self.model.replace("/", "_").replace(":", "_")
        filename = f"{safe_model}_{task_id}_{session_id}.jsonl"
        path = TRANSCRIPTS_DIR / filename
        with open(path, "w", encoding="utf-8") as f:
            for turn in turns:
                f.write(json.dumps(turn.to_dict(), default=str) + "\n")
        return str(path)

    def _copy_fixture(self, fixture_name: str, dest: str) -> None:
        """Copy a fixture directory into the working directory."""
        fixtures_base = Path("/media/MasterControl-Share/model-fitness/fixtures")
        fixture_path = fixtures_base / fixture_name
        if fixture_path.is_dir():
            # Copy contents into dest
            for item in fixture_path.iterdir():
                target = Path(dest) / item.name
                if item.is_dir():
                    shutil.copytree(str(item), str(target), dirs_exist_ok=True)
                else:
                    shutil.copy2(str(item), str(target))
            logger.info("Copied fixture '%s' to '%s'", fixture_name, dest)
        else:
            logger.warning("Fixture '%s' not found at '%s'", fixture_name, fixture_path)

    # ──────────────────────────────────────────────
    # Single-turn pipe mode
    # ──────────────────────────────────────────────

    def run_single_turn(
        self,
        task_id: str,
        prompt: str,
        fixture: Optional[str] = None,
    ) -> SessionResult:
        """Run a single-turn test via pipe mode.

        echo "<prompt>" | claude-x -p --model <model> --output-format json ...
        """
        session_id = uuid.uuid4().hex[:12]
        workdir = self._ensure_working_dir()

        if fixture:
            self._copy_fixture(fixture, workdir)

        cmd = [
            self.claude_x_bin,
            "-p",
            "--bare",
            "--model", self.model,
            "--output-format", "json",
            "--dangerously-skip-permissions",
            "--max-budget-usd", str(self.budget),
        ]

        logger.info(
            "Single-turn [%s] model=%s task=%s cwd=%s",
            session_id, self.model, task_id, workdir,
        )

        turn = TurnResult(turn_index=0, prompt=prompt)
        start_ms = time.monotonic_ns() // 1_000_000

        try:
            proc = subprocess.run(
                cmd,
                input=prompt,
                capture_output=True,
                text=True,
                timeout=self.timeout,
                cwd=workdir,
                env={**os.environ, "FORCE_COLOR": "0"},
            )
            elapsed_ms = (time.monotonic_ns() // 1_000_000) - start_ms
            turn.duration_ms = elapsed_ms

            if proc.returncode != 0:
                stderr_snippet = (proc.stderr or "")[:2000]
                turn.error = f"Exit code {proc.returncode}: {stderr_snippet}"
                logger.error("claude-x failed: %s", turn.error)

            # Parse JSON output
            raw = proc.stdout.strip()
            parsed = self._parse_json_output(raw)
            turn.response_text = parsed.get("result", raw)
            turn.tokens_in = parsed.get("tokens_in", 0) or parsed.get("input_tokens", 0)
            turn.tokens_out = parsed.get("tokens_out", 0) or parsed.get("output_tokens", 0)
            turn.cost_usd = parsed.get("cost_usd", 0.0) or parsed.get("total_cost_usd", 0.0) or 0.0
            turn.tool_calls = parsed.get("tool_calls", [])

            if parsed.get("session_id"):
                session_id = parsed["session_id"]

        except subprocess.TimeoutExpired:
            elapsed_ms = (time.monotonic_ns() // 1_000_000) - start_ms
            turn.duration_ms = elapsed_ms
            turn.error = f"Timeout after {self.timeout}s"
            logger.error("claude-x timed out for task %s", task_id)
        except Exception as exc:
            elapsed_ms = (time.monotonic_ns() // 1_000_000) - start_ms
            turn.duration_ms = elapsed_ms
            turn.error = f"Exception: {exc}"
            logger.exception("Unexpected error running claude-x")

        transcript_path = self._save_transcript(task_id, session_id, [turn])

        status = "error" if turn.error else "pass"
        if turn.error and "Timeout" in turn.error:
            status = "timeout"

        return SessionResult(
            model_id=self.model,
            task_id=task_id,
            session_id=session_id,
            turns=[turn],
            total_duration_ms=turn.duration_ms,
            total_cost_usd=turn.cost_usd,
            total_tokens_in=turn.tokens_in,
            total_tokens_out=turn.tokens_out,
            status=status,
            transcript_path=transcript_path,
        )

    # ──────────────────────────────────────────────
    # Multi-turn stream-json mode
    # ──────────────────────────────────────────────

    def run_multi_turn(
        self,
        task_id: str,
        prompts: list[str],
        fixture: Optional[str] = None,
    ) -> SessionResult:
        """Run a multi-turn test via stream-json bidirectional protocol.

        Starts claude-x with --input-format stream-json --output-format stream-json,
        sends NDJSON user messages on stdin, reads structured responses on stdout.
        """
        session_id = uuid.uuid4().hex[:12]
        workdir = self._ensure_working_dir()

        if fixture:
            self._copy_fixture(fixture, workdir)

        cmd = [
            self.claude_x_bin,
            "-p",
            "--bare",
            "--model", self.model,
            "--input-format", "stream-json",
            "--output-format", "stream-json",
            "--verbose",
            "--dangerously-skip-permissions",
            "--max-budget-usd", str(self.budget),
        ]

        logger.info(
            "Multi-turn [%s] model=%s task=%s turns=%d cwd=%s",
            session_id, self.model, task_id, len(prompts), workdir,
        )

        turns: list[TurnResult] = []
        total_start = time.monotonic_ns() // 1_000_000
        error_message: Optional[str] = None
        overall_status = "pass"

        try:
            proc = subprocess.Popen(
                cmd,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                cwd=workdir,
                env={**os.environ, "FORCE_COLOR": "0"},
                bufsize=1,  # line-buffered
            )

            for i, prompt in enumerate(prompts):
                turn = TurnResult(turn_index=i, prompt=prompt)
                turn_start = time.monotonic_ns() // 1_000_000

                try:
                    # Send user message as NDJSON
                    msg = json.dumps({
                        "type": "user",
                        "content": prompt,
                    })
                    logger.debug("Sending turn %d: %s", i, msg[:200])
                    proc.stdin.write(msg + "\n")
                    proc.stdin.flush()

                    # Read response lines until we get a result or assistant message
                    turn = self._read_turn_response(proc, turn, turn_start)

                except Exception as exc:
                    elapsed = (time.monotonic_ns() // 1_000_000) - turn_start
                    turn.duration_ms = elapsed
                    turn.error = f"Turn {i} exception: {exc}"
                    logger.exception("Error on turn %d", i)
                    overall_status = "error"
                    error_message = turn.error

                turns.append(turn)

                if turn.error:
                    if "Timeout" in str(turn.error):
                        overall_status = "timeout"
                        error_message = turn.error
                    elif overall_status != "timeout":
                        overall_status = "error"
                        error_message = turn.error
                    break  # Stop sending more turns on error

            # Close stdin to signal we're done
            try:
                proc.stdin.close()
            except Exception:
                pass

            # Wait for process to exit (bounded)
            try:
                proc.wait(timeout=30)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=10)

            # Capture any remaining stderr
            stderr_text = ""
            try:
                stderr_text = proc.stderr.read() or ""
            except Exception:
                pass

            if proc.returncode and proc.returncode != 0 and overall_status == "pass":
                overall_status = "error"
                error_message = f"claude-x exited with code {proc.returncode}: {stderr_text[:500]}"

        except FileNotFoundError:
            error_message = f"claude-x binary not found at {self.claude_x_bin}"
            overall_status = "error"
            logger.error(error_message)
        except Exception as exc:
            error_message = f"Failed to start claude-x: {exc}"
            overall_status = "error"
            logger.exception(error_message)

        total_elapsed = (time.monotonic_ns() // 1_000_000) - total_start
        transcript_path = self._save_transcript(task_id, session_id, turns)

        # Extract session_id from last turn's metadata if available
        for t in reversed(turns):
            if t.response_text:
                try:
                    parsed = json.loads(t.response_text)
                    if isinstance(parsed, dict) and parsed.get("session_id"):
                        session_id = parsed["session_id"]
                        break
                except (json.JSONDecodeError, TypeError):
                    pass

        return SessionResult(
            model_id=self.model,
            task_id=task_id,
            session_id=session_id,
            turns=turns,
            total_duration_ms=total_elapsed,
            total_cost_usd=sum(t.cost_usd for t in turns),
            total_tokens_in=sum(t.tokens_in for t in turns),
            total_tokens_out=sum(t.tokens_out for t in turns),
            status=overall_status,
            transcript_path=transcript_path,
            error_message=error_message,
        )

    def _read_turn_response(
        self,
        proc: subprocess.Popen,
        turn: TurnResult,
        turn_start_ms: int,
    ) -> TurnResult:
        """Read stdout lines from claude-x until the turn is complete.

        Stream-json protocol emits NDJSON lines. We collect them until we see
        a 'result' type message (end of assistant turn) or the process closes stdout.
        """
        response_parts: list[str] = []
        tool_calls: list[dict] = []
        deadline = time.monotonic() + self.timeout

        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                turn.error = f"Timeout after {self.timeout}s"
                break

            # Use a polling approach: read one line with a short timeout
            try:
                line = self._readline_with_timeout(proc.stdout, remaining)
            except TimeoutError:
                turn.error = f"Timeout after {self.timeout}s waiting for response"
                break

            if line is None:
                # stdout closed (process exited)
                break

            line = line.strip()
            if not line:
                continue

            try:
                msg = json.loads(line)
            except json.JSONDecodeError:
                # Non-JSON output (verbose logging, etc.) -- collect as text
                response_parts.append(line)
                continue

            if not isinstance(msg, dict):
                response_parts.append(str(msg))
                continue

            msg_type = msg.get("type", "")

            if msg_type == "assistant":
                # Partial or full assistant text
                content = msg.get("content", "")
                if isinstance(content, list):
                    for block in content:
                        if isinstance(block, dict):
                            if block.get("type") == "text":
                                response_parts.append(block.get("text", ""))
                            elif block.get("type") == "tool_use":
                                tool_calls.append(block)
                        elif isinstance(block, str):
                            response_parts.append(block)
                elif isinstance(content, str):
                    response_parts.append(content)

            elif msg_type == "content_block_delta":
                delta = msg.get("delta", {})
                if delta.get("type") == "text_delta":
                    response_parts.append(delta.get("text", ""))

            elif msg_type == "tool_use":
                tool_calls.append(msg)

            elif msg_type == "result":
                # End of turn -- extract metadata
                response_parts.append(msg.get("result", msg.get("text", "")))
                turn.tokens_in = msg.get("tokens_in", 0) or msg.get("input_tokens", 0)
                turn.tokens_out = msg.get("tokens_out", 0) or msg.get("output_tokens", 0)
                turn.cost_usd = msg.get("cost_usd", 0.0) or msg.get("total_cost_usd", 0.0) or 0.0
                if msg.get("session_id"):
                    pass  # captured at session level
                break

            elif msg_type == "error":
                turn.error = msg.get("error", msg.get("message", str(msg)))
                break

            elif msg_type in ("system", "ping", "start"):
                # Protocol control messages, ignore
                continue

            else:
                # Unknown message type -- accumulate text if present
                text = msg.get("text", msg.get("content", msg.get("result", "")))
                if text:
                    response_parts.append(str(text))

                # Check if this looks like a final result
                if msg.get("duration_ms") or msg.get("total_cost_usd"):
                    turn.tokens_in = msg.get("tokens_in", 0) or msg.get("input_tokens", 0) or turn.tokens_in
                    turn.tokens_out = msg.get("tokens_out", 0) or msg.get("output_tokens", 0) or turn.tokens_out
                    turn.cost_usd = msg.get("cost_usd", 0.0) or msg.get("total_cost_usd", 0.0) or turn.cost_usd
                    break

        elapsed = (time.monotonic_ns() // 1_000_000) - turn_start_ms
        turn.duration_ms = elapsed
        turn.response_text = "\n".join(filter(None, response_parts))
        turn.tool_calls = tool_calls
        return turn

    @staticmethod
    def _readline_with_timeout(stream, timeout_secs: float) -> Optional[str]:
        """Read a single line from a stream, with a timeout.

        Uses a thread to avoid blocking indefinitely. Returns None if stream
        is closed/EOF. Raises TimeoutError if deadline exceeded.
        """
        import threading

        result: list[Optional[str]] = [None]
        error: list[Optional[Exception]] = [None]
        done = threading.Event()

        def _read():
            try:
                line = stream.readline()
                result[0] = line if line else None
            except Exception as exc:
                error[0] = exc
            finally:
                done.set()

        thread = threading.Thread(target=_read, daemon=True)
        thread.start()

        if not done.wait(timeout=timeout_secs):
            raise TimeoutError(f"readline timed out after {timeout_secs:.1f}s")

        if error[0]:
            raise error[0]

        return result[0]

    @staticmethod
    def _parse_json_output(raw: str) -> dict:
        """Parse claude-x JSON output, handling both single objects and NDJSON."""
        if not raw:
            return {"result": ""}

        # Try parsing as single JSON object first
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, dict):
                return parsed
            return {"result": str(parsed)}
        except json.JSONDecodeError:
            pass

        # Try NDJSON -- use the last valid JSON line (usually the result)
        last_parsed: dict = {}
        text_parts: list[str] = []
        for line in raw.splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                if isinstance(obj, dict):
                    last_parsed = obj
                    # Accumulate text content
                    text = obj.get("result", obj.get("text", obj.get("content", "")))
                    if text:
                        text_parts.append(str(text))
            except json.JSONDecodeError:
                text_parts.append(line)

        if last_parsed:
            if "result" not in last_parsed and text_parts:
                last_parsed["result"] = "\n".join(text_parts)
            return last_parsed

        # Fallback: treat entire output as plain text
        return {"result": raw}

    def cleanup(self) -> None:
        """Remove the working directory if we created it."""
        if self._owns_working_dir and self._working_dir:
            try:
                shutil.rmtree(self._working_dir, ignore_errors=True)
                logger.info("Cleaned up working dir: %s", self._working_dir)
            except Exception as exc:
                logger.warning("Failed to clean up %s: %s", self._working_dir, exc)
            self._working_dir = None
