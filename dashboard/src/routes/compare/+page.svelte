<script lang="ts">
  import { goto } from '$app/navigation';
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ModelSelector from '$lib/components/ModelSelector.svelte';
  import RadarChart from '$lib/components/RadarChart.svelte';
  import BarChart from '$lib/components/BarChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { PHASES, PHASE_MAP, CHART_COLORS, getProviderColor, formatScore, formatCost, formatDuration, scoreColor } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let selectedOverride = $state<string[] | null>(null);
  const selectedIds = $derived(selectedOverride ?? data.selectedIds);

  function updateModels(ids: string[]) {
    selectedOverride = ids;
    if (ids.length > 0) {
      goto(`/compare?models=${ids.join(',')}`, { invalidateAll: true });
    } else {
      goto('/compare', { invalidateAll: true });
    }
  }

  const cd = $derived(data.compareData);

  const radarSeries = $derived.by(() => {
    if (!cd) return [];
    return cd.models.map((m, i) => ({
      name: m.display_name,
      values: PHASES.map(p => {
        const scores = cd.phase_scores[m.id] ?? [];
        const ps = scores.find(s => s.phase === p.id);
        return ps?.avg_score ?? null;
      }),
      color: getProviderColor(m.provider)
    }));
  });

  const costData = $derived.by(() => {
    if (!cd) return { categories: [], series: [] };
    const categories = cd.models.map(m => m.display_name);
    const costs = cd.models.map(m => {
      const scores = cd.phase_scores[m.id] ?? [];
      return scores.reduce((sum, s) => sum + ((s.avg_cost_usd ?? 0) * (s.total_tasks ?? 0)), 0);
    });
    return {
      categories,
      series: [{ name: 'Total Cost ($)', data: costs }]
    };
  });

  const speedData = $derived.by(() => {
    if (!cd) return { categories: [], series: [] };
    const categories = cd.models.map(m => m.display_name);
    const durations = cd.models.map(m => {
      const scores = cd.phase_scores[m.id] ?? [];
      return scores.reduce((sum, s) => sum + ((s.avg_duration_ms ?? 0) * (s.total_tasks ?? 0)), 0) / 1000;
    });
    return {
      categories,
      series: [{ name: 'Total Time (s)', data: durations, color: '#6C5CE7' }]
    };
  });
</script>

<svelte:head>
  <title>Compare Models | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <div>
    <h1 class="text-2xl font-bold text-primary">Head-to-Head Comparison</h1>
    <p class="text-secondary text-sm mt-1">Select 2-4 models to compare side by side</p>
  </div>

  <div class="flex items-center gap-4">
    <ModelSelector
      models={data.allModels}
      selected={selectedIds}
      onSelect={updateModels}
      max={4}
    />
    {#if selectedIds.length > 0}
      <button
        class="text-xs text-muted hover:text-error transition-colors"
        onclick={() => updateModels([])}
      >
        Clear all
      </button>
    {/if}
  </div>

  {#if !cd || cd.models.length === 0}
    <GlassCard>
      <EmptyState message="Select models to compare" />
    </GlassCard>
  {:else}
    <!-- Radar overlay -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Phase Score Overlay</h2>
      <RadarChart series={radarSeries} height="500px" />
    </GlassCard>

    <!-- Cost + Speed bar charts -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Cost Comparison</h2>
        <BarChart
          categories={costData.categories}
          series={costData.series}
          height="300px"
          valueFormatter={(v) => `$${v.toFixed(3)}`}
        />
      </GlassCard>
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Speed Comparison</h2>
        <BarChart
          categories={speedData.categories}
          series={speedData.series}
          height="300px"
          valueFormatter={(v) => `${v.toFixed(1)}s`}
        />
      </GlassCard>
    </div>

    <!-- Task-by-task comparison table -->
    <GlassCard padding="p-0">
      <div class="px-6 pt-6 pb-3">
        <h2 class="text-lg font-semibold text-primary">Task-by-Task Comparison</h2>
      </div>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Phase</th>
              <th>Task</th>
              {#each cd.models as model, i}
                <th class="text-center" style="color: {getProviderColor(model.provider)}">
                  {model.display_name}
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each cd.task_scores as ts}
              {@const bestScore = Math.max(
                ...cd.models.map(m => ts.scores[m.id] ?? -1)
              )}
              <tr>
                <td class="text-muted text-xs">{PHASE_MAP[ts.phase]?.name ?? `P${ts.phase}`}</td>
                <td class="text-sm">{ts.task_name}</td>
                {#each cd.models as model}
                  {@const score = ts.scores[model.id]}
                  <td class="text-center">
                    {#if score != null}
                      <span
                        class="mono text-sm score-{scoreColor(score)}
                          {score === bestScore && bestScore > 0 ? 'font-bold' : ''}"
                      >
                        {formatScore(score)}
                      </span>
                    {:else}
                      <span class="text-muted">--</span>
                    {/if}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>
  {/if}
</div>
