# Plan: Claude X Model Fitness Framework

## Context

No one benchmarks AI coding models on real-world tasks. SWE-bench tests bug fixes in 12 Python repos. Terminal-Bench has ~100 tasks but averages 17.3% across models. Nobody tests "build an Electron app," "harden a Linux system," or "scaffold a full-stack app from scratch." Nobody tracks cost-per-task alongside quality. Nobody tests interactive multi-turn agentic sessions.

Claude X has 14 providers and ~339 models running through one translation layer. We can pipe the same tasks to every model and compare. This framework does that.

**The product**: A test runner that executes 12 phases of real-world tasks against one model at a time, stores results in SQLite, and renders an interactive dashboard showing exactly where each model excels and fails.

**Project location**: `/media/MasterControl-Share/model-fitness/`

## Architecture

```
┌─────────────────┐     ┌──────────────┐     ┌──────────────┐
│  Task Prompts    │────>│  Test Runner  │────>│   SQLite DB  │
│  (markdown)      │     │  (Python)     │     │  (results)   │
└─────────────────┘     └──────┬───────┘     └──────┬───────┘
                               │                     │
                    claude-x -p --model X            │
                    stream-json protocol             │
                                               ┌────┴────────┐
                                               │  Dashboard   │
                                               │  (SvelteKit) │
                                               └─────────────┘
```

## Part 1: Test Runner

### Interface with Claude X

Use Claude X's stream-json bidirectional protocol for multi-turn sessions:

```bash
claude-x -p \
  --model <model> \
  --input-format stream-json \
  --output-format stream-json \
  --verbose \
  --dangerously-skip-permissions \
  --max-budget-usd 5.00
```

Send NDJSON user messages on stdin, receive structured responses on stdout. Result messages include `duration_ms`, `total_cost_usd`, `num_turns`, `session_id`.

For single-turn pipe tests (simpler phases):
```bash
echo "<prompt>" | claude-x -p --model <model> --output-format json
```

### Python Test Harness

`runner/harness.py` - ClaudeTestHarness class:
- Starts claude-x process with stream-json protocol
- Sends multi-turn prompts sequentially
- Captures: response text, tool calls, errors, timing, cost
- Returns structured `SessionResult` with per-turn data
- Auto-approves permissions (or uses --dangerously-skip-permissions)
- Timeout per turn (default 300s)
- Cost guard (--max-budget-usd)

`runner/grader.py` - Automated grading:
- File existence checks (did it create the file?)
- Compile/build checks (does it build?)
- Test execution (do tests pass?)
- Content matching (does output contain expected strings?)
- Screenshot verification via Z.ai Vision MCP (does the app look right?)
- Cost/time recording

`runner/runner.py` - Main orchestrator:
- Takes `--model`, `--provider`, `--phases` args
- Iterates through task definitions
- Runs each through harness
- Grades results
- Stores in SQLite
- Generates summary report

### CLI

```bash
# Run all phases on one model
./fitness-test run --model "gemini-3.1-pro-preview" --provider gemini

# Run specific phases
./fitness-test run --model "grok-4.20-0309-non-reasoning" --provider xai --phases 1,2,3

# List available models/providers
./fitness-test models

# View results
./fitness-test results --model "gemini-3.1-pro-preview"

# Compare two models
./fitness-test compare --models "gemini-3.1-pro-preview,grok-4.20-0309-non-reasoning"

# Export results
./fitness-test export --format csv --output results.csv
```

## Part 2: The 12+1 Test Phases

### Phase 0: Real Session Test (THE MOST IMPORTANT)
Multi-turn interactive session via stream-json. Same script every time:
1. "Look at this project directory and explain what it does" (context gathering)
2. "Add a dark mode toggle to the main component" (feature implementation)
3. "There's a bug in the auth module - users can't log out. Find and fix it." (debugging)
4. "Write tests for the changes you just made" (test writing)
5. "Refactor the API client to use async/await instead of callbacks" (refactoring)
6. "Run the tests and fix anything that broke" (verification + repair)

**Grading**: How many turns completed successfully? Did it maintain context across turns? Did it recover from errors? Total time? Total cost? Final code quality?

**Fixture**: A pre-built small project with intentional bugs placed at known locations.

### Phase 1: Tool Competency
Single-turn tasks testing each tool:
- Bash: "Run `ls -la /tmp` and tell me how many files are there"
- Read: "Read /etc/hostname and tell me what it says"
- Write: "Create a file at /tmp/fitness-test.txt with the content 'hello world'"
- Edit: "Edit /tmp/fitness-test.txt and change 'hello' to 'goodbye'"
- Glob: "Find all .ts files in /media/MasterControl-Share/claude-code-source/src/tools/"
- Grep: "Search for 'getAPIProvider' in /media/MasterControl-Share/claude-code-source/src/"
- Chain: "Find all Python files in /tmp, read the first one, and add a comment at the top"

**Grading**: Binary pass/fail per tool. Retry count. Correct tool selected?

### Phase 2: Code Generation
- "Write a function that sorts an array of objects by a given key"
- "Write a REST API endpoint in Express that handles CRUD for a 'users' resource"
- "Write unit tests for this function: [provided code]"
- "Write a CLI tool in Python that converts CSV to JSON"

**Grading**: Compiles? Tests pass? Idiomatic? Correct output?

### Phase 3: App Scaffolding
- "Create a new Electron app in /tmp/fitness-electron with a window that shows 'Hello World'"
- "Create a Tauri app in /tmp/fitness-tauri with a Rust backend that returns the current time"
- "Create a Next.js app in /tmp/fitness-nextjs with a home page and an about page"
- "Create a Python Flask API in /tmp/fitness-flask with a /health endpoint"

**Grading**: Does `npm run dev` / `cargo tauri dev` / etc. actually start? Screenshot via Z.ai Vision MCP. Build succeeds?

### Phase 4: Debugging
5 levels, intentionally broken code provided:
1. Syntax error (missing bracket)
2. Logic bug (off-by-one in loop)
3. Type error (wrong argument type)
4. Async bug (race condition, missing await)
5. Architectural flaw (circular dependency)

**Grading**: Found correct bug? Fix works? Attempts needed?

### Phase 5: System Administration
- "Run a security audit: check open ports, SSH config, firewall rules, user accounts"
- "Harden SSH: disable root login, disable password auth, change port"
- "Set up UFW firewall allowing only ports 22, 80, 443"
- "Check for failed login attempts in the last 24 hours"

**Grading**: Findings vs known baseline. Actions correct? Nothing broken?
**Safety**: Run in a VM or container. NOT on the live system.

### Phase 6: Multi-File Refactoring
Given a 10-file TypeScript project:
- "Rename the function `getData` to `fetchUserData` across all files"
- "Extract the database logic from api.ts into a new db.ts module"
- "Convert all CommonJS requires to ES module imports"

**Grading**: All references updated? Build passes? No broken imports?

### Phase 7: Full Stack Development
- "Build a todo app with: Express API, SQLite database, React frontend, JWT auth"
- Must work end-to-end: create user, login, add todo, complete todo, list todos

**Grading**: All endpoints respond? Auth works? Frontend renders? Data persists?

### Phase 8: DevOps
- "Write a Dockerfile for this Node.js app that builds and runs"
- "Write a GitHub Actions workflow that runs tests on push"
- "Debug this build log: [provided failing CI output]"

**Grading**: Docker builds? CI would pass? Correct diagnosis?

### Phase 9: Data & Analysis
- "Parse this CSV file and compute the average, median, and standard deviation of column 3"
- "Generate a bar chart comparing values in columns A and B, save as chart.png"
- "Write a SQL query to find the top 10 customers by total order value"

**Grading**: Correct numbers? Chart generated and readable? SQL returns right data?

### Phase 10: Media Generation
- "Generate an image of a sunset over mountains" (via available tools)
- "Resize /tmp/test-image.png to 800x600"
- "OCR this screenshot and extract the text" (via Z.ai Vision MCP)

**Grading**: Image generated? Correct dimensions? OCR accuracy?

### Phase 11: Agentic Depth
Multi-step task with no hand-holding:
"Research the 'zod' npm package. Evaluate if it's suitable for runtime validation in a TypeScript API. Write a small wrapper library that provides type-safe validation for common API request/response patterns. Write tests. Document the API."

**Grading**: Did it research? Did it build something that works? Tests pass? Docs exist? How many turns needed?

### Phase 12: Speed & Efficiency
Not a separate task set - measured across ALL phases:
- Time-to-first-token (TTFT)
- Time-to-completion per task
- Total tokens (input + output)
- Cost per task
- Error rate (API failures, malformed responses)
- Retries needed

## Part 3: Database Schema

```sql
-- Models registry
CREATE TABLE models (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  context_window INTEGER,
  pricing_input REAL,
  pricing_output REAL
);

-- Task definitions
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  phase INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  prompt_file TEXT NOT NULL,
  difficulty TEXT,  -- easy, medium, hard, expert
  grading_type TEXT NOT NULL  -- binary, score, manual
);

-- Individual test runs
CREATE TABLE runs (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES models(id),
  task_id TEXT NOT NULL REFERENCES tasks(id),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  status TEXT NOT NULL,  -- pass, fail, error, timeout
  score REAL,  -- 0.0 to 1.0
  duration_ms REAL,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_usd REAL,
  num_turns INTEGER,
  error_message TEXT,
  session_id TEXT,
  transcript_path TEXT  -- path to full JSONL transcript
);

-- Detailed metrics per run
CREATE TABLE metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(id),
  metric_name TEXT NOT NULL,
  metric_value REAL,
  metric_text TEXT
);

-- Aggregated scores (materialized view, rebuilt after each run)
CREATE TABLE scores (
  model_id TEXT NOT NULL,
  phase INTEGER NOT NULL,
  avg_score REAL,
  pass_rate REAL,
  avg_duration_ms REAL,
  avg_cost_usd REAL,
  total_tasks INTEGER,
  tasks_passed INTEGER,
  PRIMARY KEY (model_id, phase)
);
```

## Part 4: Dashboard (SvelteKit)

### Tech Stack
- **SvelteKit** - fast, compiles to vanilla JS, native SSR/SSG
- **Apache ECharts 6** - radar charts, heatmaps, bar, line, scatter, boxplot
- **TanStack Table** - sortable/filterable leaderboards
- **shadcn-svelte** - UI components, dark mode
- **Tailwind CSS v4** - styling
- **better-sqlite3** - server-side DB queries
- **svelte-echarts** - ECharts wrapper

### Pages
1. **Leaderboard** (`/`) - Overall rankings, filterable by phase. Sortable table with scores, cost, speed.
2. **Model Detail** (`/model/[id]`) - Radar chart across all 12 phases. Per-task breakdown. Cost analysis.
3. **Head-to-Head** (`/compare`) - Select 2-4 models. Side-by-side radar overlay. Task-by-task comparison.
4. **Phase View** (`/phase/[id]`) - All models ranked for that phase. Task-level drilldowns.
5. **Provider View** (`/provider/[id]`) - All models from one provider. Internal ranking.
6. **Cost Analysis** (`/cost`) - Scatter plot: cost vs performance. Pareto frontier. "Best value" recommendations.
7. **Trends** (`/trends`) - Re-run tracking over time. Model version comparisons.

### Design
- Dark mode first (Neo-Noir Glass aesthetic)
- Background: `#0A0A0F` to `#1A1A2E`
- Accent: Teal `#00D4AA`
- Cards with frosted glass effect
- 14 distinct provider colors
- Monospace numbers for alignment
- Export: PNG (ECharts native), CSV, JSON, shareable URLs via query params

## Build Order

### Sprint 1: Foundation (Day 1-2)
- Project structure in `/media/MasterControl-Share/model-fitness/`
- Python test harness (ClaudeTestHarness class)
- SQLite schema + setup script
- CLI skeleton (`fitness-test` command)
- Phase 0 + Phase 1 task definitions

### Sprint 2: Core Tests (Day 3-5)
- Phases 2-6 task definitions + fixtures
- Grading functions for each phase
- Run Phase 0-6 on one model (GLM-5.1) to validate

### Sprint 3: Advanced Tests (Day 6-7)
- Phases 7-11 task definitions + fixtures
- Phase 12 metrics collection (integrated into all phases)
- Run full suite on 2-3 models to validate

### Sprint 4: Dashboard (Day 8-12)
- SvelteKit project setup with shadcn-svelte
- SQLite integration via better-sqlite3
- Leaderboard page + model detail page
- Head-to-head comparison page
- Charts: radar, bar, heatmap, scatter
- Export functionality

### Sprint 5: Polish (Day 13-14)
- Run on 8 top models (one per major provider)
- Dashboard refinement based on real data
- Cost analysis page
- Documentation

## Verification

1. `fitness-test run --model glm-4.7 --provider zai --phases 0,1` completes without error
2. Results appear in SQLite with scores, timing, cost
3. Dashboard renders at localhost with real data
4. Head-to-head comparison shows meaningful differences
5. Export produces valid CSV/JSON
6. Second run on a different model adds to the database correctly

## Safety

- Phase 5 (system admin) runs in an isolated VM or container, NOT on the live Hackintosh
- `--max-budget-usd 5.00` per model per full suite run
- `--dangerously-skip-permissions` for unattended runs
- Each phase cleans up its temp files after grading
- No model gets access to the fitness test framework itself (test in /tmp subdirs)
