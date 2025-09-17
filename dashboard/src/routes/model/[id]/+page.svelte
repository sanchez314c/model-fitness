<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import RadarChart from '$lib/components/RadarChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { PHASES, PHASE_MAP, formatScore, formatDuration, formatCost, scoreColor, getProviderColor } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const d = $derived(data.detail);
  const a = $derived(data.analytics);
  const m = $derived(data.meta);

  let expandedPhases = $state<Set<number>>(new Set());

  function togglePhase(phase: number) {
    const next = new Set(expandedPhases);
    if (next.has(phase)) next.delete(phase);
    else next.add(phase);
    expandedPhases = next;
  }

  const radarValues = $derived(
    PHASES.map(p => {
      const ps = d.phase_scores.find(s => s.phase === p.id);
      return ps?.avg_score ?? null;
    })
  );

  const phaseRuns = $derived.by(() => {
    const grouped: Record<number, typeof d.runs> = {};
    for (const run of d.runs) {
      if (!grouped[run.task_phase]) grouped[run.task_phase] = [];
      grouped[run.task_phase].push(run);
    }
    return grouped;
  });

  const tierColors: Record<string, string> = {
    frontier: '#00D4AA',
    'mid-tier': '#FFB347',
    lightweight: '#45B7D1',
    experimental: '#BB8FCE'
  };
</script>

<svelte:head>
  <title>{m.displayName} | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <div class="text-sm text-muted">
    <a href="/" class="hover:text-accent transition-colors">Leaderboard</a>
    <span class="mx-2">/</span>
    <span class="text-primary">{m.displayName}</span>
  </div>

  <!-- Hero -->
  <GlassCard>
    <div class="flex flex-col lg:flex-row items-start justify-between gap-6">
      <div class="flex-1">
        <div class="flex items-center gap-3 flex-wrap">
          <h1 class="text-2xl font-bold text-primary">{m.displayName}</h1>
          <span
            class="text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded-full border"
            style="color: {tierColors[m.tier] ?? '#888'}; border-color: {tierColors[m.tier] ?? '#888'}40; background: {tierColors[m.tier] ?? '#888'}15"
          >
            {m.tier}
          </span>
        </div>
        <div class="flex items-center gap-4 mt-2 flex-wrap">
          <ProviderBadge provider={d.model.provider} />
          <span class="text-secondary text-sm">{m.providerFull}</span>
          {#if d.model.context_window}
            <span class="text-secondary text-sm mono">{(d.model.context_window / 1000).toFixed(0)}K ctx</span>
          {/if}
          <span class="text-muted text-xs mono">{d.model.model_id}</span>
        </div>
        <!-- External links -->
        <div class="flex items-center gap-3 mt-3">
          {#if m.modelCardUrl}
            <a
              href={m.modelCardUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="text-xs text-accent hover:text-accent-hover transition-colors flex items-center gap-1"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M5 1H2a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V7M7 1h4v4M11 1L5 7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              Model Card
            </a>
          {/if}
          {#if m.providerUrl}
            <a
              href={m.providerUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="text-xs text-secondary hover:text-primary transition-colors flex items-center gap-1"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M5 1H2a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V7M7 1h4v4M11 1L5 7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              {m.providerFull}
            </a>
          {/if}
        </div>
      </div>

      <!-- Stats cluster -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Rank</div>
          <div class="mono text-2xl font-bold text-accent">#{a.rank}</div>
          <div class="text-muted text-[10px]">of {a.totalModels}</div>
        </div>
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Score</div>
          <ScoreBadge score={d.overall_score} size="lg" />
        </div>
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Total Cost</div>
          <div class="mono text-lg text-primary">{formatCost(d.total_cost)}</div>
        </div>
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Percentile</div>
          <div class="mono text-lg text-primary">{a.percentile}th</div>
        </div>
      </div>
    </div>
  </GlassCard>

  <!-- About -->
  <GlassCard>
    <h2 class="text-lg font-semibold text-primary mb-3">About {m.displayName}</h2>
    <p class="text-secondary text-sm leading-relaxed">{m.description}</p>
    {#if m.highlights.length > 0}
      <div class="flex flex-wrap gap-2 mt-4">
        {#each m.highlights as h}
          <span class="text-xs px-2.5 py-1 rounded-full bg-[rgba(0,212,170,0.08)] border border-[rgba(0,212,170,0.15)] text-accent">{h}</span>
        {/each}
      </div>
    {/if}
  </GlassCard>

  <!-- Test Results Summary -->
  <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
    <GlassCard>
      <div class="text-center">
        <div class="text-muted text-[10px] uppercase mb-1">Total Runs</div>
        <div class="mono text-xl font-bold text-primary">{a.statusBreakdown.total}</div>
      </div>
    </GlassCard>
    <GlassCard>
      <div class="text-center">
        <div class="text-muted text-[10px] uppercase mb-1">Passed</div>
        <div class="mono text-xl font-bold score-green">{a.statusBreakdown.passes}</div>
      </div>
    </GlassCard>
    <GlassCard>
      <div class="text-center">
        <div class="text-muted text-[10px] uppercase mb-1">Failed</div>
        <div class="mono text-xl font-bold score-red">{a.statusBreakdown.fails}</div>
      </div>
    </GlassCard>
    <GlassCard>
      <div class="text-center">
        <div class="text-muted text-[10px] uppercase mb-1">Errors</div>
        <div class="mono text-xl font-bold score-red">{a.statusBreakdown.errors}</div>
      </div>
    </GlassCard>
    <GlassCard>
      <div class="text-center">
        <div class="text-muted text-[10px] uppercase mb-1">Timeouts</div>
        <div class="mono text-xl font-bold score-yellow">{a.statusBreakdown.timeouts}</div>
      </div>
    </GlassCard>
  </div>

  {#if d.phase_scores.length === 0}
    <GlassCard>
      <EmptyState message="No benchmark results for this model yet" />
    </GlassCard>
  {:else}
    <!-- Strengths & Weaknesses -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-3">Strengths</h2>
        {#if a.strengths.length === 0}
          <p class="text-muted text-sm">No phases significantly above field average</p>
        {:else}
          <div class="space-y-2">
            {#each a.strengths as s}
              {@const phaseInfo = PHASE_MAP[s.phase]}
              <div class="flex items-center justify-between py-1.5">
                <a href="/phase/{s.phase}" class="text-sm text-primary hover:text-accent transition-colors">
                  {phaseInfo?.name ?? `Phase ${s.phase}`}
                </a>
                <div class="flex items-center gap-3">
                  <span class="mono text-xs score-green">+{(s.delta * 100).toFixed(1)}%</span>
                  <span class="mono text-sm score-{scoreColor(s.score)}">{formatScore(s.score)}</span>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </GlassCard>

      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-3">Weaknesses</h2>
        {#if a.weaknesses.length === 0}
          <p class="text-muted text-sm">No phases significantly below field average</p>
        {:else}
          <div class="space-y-2">
            {#each a.weaknesses as w}
              {@const phaseInfo = PHASE_MAP[w.phase]}
              <div class="flex items-center justify-between py-1.5">
                <a href="/phase/{w.phase}" class="text-sm text-primary hover:text-accent transition-colors">
                  {phaseInfo?.name ?? `Phase ${w.phase}`}
                </a>
                <div class="flex items-center gap-3">
                  <span class="mono text-xs score-red">{(w.delta * 100).toFixed(1)}%</span>
                  <span class="mono text-sm score-{scoreColor(w.score)}">{formatScore(w.score)}</span>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </GlassCard>
    </div>

    <!-- Best & Worst Tasks -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-3">Best Tasks</h2>
        <div class="space-y-2">
          {#each a.bestTasks as t}
            {@const phaseInfo = PHASE_MAP[t.phase]}
            <div class="flex items-center justify-between py-1.5">
              <div class="min-w-0">
                <div class="text-sm text-primary truncate">{t.task_name}</div>
                <div class="text-[10px] text-muted">{phaseInfo?.name ?? `Phase ${t.phase}`}{t.difficulty ? ` / ${t.difficulty}` : ''}</div>
              </div>
              <span class="mono text-sm ml-3 shrink-0 score-{scoreColor(t.score)}">{formatScore(t.score)}</span>
            </div>
          {/each}
        </div>
      </GlassCard>

      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-3">Worst Tasks</h2>
        <div class="space-y-2">
          {#each a.worstTasks as t}
            {@const phaseInfo = PHASE_MAP[t.phase]}
            <div class="flex items-center justify-between py-1.5">
              <div class="min-w-0">
                <div class="text-sm text-primary truncate">{t.task_name}</div>
                <div class="text-[10px] text-muted">{phaseInfo?.name ?? `Phase ${t.phase}`}{t.difficulty ? ` / ${t.difficulty}` : ''}</div>
              </div>
              <span class="mono text-sm ml-3 shrink-0 score-{scoreColor(t.score)}">{formatScore(t.score)}</span>
            </div>
          {/each}
        </div>
      </GlassCard>
    </div>

    <!-- Radar chart -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Phase Performance</h2>
      <RadarChart
        series={[{
          name: d.model.display_name,
          values: radarValues,
          color: getProviderColor(d.model.provider)
        }]}
        height="450px"
      />
    </GlassCard>

    <!-- Phase breakdown table -->
    <GlassCard padding="p-0">
      <div class="px-3 sm:px-6 pt-4 sm:pt-6 pb-3">
        <h2 class="text-lg font-semibold text-primary">Phase Breakdown</h2>
        <p class="text-muted text-xs mt-1">Click a phase to expand individual task results</p>
      </div>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Phase</th>
              <th>Score</th>
              <th>Pass Rate</th>
              <th class="hidden sm:table-cell">Tasks</th>
              <th class="hidden sm:table-cell">Avg Duration</th>
              <th class="hidden sm:table-cell">Avg Cost</th>
            </tr>
          </thead>
          <tbody>
            {#each d.phase_scores as ps}
              {@const phaseInfo = PHASE_MAP[ps.phase]}
              {@const runs = phaseRuns[ps.phase] ?? []}
              <tr>
                <td>
                  <button
                    class="flex items-center gap-2 text-left"
                    onclick={() => togglePhase(ps.phase)}
                  >
                    <svg
                      width="12" height="12" viewBox="0 0 12 12" fill="none"
                      class="transition-transform text-muted shrink-0 {expandedPhases.has(ps.phase) ? 'rotate-90' : ''}"
                    >
                      <path d="M4 2l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                    <div>
                      <a href="/phase/{ps.phase}" class="text-primary hover:text-accent transition-colors">
                        {phaseInfo?.name ?? `Phase ${ps.phase}`}
                      </a>
                      {#if phaseInfo?.description}
                        <div class="text-[10px] text-muted font-normal hidden sm:block">{phaseInfo.description}</div>
                      {/if}
                    </div>
                  </button>
                </td>
                <td><ScoreBadge score={ps.avg_score} size="sm" /></td>
                <td class="mono text-sm">{formatScore(ps.pass_rate)}</td>
                <td class="mono text-sm text-secondary hidden sm:table-cell">{ps.tasks_passed ?? 0}/{ps.total_tasks ?? 0}</td>
                <td class="mono text-sm text-secondary hidden sm:table-cell">{formatDuration(ps.avg_duration_ms)}</td>
                <td class="mono text-sm text-secondary hidden sm:table-cell">{formatCost(ps.avg_cost_usd)}</td>
              </tr>
              {#if expandedPhases.has(ps.phase)}
                {#each runs as run}
                  <tr class="bg-[rgba(0,0,0,0.15)]">
                    <td class="pl-8 sm:pl-12 text-sm text-secondary">{run.task_name}</td>
                    <td>
                      {#if run.status === 'pass'}
                        <span class="text-xs score-green">PASS</span>
                      {:else if run.status === 'fail'}
                        <span class="text-xs score-red">FAIL</span>
                      {:else if run.status === 'error'}
                        <span class="text-xs score-red">ERR</span>
                      {:else if run.status === 'timeout'}
                        <span class="text-xs score-yellow">TIMEOUT</span>
                      {:else}
                        <span class="text-xs text-muted">{run.status}</span>
                      {/if}
                      {#if run.score != null}
                        <span class="mono text-xs ml-2 score-{scoreColor(run.score)}">{formatScore(run.score)}</span>
                      {/if}
                    </td>
                    <td>
                      {#if run.task_difficulty}
                        <span class="text-xs text-muted capitalize">{run.task_difficulty}</span>
                      {/if}
                    </td>
                    <td class="mono text-xs text-muted hidden sm:table-cell">{formatDuration(run.duration_ms)}</td>
                    <td class="mono text-xs text-muted hidden sm:table-cell">{formatCost(run.cost_usd)}</td>
                    <td class="hidden sm:table-cell"></td>
                  </tr>
                {/each}
              {/if}
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>

    <!-- Pricing -->
    {#if d.model.pricing_input != null || d.model.pricing_output != null}
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Pricing</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {#if d.model.pricing_input != null}
            <div>
              <div class="text-muted text-xs uppercase mb-1">Input Price</div>
              <div class="mono text-sm text-primary">${d.model.pricing_input}/1M tokens</div>
            </div>
          {/if}
          {#if d.model.pricing_output != null}
            <div>
              <div class="text-muted text-xs uppercase mb-1">Output Price</div>
              <div class="mono text-sm text-primary">${d.model.pricing_output}/1M tokens</div>
            </div>
          {/if}
          {#if d.model.context_window}
            <div>
              <div class="text-muted text-xs uppercase mb-1">Context Window</div>
              <div class="mono text-sm text-primary">{d.model.context_window.toLocaleString()} tokens</div>
            </div>
          {/if}
          <div>
            <div class="text-muted text-xs uppercase mb-1">Total Benchmark Cost</div>
            <div class="mono text-sm text-primary">{formatCost(d.total_cost)}</div>
          </div>
        </div>
      </GlassCard>
    {/if}
  {/if}
</div>
