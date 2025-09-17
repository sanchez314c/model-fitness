<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import BarChart from '$lib/components/BarChart.svelte';
  import BoxPlotChart from '$lib/components/BoxPlotChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatScore, formatDuration, formatCost, getProviderColor, scoreColor } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const d = $derived(data.detail);

  const difficultyCount = $derived.by(() => {
    const counts: Record<string, number> = {};
    for (const t of d.tasks) {
      const diff = t.difficulty ?? 'unknown';
      counts[diff] = (counts[diff] ?? 0) + 1;
    }
    return counts;
  });

  const modelBarData = $derived.by(() => {
    const sorted = [...d.model_scores].sort((a, b) => b.avg_score - a.avg_score);
    return {
      categories: sorted.map(m => m.model.display_name),
      series: [{
        name: 'Score',
        data: sorted.map(m => m.avg_score),
        color: '#00D4AA'
      }]
    };
  });

  const boxPlotData = $derived.by(() => {
    if (d.task_results.length === 0) return [];
    return d.task_results.map(tr => ({
      name: tr.task.name.length > 20 ? tr.task.name.slice(0, 18) + '..' : tr.task.name,
      values: tr.results.map(r => r.score).filter((s): s is number => s != null)
    })).filter(d => d.values.length > 0);
  });
</script>

<svelte:head>
  <title>Phase {d.phase.id}: {d.phase.name} | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <div class="text-sm text-muted">
    <a href="/" class="hover:text-accent transition-colors">Leaderboard</a>
    <span class="mx-2">/</span>
    <span class="text-primary">Phase {d.phase.id}: {d.phase.name}</span>
  </div>

  <!-- Header -->
  <GlassCard>
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-primary">Phase {d.phase.id}: {d.phase.name}</h1>
        <p class="text-secondary text-sm mt-1">{d.phase.description}</p>
      </div>
      <div class="flex gap-4">
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Tasks</div>
          <div class="mono text-lg text-primary">{d.tasks.length}</div>
        </div>
        <div class="text-center">
          <div class="text-muted text-xs uppercase mb-1">Models Tested</div>
          <div class="mono text-lg text-primary">{d.model_scores.length}</div>
        </div>
      </div>
    </div>
    {#if Object.keys(difficultyCount).length > 0}
      <div class="flex gap-3 mt-4">
        {#each Object.entries(difficultyCount) as [diff, count]}
          <span class="text-xs px-2.5 py-1 rounded-md bg-[rgba(0,212,170,0.08)] text-secondary capitalize">
            {diff}: {count}
          </span>
        {/each}
      </div>
    {/if}
  </GlassCard>

  {#if d.model_scores.length === 0}
    <GlassCard>
      <EmptyState message="No models have been tested on this phase yet" />
    </GlassCard>
  {:else}
    <!-- Model rankings bar chart -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Model Rankings</h2>
      <BarChart
        categories={modelBarData.categories}
        series={modelBarData.series}
        horizontal={true}
        height="{Math.max(250, d.model_scores.length * 35)}px"
        valueFormatter={(v) => formatScore(v)}
      />
    </GlassCard>

    <!-- Score distribution box plot -->
    {#if boxPlotData.length > 0}
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Score Distribution by Task</h2>
        <BoxPlotChart data={boxPlotData} height="350px" />
      </GlassCard>
    {/if}

    <!-- Model rankings table -->
    <GlassCard padding="p-0">
      <div class="px-6 pt-6 pb-3">
        <h2 class="text-lg font-semibold text-primary">Model Scores</h2>
      </div>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Model</th>
              <th>Provider</th>
              <th>Score</th>
              <th>Pass Rate</th>
              <th>Tasks</th>
              <th>Avg Duration</th>
              <th>Avg Cost</th>
            </tr>
          </thead>
          <tbody>
            {#each d.model_scores as ms, i}
              <tr>
                <td class="mono text-muted">{i + 1}</td>
                <td>
                  <a href="/model/{ms.model.id}" class="text-primary hover:text-accent transition-colors font-medium">
                    {ms.model.display_name}
                  </a>
                </td>
                <td><ProviderBadge provider={ms.model.provider} size="sm" /></td>
                <td><ScoreBadge score={ms.avg_score} size="sm" /></td>
                <td class="mono text-sm">{formatScore(ms.pass_rate)}</td>
                <td class="mono text-sm text-secondary">{ms.tasks_passed}/{ms.total_tasks}</td>
                <td class="mono text-sm text-secondary">{formatDuration(ms.avg_duration)}</td>
                <td class="mono text-sm text-secondary">{formatCost(ms.avg_cost)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>

    <!-- Task breakdown -->
    {#each d.task_results as tr}
      {#if tr.results.length > 0}
        <GlassCard padding="p-0">
          <div class="px-6 pt-5 pb-2">
            <div class="flex items-center gap-3">
              <h3 class="text-sm font-semibold text-primary">{tr.task.name}</h3>
              {#if tr.task.difficulty}
                <span class="text-[10px] px-2 py-0.5 rounded bg-[rgba(0,212,170,0.08)] text-secondary capitalize">
                  {tr.task.difficulty}
                </span>
              {/if}
            </div>
            {#if tr.task.description}
              <p class="text-muted text-xs mt-1">{tr.task.description}</p>
            {/if}
          </div>
          <div class="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {#each tr.results.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)) as result}
                  <tr>
                    <td>
                      <a href="/model/{result.model.id}" class="text-sm text-primary hover:text-accent transition-colors">
                        {result.model.display_name}
                      </a>
                    </td>
                    <td>
                      {#if result.status === 'pass'}
                        <span class="text-xs score-green">PASS</span>
                      {:else if result.status === 'fail'}
                        <span class="text-xs score-red">FAIL</span>
                      {:else if result.status === 'error'}
                        <span class="text-xs score-red">ERROR</span>
                      {:else}
                        <span class="text-xs text-muted uppercase">{result.status}</span>
                      {/if}
                    </td>
                    <td>
                      {#if result.score != null}
                        <ScoreBadge score={result.score} size="sm" />
                      {:else}
                        <span class="text-muted">--</span>
                      {/if}
                    </td>
                    <td class="mono text-sm text-secondary">{formatDuration(result.duration_ms)}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </GlassCard>
      {/if}
    {/each}
  {/if}
</div>
