<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import ScatterChart from '$lib/components/ScatterChart.svelte';
  import BarChart from '$lib/components/BarChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { PHASES, getProviderColor, formatScore, formatCost, formatDuration } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const a = $derived(data.analysis);

  const paretoSet = $derived(new Set(a.pareto_frontier));

  // Score vs Cost scatter
  const costScorePoints = $derived(
    a.models.map(m => ({
      x: m.total_cost,
      y: m.overall_score,
      name: m.model.display_name,
      group: m.model.provider,
      color: getProviderColor(m.model.provider)
    }))
  );

  // Pareto frontier line
  const paretoLine = $derived.by(() => {
    const paretoModels = a.models
      .filter(m => paretoSet.has(m.model.id))
      .sort((a, b) => a.total_cost - b.total_cost);
    if (paretoModels.length < 2) return [];
    return [{
      name: 'Pareto Frontier',
      data: paretoModels.map(m => [m.total_cost, m.overall_score] as [number, number]),
      color: '#00D4AA'
    }];
  });

  // Cost vs Speed scatter
  const costSpeedPoints = $derived(
    a.models.map(m => ({
      x: m.total_cost,
      y: m.avg_duration / 1000,
      name: m.model.display_name,
      group: m.model.provider,
      color: getProviderColor(m.model.provider)
    }))
  );

  // Phase cost stacked bar
  const phaseCostData = $derived.by(() => {
    const modelNames = a.models
      .sort((a, b) => b.overall_score - a.overall_score)
      .map(m => m.model.display_name);
    const series = PHASES.map(p => ({
      name: p.name,
      data: a.models
        .sort((a, b) => b.overall_score - a.overall_score)
        .map(m => m.phase_costs[p.id] ?? 0)
    }));
    return { categories: modelNames, series: series.filter(s => s.data.some(v => v > 0)) };
  });

  // Cost efficiency table
  const efficiencyRows = $derived(
    [...a.models]
      .filter(m => m.overall_score > 0)
      .sort((a, b) => a.cost_per_point - b.cost_per_point)
  );

  // Best value recommendations
  const bestValue = $derived(
    efficiencyRows.slice(0, 3)
  );
</script>

<svelte:head>
  <title>Cost Analysis | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <div>
    <h1 class="text-2xl font-bold text-primary">Cost Analysis</h1>
    <p class="text-secondary text-sm mt-1">Analyze the cost-performance tradeoffs across models</p>
  </div>

  {#if a.models.length === 0}
    <GlassCard>
      <EmptyState message="No cost data available yet" />
    </GlassCard>
  {:else}
    <!-- Best Value Recommendations -->
    {#if bestValue.length > 0}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {#each bestValue as bv, i}
          <GlassCard hoverable={true}>
            <div class="flex items-start gap-3">
              <div
                class="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                style="background: {i === 0 ? 'rgba(0, 212, 170, 0.2)' : 'rgba(136, 136, 170, 0.1)'}; color: {i === 0 ? '#00D4AA' : '#8888AA'}"
              >
                {i + 1}
              </div>
              <div>
                <div class="text-xs text-muted uppercase mb-1">{i === 0 ? 'Best Value' : `#${i + 1} Value`}</div>
                <a href="/model/{bv.model.id}" class="text-sm font-semibold text-primary hover:text-accent transition-colors">
                  {bv.model.display_name}
                </a>
                <div class="flex gap-3 mt-1">
                  <span class="mono text-xs text-secondary">{formatScore(bv.overall_score)}</span>
                  <span class="mono text-xs text-secondary">{formatCost(bv.total_cost)}</span>
                </div>
              </div>
            </div>
          </GlassCard>
        {/each}
      </div>
    {/if}

    <!-- Score vs Cost scatter -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Score vs Cost</h2>
      <p class="text-secondary text-xs mb-4">Each dot is a model. Dashed line shows the Pareto frontier (best score at each cost level).</p>
      <ScatterChart
        points={costScorePoints}
        xLabel="Total Cost (USD)"
        yLabel="Overall Score"
        lines={paretoLine}
        height="450px"
        xFormatter={(v) => `$${v.toFixed(3)}`}
        yFormatter={(v) => formatScore(v)}
      />
    </GlassCard>

    <!-- Cost vs Speed scatter -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Cost vs Speed</h2>
      <ScatterChart
        points={costSpeedPoints}
        xLabel="Total Cost (USD)"
        yLabel="Avg Duration (seconds)"
        height="400px"
        xFormatter={(v) => `$${v.toFixed(3)}`}
        yFormatter={(v) => `${v.toFixed(1)}s`}
      />
    </GlassCard>

    <!-- Phase cost stacked bar -->
    {#if phaseCostData.series.length > 0}
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Cost Breakdown by Phase</h2>
        <BarChart
          categories={phaseCostData.categories}
          series={phaseCostData.series}
          stacked={true}
          height="400px"
          valueFormatter={(v) => `$${v.toFixed(4)}`}
        />
      </GlassCard>
    {/if}

    <!-- Cost efficiency table -->
    <GlassCard padding="p-0">
      <div class="px-6 pt-6 pb-3">
        <h2 class="text-lg font-semibold text-primary">Cost Efficiency Rankings</h2>
      </div>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Model</th>
              <th>Provider</th>
              <th>Score</th>
              <th>Total Cost</th>
              <th>Cost / Score Point</th>
              <th>Pareto</th>
            </tr>
          </thead>
          <tbody>
            {#each efficiencyRows as row, i}
              <tr>
                <td class="mono text-muted">{i + 1}</td>
                <td>
                  <a href="/model/{row.model.id}" class="text-primary hover:text-accent transition-colors font-medium">
                    {row.model.display_name}
                  </a>
                </td>
                <td><ProviderBadge provider={row.model.provider} size="sm" /></td>
                <td><ScoreBadge score={row.overall_score} size="sm" /></td>
                <td class="mono text-sm text-secondary">{formatCost(row.total_cost)}</td>
                <td class="mono text-sm text-secondary">{formatCost(row.cost_per_point)}</td>
                <td>
                  {#if paretoSet.has(row.model.id)}
                    <span class="text-accent text-xs font-bold">FRONTIER</span>
                  {:else}
                    <span class="text-muted text-xs">--</span>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>
  {/if}
</div>
