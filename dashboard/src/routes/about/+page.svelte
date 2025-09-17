<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import { PHASES, TASK_INFO, getDifficultyColor } from '$lib/constants';

  const totalTasks = $derived(PHASES.reduce((sum, p) => sum + p.taskCount, 0));

  const steps = [
    { label: 'Task Prompt', icon: '1', desc: 'A YAML-defined task with prompt, grading criteria, and difficulty rating' },
    { label: 'Claude X Harness', icon: '2', desc: 'The harness spawns a Claude Code session with the model under test' },
    { label: 'Model Execution', icon: '3', desc: 'The model uses tools to read, write, edit, and run code autonomously' },
    { label: 'Automated Grading', icon: '4', desc: 'File existence checks, compile tests, content matching, and scoring rubrics' },
    { label: 'SQLite Storage', icon: '5', desc: 'Scores, metrics, transcripts, and timing data stored in fitness.db' },
    { label: 'Dashboard', icon: '6', desc: 'This SvelteKit dashboard renders results with charts, tables, and deep links' }
  ];
</script>

<svelte:head>
  <title>About | Model Fitness Framework</title>
</svelte:head>

<div class="space-y-10">
  <!-- Hero -->
  <div class="text-center py-12">
    <h1 class="text-4xl font-bold text-primary mb-4">Model Fitness Framework</h1>
    <p class="text-secondary text-lg max-w-2xl mx-auto leading-relaxed">
      Real-world benchmarks for AI coding models. Not synthetic. Not academic.
      Real tasks, real code, real results.
    </p>
    <div class="flex items-center justify-center gap-8 mt-8">
      <div class="text-center">
        <div class="mono text-3xl font-bold text-accent">{totalTasks}</div>
        <div class="text-muted text-xs uppercase tracking-wider mt-1">Tasks</div>
      </div>
      <div class="w-px h-10 bg-[rgba(0,212,170,0.15)]"></div>
      <div class="text-center">
        <div class="mono text-3xl font-bold text-accent">{PHASES.length}</div>
        <div class="text-muted text-xs uppercase tracking-wider mt-1">Phases</div>
      </div>
      <div class="w-px h-10 bg-[rgba(0,212,170,0.15)]"></div>
      <div class="text-center">
        <div class="mono text-3xl font-bold text-accent">14</div>
        <div class="text-muted text-xs uppercase tracking-wider mt-1">Providers</div>
      </div>
    </div>
  </div>

  <!-- What Makes This Different -->
  <GlassCard>
    <h2 class="text-xl font-semibold text-primary mb-4">What Makes This Different</h2>
    <p class="text-secondary leading-relaxed">
      Most coding benchmarks test models on single-repo bug fixes or isolated function completions.
      That tells you nothing about how a model performs in the real world.
      We test building Electron apps from scratch, debugging async race conditions in multi-file projects,
      scaffolding full-stack applications, following explicit constraints, recovering from errors,
      modifying real config files (nginx, docker-compose, tsconfig), performing git operations
      (bisect, conflict resolution, stash), managing dependencies (upgrades, vulnerability fixes,
      no hallucinated packages), and writing clean, idiomatic code in multiple languages.
      Every task runs through a real Claude Code harness with full tool access and tracks
      quality scores, efficiency metrics, loop counts, and tool call patterns.
      No cherry-picked examples, no synthetic datasets, no academic toy problems.
    </p>
  </GlassCard>

  <!-- The Phases -->
  <div>
    <h2 class="text-xl font-semibold text-primary mb-6">The {PHASES.length} Phases</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each PHASES as phase}
        <a href="/phase/{phase.id}" class="glass-card-hover p-5 block">
          <div class="flex items-start justify-between mb-3">
            <div class="flex items-center gap-3">
              <span class="text-2xl">{phase.icon}</span>
              <div>
                <span class="text-muted text-xs mono">Phase {phase.id}</span>
                <h3 class="text-primary font-semibold text-sm">{phase.name}</h3>
              </div>
            </div>
            <span class="mono text-xs px-2 py-0.5 rounded-md bg-[rgba(0,212,170,0.1)] text-accent">
              {phase.taskCount} {phase.taskCount === 1 ? 'task' : 'tasks'}
            </span>
          </div>
          <p class="text-muted text-xs leading-relaxed">{phase.description}</p>
        </a>
      {/each}
    </div>
  </div>

  <!-- How Scoring Works -->
  <GlassCard>
    <h2 class="text-xl font-semibold text-primary mb-4">How Scoring Works</h2>
    <p class="text-secondary leading-relaxed mb-4">
      Each task has weighted grading criteria defined in its YAML spec. The grader checks concrete outcomes:
      does the file exist? Does the code compile? Do the tests pass? Does the output match expected content?
      Each criterion carries a weight, and the final score is a weighted average normalized to 0-100%.
    </p>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
      <div class="text-center p-4 rounded-lg bg-[rgba(0,212,170,0.05)] border border-[rgba(0,212,170,0.1)]">
        <div class="text-2xl mb-2 score-green">80%+</div>
        <div class="text-xs text-secondary">Strong pass. Model nailed it.</div>
      </div>
      <div class="text-center p-4 rounded-lg bg-[rgba(255,179,71,0.05)] border border-[rgba(255,179,71,0.1)]">
        <div class="text-2xl mb-2 score-yellow">50-80%</div>
        <div class="text-xs text-secondary">Partial pass. Got the idea, missed details.</div>
      </div>
      <div class="text-center p-4 rounded-lg bg-[rgba(255,107,107,0.05)] border border-[rgba(255,107,107,0.1)]">
        <div class="text-2xl mb-2 score-red">&lt;50%</div>
        <div class="text-xs text-secondary">Fail. Major issues or incomplete work.</div>
      </div>
    </div>
  </GlassCard>

  <!-- How It Works -->
  <div>
    <h2 class="text-xl font-semibold text-primary mb-6">How It Works</h2>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each steps as step}
        <div class="glass-card p-5">
          <div class="flex items-center gap-3 mb-3">
            <div
              class="w-8 h-8 rounded-lg bg-[rgba(0,212,170,0.12)] flex items-center justify-center
                     mono text-accent font-bold text-sm"
            >
              {step.icon}
            </div>
            <h3 class="text-primary font-semibold text-sm">{step.label}</h3>
          </div>
          <p class="text-muted text-xs leading-relaxed">{step.desc}</p>
        </div>
      {/each}
    </div>
  </div>
</div>
