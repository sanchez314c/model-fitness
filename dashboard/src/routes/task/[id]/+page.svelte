<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import BarChart from '$lib/components/BarChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatScore, formatDuration, formatCost, getDifficultyColor, getProviderColor } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const barData = $derived.by(() => {
    const runs = data.runs;
    if (runs.length === 0) return { categories: [] as string[], series: [] as { name: string; data: number[]; color: string }[] };
    const sorted = [...runs].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    return {
      categories: sorted.map(r => r.display_name),
      series: [{
        name: 'Score',
        data: sorted.map(r => r.score ?? 0),
        color: '#00D4AA'
      }]
    };
  });

  const diffColor = $derived(getDifficultyColor(data.taskInfo?.difficulty ?? data.task.difficulty));
</script>

<svelte:head>
  <title>{data.taskInfo?.name ?? data.task.name} | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <div class="text-sm text-muted">
    <a href="/" class="hover:text-accent transition-colors">Leaderboard</a>
    <span class="mx-2">/</span>
    {#if data.phaseInfo}
      <a href="/phase/{data.task.phase}" class="hover:text-accent transition-colors">
        {data.phaseInfo.icon} Phase {data.task.phase}
      </a>
      <span class="mx-2">/</span>
    {/if}
    <span class="text-primary">{data.taskInfo?.name ?? data.task.name}</span>
  </div>

  <!-- Header -->
  <GlassCard>
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-3 mb-2">
          {#if data.phaseInfo}
            <a
              href="/phase/{data.task.phase}"
              class="text-xs px-2.5 py-1 rounded-md bg-[rgba(0,212,170,0.08)] text-accent hover:bg-[rgba(0,212,170,0.15)] transition-colors"
            >
              {data.phaseInfo.icon} Phase {data.task.phase}: {data.phaseInfo.name}
            </a>
          {/if}
          {#if data.taskInfo?.difficulty ?? data.task.difficulty}
            <span
              class="text-xs px-2.5 py-1 rounded-md capitalize font-medium"
              style="color: {diffColor}; background: {diffColor}22"
            >
              {data.taskInfo?.difficulty ?? data.task.difficulty}
            </span>
          {/if}
        </div>
        <h1 class="text-2xl font-bold text-primary">{data.taskInfo?.name ?? data.task.name}</h1>
        <p class="text-secondary text-sm mt-2 mono">{data.task.id}</p>
      </div>
      <div class="flex gap-6">
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Runs</div>
          <div class="mono text-lg text-primary">{data.runs.length}</div>
        </div>
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Grading</div>
          <div class="mono text-sm text-secondary capitalize">{data.task.grading_type}</div>
        </div>
      </div>
    </div>
  </GlassCard>

  <!-- What This Tests -->
  {#if data.taskInfo}
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-3">What This Tests</h2>
      <p class="text-secondary text-sm leading-relaxed mb-4">{data.taskInfo.description}</p>
      <div class="border-t border-[rgba(0,212,170,0.1)] pt-4 mt-4">
        <h3 class="text-xs text-muted uppercase tracking-wider mb-2">Evaluation Focus</h3>
        <p class="text-secondary text-sm leading-relaxed">{data.taskInfo.whatItTests}</p>
      </div>
    </GlassCard>
  {/if}

  <!-- The Prompt -->
  {#if data.task.description}
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-3">Task Description</h2>
      <div class="bg-[rgba(0,0,0,0.3)] rounded-lg p-4 border border-[rgba(0,212,170,0.08)]">
        <pre class="text-secondary text-sm whitespace-pre-wrap mono leading-relaxed">{data.task.description}</pre>
      </div>
    </GlassCard>
  {:else}
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-3">Task Prompt</h2>
      <p class="text-muted text-sm">
        The prompt for this task is defined in the YAML spec at
        <span class="mono text-secondary">{data.task.prompt_file ?? 'tasks/' + data.task.id + '/prompt.yaml'}</span>
      </p>
    </GlassCard>
  {/if}

  {#if data.runs.length === 0}
    <GlassCard>
      <EmptyState message="No runs recorded for this task yet" />
    </GlassCard>
  {:else}
    <!-- Score chart -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Score by Model</h2>
      <BarChart
        categories={barData.categories}
        series={barData.series}
        horizontal={true}
        height="{Math.max(250, data.runs.length * 35)}px"
        valueFormatter={(v) => formatScore(v)}
      />
    </GlassCard>

    <!-- Results table -->
    <GlassCard padding="p-0">
      <div class="px-6 pt-6 pb-3">
        <h2 class="text-lg font-semibold text-primary">All Runs</h2>
      </div>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Model</th>
              <th>Provider</th>
              <th>Score</th>
              <th>Status</th>
              <th>Error</th>
              <th>Duration</th>
              <th>Cost</th>
              <th>Turns</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {#each data.runs as run, i}
              <tr>
                <td class="mono text-muted">{i + 1}</td>
                <td>
                  <a href="/model/{run.model_id}" class="text-primary hover:text-accent transition-colors font-medium">
                    {run.display_name}
                  </a>
                </td>
                <td><ProviderBadge provider={run.provider} size="sm" /></td>
                <td><ScoreBadge score={run.score} size="sm" /></td>
                <td>
                  {#if run.status === 'pass'}
                    <span class="text-xs score-green font-medium">PASS</span>
                  {:else if run.status === 'fail'}
                    <span class="text-xs score-red font-medium">FAIL</span>
                  {:else if run.status === 'error'}
                    <span class="text-xs score-red font-medium">ERROR</span>
                  {:else if run.status === 'timeout'}
                    <span class="text-xs score-yellow font-medium">TIMEOUT</span>
                  {:else}
                    <span class="text-xs text-muted uppercase">{run.status}</span>
                  {/if}
                </td>
                <td>
                  {#if run.error_message}
                    <span class="text-xs text-[#FF6B6B] mono truncate block max-w-[250px]" title={run.error_message}>
                      {run.error_message.length > 50 ? run.error_message.slice(0, 50) + '...' : run.error_message}
                    </span>
                  {:else}
                    <span class="text-xs text-muted">--</span>
                  {/if}
                </td>
                <td class="mono text-sm text-secondary">{formatDuration(run.duration_ms)}</td>
                <td class="mono text-sm text-secondary">{formatCost(run.cost_usd)}</td>
                <td class="mono text-sm text-secondary">{run.num_turns ?? '--'}</td>
                <td>
                  <a
                    href="/run/{run.id}"
                    class="text-xs text-accent hover:text-[var(--accent-hover)] transition-colors"
                  >
                    View Run
                  </a>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>
  {/if}
</div>
