"""
Task definition loader for the Model Fitness Framework.

Loads YAML task definitions from the tasks/ directory structure:
  tasks/phase0/*.yaml
  tasks/phase1/*.yaml
  ...
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import yaml

logger = logging.getLogger(__name__)

TASKS_DIR = Path("/media/MasterControl-Share/model-fitness/tasks")


@dataclass
class TaskDefinition:
    """A single test task parsed from a YAML file."""
    id: str
    phase: int
    name: str
    difficulty: str = "medium"  # easy, medium, hard, expert
    grading_type: str = "binary"  # binary, score, manual
    multi_turn: bool = False
    prompts: list[str] = field(default_factory=list)
    fixture: Optional[str] = None
    grading: list[dict] = field(default_factory=list)
    working_dir_template: Optional[str] = None
    description: Optional[str] = None
    source_file: Optional[str] = None  # Path to the YAML file

    def __post_init__(self) -> None:
        # Ensure prompts is a list
        if isinstance(self.prompts, str):
            self.prompts = [self.prompts]
        # Auto-detect multi_turn from prompt count
        if len(self.prompts) > 1 and not self.multi_turn:
            self.multi_turn = True


def load_task(path: str | Path) -> Optional[TaskDefinition]:
    """Load a single task definition from a YAML file.

    Returns None if the file is invalid or cannot be parsed.
    """
    path = Path(path)

    if not path.is_file():
        logger.error("Task file not found: %s", path)
        return None

    if path.suffix not in (".yaml", ".yml"):
        logger.debug("Skipping non-YAML file: %s", path)
        return None

    try:
        with open(path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)
    except yaml.YAMLError as exc:
        logger.error("Failed to parse YAML %s: %s", path, exc)
        return None

    if not isinstance(data, dict):
        logger.error("Task file %s does not contain a YAML mapping", path)
        return None

    # Required fields
    task_id = data.get("id")
    if not task_id:
        logger.error("Task file %s missing 'id' field", path)
        return None

    phase = data.get("phase")
    if phase is None:
        # Try to infer from directory name
        phase = _infer_phase_from_path(path)

    if phase is None:
        logger.error("Task file %s missing 'phase' field and cannot infer from path", path)
        return None

    name = data.get("name", task_id)

    # Prompts: can be a single string, a list, or reference a prompt_file
    prompts = data.get("prompts", [])
    if isinstance(prompts, str):
        prompts = [prompts]

    # If no prompts defined, check for a 'prompt' singular field
    if not prompts:
        prompt = data.get("prompt", "")
        if prompt:
            prompts = [prompt]

    # If still no prompts, check for prompt_file reference
    if not prompts:
        prompt_file = data.get("prompt_file", "")
        if prompt_file:
            prompt_path = path.parent / prompt_file
            if prompt_path.is_file():
                try:
                    prompts = [prompt_path.read_text(encoding="utf-8").strip()]
                except Exception as exc:
                    logger.error("Failed to read prompt file %s: %s", prompt_path, exc)

    if not prompts:
        logger.warning("Task %s has no prompts defined", task_id)

    return TaskDefinition(
        id=str(task_id),
        phase=int(phase),
        name=str(name),
        difficulty=str(data.get("difficulty", "medium")),
        grading_type=str(data.get("grading_type", "binary")),
        multi_turn=bool(data.get("multi_turn", len(prompts) > 1)),
        prompts=prompts,
        fixture=data.get("fixture"),
        grading=data.get("grading", []),
        working_dir_template=data.get("working_dir_template"),
        description=data.get("description"),
        source_file=str(path),
    )


def load_tasks(
    tasks_dir: str | Path | None = None,
    phases: Optional[list[int]] = None,
) -> list[TaskDefinition]:
    """Load all task definitions, optionally filtered by phase numbers.

    Scans tasks_dir/phaseN/ directories for YAML files.

    Args:
        tasks_dir: Root tasks directory (default: /media/MasterControl-Share/model-fitness/tasks)
        phases: Optional list of phase numbers to include. None means all.

    Returns:
        Sorted list of TaskDefinitions (by phase, then by id).
    """
    base = Path(tasks_dir) if tasks_dir else TASKS_DIR

    if not base.is_dir():
        logger.error("Tasks directory not found: %s", base)
        return []

    tasks: list[TaskDefinition] = []

    # Iterate phase directories
    for entry in sorted(base.iterdir()):
        if not entry.is_dir():
            continue

        # Match phaseN directories
        phase_num = _parse_phase_dir(entry.name)
        if phase_num is None:
            continue

        if phases is not None and phase_num not in phases:
            continue

        # Load all YAML files in the phase directory
        yaml_files = sorted(
            p for p in entry.iterdir()
            if p.suffix in (".yaml", ".yml") and p.is_file()
        )

        for yaml_path in yaml_files:
            task = load_task(yaml_path)
            if task:
                tasks.append(task)
                logger.debug("Loaded task: %s (phase %d)", task.id, task.phase)

    # Sort by phase, then by id
    tasks.sort(key=lambda t: (t.phase, t.id))

    logger.info(
        "Loaded %d tasks from %s (phases: %s)",
        len(tasks),
        base,
        phases if phases else "all",
    )

    return tasks


def _infer_phase_from_path(path: Path) -> Optional[int]:
    """Try to extract phase number from the parent directory name."""
    parent = path.parent.name
    return _parse_phase_dir(parent)


def _parse_phase_dir(dirname: str) -> Optional[int]:
    """Parse 'phaseN' directory names. Returns N or None."""
    if dirname.startswith("phase"):
        try:
            return int(dirname[5:])
        except ValueError:
            return None
    return None


def list_phases(tasks_dir: str | Path | None = None) -> list[int]:
    """List all available phase numbers from the tasks directory."""
    base = Path(tasks_dir) if tasks_dir else TASKS_DIR

    if not base.is_dir():
        return []

    phases: list[int] = []
    for entry in sorted(base.iterdir()):
        if entry.is_dir():
            num = _parse_phase_dir(entry.name)
            if num is not None:
                phases.append(num)

    return sorted(phases)


def get_task_by_id(
    task_id: str,
    tasks_dir: str | Path | None = None,
) -> Optional[TaskDefinition]:
    """Find and load a specific task by its ID.

    Scans all phase directories until the task is found.
    """
    all_tasks = load_tasks(tasks_dir)
    for task in all_tasks:
        if task.id == task_id:
            return task
    return None
