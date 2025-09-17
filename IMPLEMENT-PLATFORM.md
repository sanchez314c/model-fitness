# Model Fitness Platform -- Open Source & Distribution Plan

## Current State (v2.0 -- DONE)

Local benchmark framework running on Hackintosh:
- 90 tasks across 14 phases testing real coding work
- 35 automated grading types with behavioral verification
- Python runner using claude-x headless mode
- SvelteKit dashboard with leaderboard, radar charts, cost analysis, Dev Console
- Automated insight engine generating plain-English findings
- Key Findings page with accruing historical observations
- `run-source-linux.sh` for one-click full suite execution
- 7 Z.ai models tested as initial dataset

## Vision

A distributed community benchmarking platform where:
1. Anyone downloads the test kit
2. Runs it against any model with any harness
3. Submits results to a master database
4. A live public website aggregates and displays all community data

Same 90 tasks. Same grading. Same scoring. The only variable is the model and the harness. No scaffold tricks, no cherry-picking. You run it, you get what you get, you submit it.

The harness metadata becomes data too. If GPT-5 scores 85% through Cursor but 72% through Cline, that tells you something about the harness, not the model.

---

## Phase 1: GitHub Release (First Public Ship)

### 1.1 Repo Cleanup
- Remove `.backup.*` files from runner/
- Remove old transcripts/ from initial test runs
- Remove archive/ directory (backups are local, not public)
- Remove any hardcoded paths (make paths relative or configurable)
- Remove API keys / personal references from code
- Add `.gitignore` for results/fitness.db, transcripts/, /tmp paths, node_modules, __pycache__, .env

### 1.2 README.md
Write a README that hooks people immediately:
- Hero: "The benchmark that tests what you actually do."
- Screenshot of the dashboard with real data
- One-paragraph explanation of what this is and why it matters
- Quick start: clone, configure, run, see results
- Table of all 14 phases with task counts
- Sample insight output ("glm-5-turbo costs 39x more than glm-5")
- Comparison table showing what other benchmarks test vs what we test
- Link to live site (once deployed)
- "Contributing Results" section front and center

### 1.3 CONTRIBUTING.md
- How to add a new task (drop YAML + optional fixture)
- How to add a new harness adapter
- How to submit test results
- How to add a new grading type
- Code standards, PR process

### 1.4 LICENSE
MIT or Apache 2.0. Community project, no restrictions.

### 1.5 Initial Dataset
Ship with the first batch of results from 7 Z.ai models. This gives the dashboard something to show immediately and demonstrates what the data looks like.

Export as `data/initial-results.json` so people can see the format.

---

## Phase 2: Submission Pipeline

### 2.1 Standardized Result Format

```json
{
  "schema_version": "1.0",
  "submission": {
    "contributor": "github-username",
    "submitted_at": "2026-04-04T19:00:00Z",
    "harness": "claude-x",
    "harness_version": "2.1.87",
    "system": {
      "os": "Ubuntu 24.04",
      "cpu": "i9-10900X",
      "ram_gb": 128,
      "gpu": "RTX 3090"
    }
  },
  "model": {
    "id": "glm-5.1",
    "provider": "zai",
    "display_name": "GLM 5.1"
  },
  "summary": {
    "total_tasks": 90,
    "passed": 75,
    "failed": 10,
    "errors": 5,
    "avg_score": 0.85,
    "total_cost_usd": 1.96,
    "total_duration_ms": 320000
  },
  "phase_scores": [
    {"phase": 0, "avg_score": 0.94, "pass_rate": 1.0, "tasks": 8},
    {"phase": 1, "avg_score": 0.82, "pass_rate": 0.75, "tasks": 8}
  ],
  "runs": [
    {
      "task_id": "t0-bash-execute",
      "status": "pass",
      "score": 1.0,
      "duration_ms": 11000,
      "cost_usd": 0.01,
      "tokens_in": 500,
      "tokens_out": 200,
      "num_turns": 1,
      "quality_score": 1.0,
      "efficiency_score": 0.9,
      "loop_count": 0,
      "tool_call_count": 3
    }
  ]
}
```

### 2.2 Export Command

Add to the runner CLI:
```bash
./fitness-test --export-submission --model glm-5.1 --output submission.json
```

Generates the standardized JSON from the local DB. Includes system info auto-detected, strips transcript paths and local file references.

### 2.3 Submission Validation

`schema/submission-schema.json` -- JSON Schema that validates:
- All required fields present
- Score values in range (0.0-1.0)
- Task IDs match known task list
- No duplicate task runs
- System info present

### 2.4 Submission Flow

```
Contributor                    GitHub                         Live Site
    |                            |                               |
    |  1. Run tests locally      |                               |
    |  2. Export submission.json  |                               |
    |  3. Fork repo              |                               |
    |  4. Add to submissions/    |                               |
    |  5. Open PR ------------->|                                |
    |                           | 6. Actions validates JSON      |
    |                           | 7. Actions checks schema       |
    |                           | 8. Maintainer reviews + merge  |
    |                           | 9. Actions runs aggregate.py   |
    |                           | 10. Rebuilds master DB ------->|
    |                           |                        11. Site updates
```

### 2.5 Directory Structure for Submissions

```
submissions/
  zai/
    glm-5.1/
      20260404_speedheathens.json
      20260410_otherperson.json       # Multiple runs welcome
    glm-4.5-air/
      20260404_speedheathens.json
  openai/
    gpt-5/
      20260415_someuser.json
  xai/
    grok-4/
      20260420_anotheruser.json
```

Multiple submissions per model welcome. The aggregator takes the latest per contributor, or averages across runs. Lets the community verify each other's results.

### 2.6 Aggregation Script

`aggregate.py` -- reads all `submissions/**/*.json`, validates each, builds a SQLite DB, generates insights:

```bash
python3 aggregate.py                          # Build from submissions/
python3 aggregate.py --output data/master.db  # Custom output path
python3 aggregate.py --validate-only          # Just check, don't build
```

---

## Phase 3: Harness Adapters

### 3.1 Adapter Interface

The current runner is tightly coupled to claude-x. Abstract into a harness adapter:

```python
class HarnessAdapter:
    """Base class for harness adapters."""
    name: str           # "claude-x", "cursor", "cline", "aider", "raw-api"
    version: str

    def run_single_turn(self, model: str, prompt: str, workdir: str) -> TurnResult:
        raise NotImplementedError

    def run_multi_turn(self, model: str, prompts: list[str], workdir: str) -> list[TurnResult]:
        raise NotImplementedError
```

### 3.2 Planned Adapters

| Adapter | How It Works | Complexity |
|---------|-------------|-----------|
| `claude-x` | Current implementation. Bidirectional stream-json. | DONE |
| `claude-code` | Official Claude Code CLI (`claude -p`). Same protocol. | Low |
| `aider` | `aider --message "prompt" --model model --yes` | Medium |
| `raw-api` | Direct API calls. Model generates tool calls, we execute them. | High |
| `cursor` | Cursor CLI if available, or via extension API. | High |
| `cline` | Cline CLI mode. | Medium |

### 3.3 Adapter Selection

```bash
./fitness-test --model gpt-5 --provider openai --harness aider
./fitness-test --model claude-opus-4-6 --harness claude-code
./fitness-test --model glm-5.1 --harness claude-x          # default
```

The harness name gets recorded in submission metadata so results can be compared across harnesses.

---

## Phase 4: Infrastructure & Deployment

### 4.1 Dedicated Server VM

Spin up a QEMU Ubuntu CLI VM on the Hackintosh:
- Headless Ubuntu 24.04 Server
- 8 vCPUs, 32GB RAM (from the 128GB available)
- Bridged networking (gets own IP on 192.168.68.x)
- Dedicated to Model Fitness: runs tests, hosts dashboard, serves public site
- SSH access for management

### 4.2 Static IP / Domain

Options:
- **Cloudflare Tunnel** (already on Mac Pro) -- point a subdomain to the VM
- **Static IP from ISP** -- if available, more direct
- **VPS** (Hetzner, DigitalOcean) -- offload hosting entirely, cheapest option
- Custom domain: `modelfitness.dev` or `fitness.ai` or similar

### 4.3 Public Website Stack

```
                    ┌─────────────────┐
                    │  Cloudflare CDN  │
                    │  + DNS + Tunnel  │
                    └────────┬────────┘
                             │
                    ┌────────┴────────┐
                    │   Ubuntu VM      │
                    │                  │
                    │  SvelteKit App   │
                    │  (Node.js SSR)   │
                    │       │          │
                    │  SQLite DB       │
                    │  (read-only,     │
                    │   built from     │
                    │   submissions)   │
                    └─────────────────┘
```

Or if using static deployment:
```
GitHub Actions
    │
    ├── On merge to main:
    │   1. Run aggregate.py
    │   2. Build SvelteKit (static adapter)
    │   3. Deploy to GitHub Pages / Vercel / Netlify
    │
    └── Result: Zero-cost hosting, auto-deploys
```

### 4.4 Security

For VM hosting:
- UFW firewall: allow 22 (SSH), 80, 443 only
- SSL via Cloudflare or Let's Encrypt
- No database write access from the web (read-only SQLite)
- Rate limiting on dashboard endpoints
- No API keys or secrets in the public repo
- Submission validation prevents injection via JSON schema

### 4.5 CI/CD Pipeline

```yaml
# .github/workflows/validate-submission.yml
on:
  pull_request:
    paths: ['submissions/**']

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
      - run: python3 aggregate.py --validate-only
      - run: echo "Submission valid"

# .github/workflows/deploy.yml
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
      - run: python3 aggregate.py --output dashboard/static/data/master.db
      - uses: actions/setup-node@v4
      - run: cd dashboard && npm ci && npm run build
      - uses: peaceiris/actions-gh-pages@v4  # or Vercel deploy
        with:
          publish_dir: dashboard/build
```

---

## Phase 5: Community & Growth

### 5.1 Launch Strategy

1. Ship to GitHub with initial 7-model dataset
2. Post on HN with the headline: "We tested 7 AI coding models on 90 real tasks. Here's what no benchmark tells you."
3. Post key findings as a Twitter/X thread with dashboard screenshots
4. Submit to r/LocalLLaMA, r/MachineLearning, r/programming
5. Reach out to aider, Cline, Cursor communities for adapter contributions

### 5.2 Community Incentives

- Contributor leaderboard (who submitted the most model data)
- "First to test" badges for new models
- Monthly insight reports auto-generated from new data
- Provider-specific analysis posts

### 5.3 Governance

- Task definitions are versioned (v1.0, v2.0). Results tagged with task version.
- New tasks go through PR review. Must include grading criteria and at least one test run.
- Submissions are attributed. No anonymous data.
- Disputed results can be re-run by maintainers.

### 5.4 Future Test Categories (Community-Driven)

Candidates for Phase 21+:
- Security auditing (OWASP checks, vulnerability detection)
- Database operations (migrations, query optimization)
- API integration (OAuth flows, webhook handling)
- Mobile development (React Native, Flutter)
- Legacy code modernization (jQuery to React, Python 2 to 3)
- Monorepo navigation (find and fix across packages)
- Documentation generation (from code to docs)
- Code review (find issues in a PR diff)

---

## Implementation Order

### Now (While Tests Run)
- [x] Framework v2.0 complete (90 tasks, 14 phases)
- [x] Insight engine with Key Findings page
- [x] run-source-linux.sh one-click launcher
- [ ] Clean up repo for public release
- [ ] Write README.md with screenshots
- [ ] Write CONTRIBUTING.md
- [ ] Add .gitignore
- [ ] Export initial dataset as JSON

### Next Sprint (After First GitHub Release)
- [ ] Build submission export command (`--export-submission`)
- [ ] Create submission JSON schema
- [ ] Build aggregate.py
- [ ] GitHub Actions for validation + deploy
- [ ] Deploy public site (Vercel or Cloudflare Tunnel)

### Future Sprint (After Community Traction)
- [ ] Harness adapter abstraction
- [ ] aider adapter
- [ ] Dedicated Ubuntu VM
- [ ] Static IP + domain
- [ ] Contributor leaderboard
- [ ] Monthly automated insight reports
