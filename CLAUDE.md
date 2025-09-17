# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

**Model Fitness Framework** - A real-world benchmark suite for AI coding models. Tests 339+ models across 14 providers through Claude X's multi-provider translation layer. Not synthetic benchmarks - real tasks: build apps, debug code, harden systems, scaffold projects.

## Related Project

**Claude X** lives at `/media/MasterControl-Share/claude-code-source/`. It's a multi-provider fork of Claude Code with:
- 14 providers: Z.ai, xAI, Gemini, Minimax, Moonshot, DeepSeek, Groq, Mistral, OpenAI, NVIDIA NIM, NVIDIA Free, OpenRouter, OpenRouter Free, Ollama
- Universal OpenAI translation layer at `src/services/api/openai-compat/`
- Launcher: `~/bin/claude-x` (default provider: Z.ai)
- All provider API keys are in `~/.bashrc`

## How the Test Runner Works

Uses Claude X's stream-json bidirectional protocol:
```bash
claude-x -p \
  --model <model> \
  --input-format stream-json \
  --output-format stream-json \
  --verbose \
  --dangerously-skip-permissions \
  --max-budget-usd 5.00
```

For single-turn tests:
```bash
echo "<prompt>" | claude-x -p --model <model> --output-format json
```

Result messages include: `duration_ms`, `total_cost_usd`, `num_turns`, `session_id`.

## Project Structure

```
model-fitness/
├── CLAUDE.md          # This file
├── IMPLEMENT.md       # Full implementation plan (12 phases, DB schema, dashboard spec)
├── runner/            # Python test harness
│   ├── harness.py     # ClaudeTestHarness class (stream-json protocol)
│   ├── grader.py      # Automated grading functions
│   └── runner.py      # Main orchestrator CLI
├── tasks/             # Task definitions (markdown prompts per phase)
│   ├── phase0/        # Real Session Test (multi-turn)
│   ├── phase1/        # Tool Competency
│   ├── phase2/        # Code Generation
│   ├── phase3/        # App Scaffolding (Electron, Tauri, Next.js)
│   ├── phase4/        # Debugging (5 difficulty levels)
│   ├── phase5/        # System Administration
│   ├── phase6/        # Multi-File Refactoring
│   ├── phase7/        # Full Stack Development
│   ├── phase8/        # DevOps
│   ├── phase9/        # Data & Analysis
│   ├── phase10/       # Media Generation
│   └── phase11/       # Agentic Depth
├── fixtures/          # Pre-built test projects (broken code, refactor targets)
├── results/           # SQLite database + exports
├── transcripts/       # Full session transcripts per run
└── dashboard/         # SvelteKit interactive dashboard
```

## Build Commands

```bash
# Run fitness test on a model
./fitness-test run --model "gemini-3.1-pro-preview" --provider gemini

# Run specific phases only
./fitness-test run --model "grok-4.20-0309-non-reasoning" --provider xai --phases 1,2,3

# View results
./fitness-test results --model "gemini-3.1-pro-preview"

# Start dashboard
cd dashboard && npm run dev
```

## Tech Stack

- **Runner**: Python 3, SQLite (better-sqlite3 for dashboard)
- **Dashboard**: SvelteKit + Apache ECharts 6 + TanStack Table + shadcn-svelte + Tailwind CSS v4
- **Design**: Neo-Noir Glass (dark mode, teal accent #00D4AA, frosted glass panels)

## Key Decisions

- One model at a time. No parallel juggling.
- Phase 12 (Speed & Efficiency) is measured across ALL phases, not separate tasks.
- Phase 5 (System Admin) MUST run in a VM/container, NOT on the live system.
- `--max-budget-usd 5.00` cost guard per model per full suite.
- Grading is automated where possible (compile checks, test pass, file existence, content match).
