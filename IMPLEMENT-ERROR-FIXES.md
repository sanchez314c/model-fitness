# IMPLEMENT-ERROR-FIXES.md

## Error Handling & Reliability Fixes

**Date:** 2026-04-06
**Triggered by:** First full test run (11 models, 990 runs) produced 49.7% error rate due to framework bugs.

### Error Breakdown

| Category | Count | Root Cause |
|----------|-------|------------|
| API errors, no retry | 425 | 11 models launched in parallel overwhelmed Z.ai API; zero retry logic |
| Fake scores on API errors | 115 of 425 | Grader ran on "API Error: 400..." text, produced false passes |
| Git identity missing | 45 | ~/.gitconfig lost; setup_commands lack git config |
| Stale /tmp dirs | 13 | No cleanup before mkdir; permission-denied file persists |
| claude-x binary missing | 6 | Already fixed (bun deletion incident) |

### Fixes

1. **Retry with backoff** (harness.py) -- detect API error patterns, retry 3x with 5/15/45s backoff
2. **Skip grading on API errors** (runner.py) -- prevent fake scores from grading error text
3. **Propagate error_message** (harness.py) -- single-turn mode was leaving error_message NULL
4. **/tmp cleanup** (25 YAML files) -- prepend `rm -rf` before `mkdir -p` in setup_commands
5. **Git identity** (6 YAML files) -- add `git config user.email/name` after `git init`
6. **Sequential execution** (run-source-linux.sh) -- one model at a time, `--parallel` flag for opt-in

### Verification

- `_is_api_error()` unit check
- All YAML files parse cleanly
- Smoke test: `./fitness-test --model glm-4.5 --task t0-read-file --verbose`
- Git test: `./fitness-test --model glm-4.5 --task t9-commit --verbose`
- Wipe DB and re-run full suite after fixes confirmed
