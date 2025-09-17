<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import RadarChart from '$lib/components/RadarChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { PHASES, PHASE_MAP, getProviderColor, formatScore, formatCost, CHART_COLORS } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const d = $derived(data.detail);

  const providerColor = $derived(getProviderColor(d.provider));

  const radarSeries = $derived(
    d.model_scores.map((ms, i) => ({
      name: ms.model.display_name,
      values: PHASES.map(p => {
        const ps = ms.phase_scores.find(s => s.phase === p.id);
        return ps?.avg_score ?? null;
      }),
      color: CHART_COLORS[i % CHART_COLORS.length]
    }))
  );
</script>

<svelte:head>
  <title>{d.provider} Models | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <div class="text-sm text-muted">
    <a href="/" class="hover:text-accent transition-colors">Leaderboard</a>
    <span class="mx-2">/</span>
    <span class="text-primary capitalize">{d.provider}</span>
  </div>

  <!-- Header -->
  <GlassCard>
    <div class="flex items-center gap-4">
      <div
        class="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold"
        style="background: {providerColor}20; color: {providerColor}"
      >
        {d.provider.charAt(0).toUpperCase()}
      </div>
      <div>
        <h1 class="text-2xl font-bold text-primary capitalize">{d.provider}</h1>
        <p class="text-secondary text-sm">{d.models.length} model{d.models.length !== 1 ? 's' : ''} tested</p>
      </div>
    </div>
  </GlassCard>

  {#if d.model_scores.length === 0 || d.model_scores.every(ms => ms.phase_scores.length === 0)}
    <GlassCard>
      <EmptyState message="No benchmark results for this provider yet" />
    </GlassCard>
  {:else}
    <!-- Radar comparison -->
    {#if d.model_scores.length > 1}
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Internal Model Comparison</h2>
        <RadarChart series={radarSeries} height="450px" />
      </GlassCard>
    {/if}

    <!-- Model cards -->
    {#each d.model_scores as ms}
      <GlassCard hoverable={true}>
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <a href="/model/{ms.model.id}" class="text-lg font-semibold text-primary hover:text-accent transition-colors">
              {ms.model.display_name}
            </a>
            <div class="flex gap-4 mt-2">
              <div>
                <span class="text-muted text-xs">Overall: </span>
                <ScoreBadge score={ms.overall_score} size="sm" />
              </div>
              <div>
                <span class="text-muted text-xs">Total Cost: </span>
                <span class="mono text-sm text-secondary">{formatCost(ms.total_cost)}</span>
              </div>
              <div>
                <span class="text-muted text-xs">$/Point: </span>
                <span class="mono text-sm text-secondary">{formatCost(ms.cost_per_point)}</span>
              </div>
            </div>
          </div>
          <div class="flex gap-6 text-center">
            {#if ms.best_phase}
              <div>
                <div class="text-muted text-[10px] uppercase">Best Phase</div>
                <div class="text-sm score-green">{PHASE_MAP[ms.best_phase.phase]?.name ?? `P${ms.best_phase.phase}`}</div>
                <div class="mono text-xs score-green">{formatScore(ms.best_phase.score)}</div>
              </div>
            {/if}
            {#if ms.worst_phase}
              <div>
                <div class="text-muted text-[10px] uppercase">Worst Phase</div>
                <div class="text-sm score-red">{PHASE_MAP[ms.worst_phase.phase]?.name ?? `P${ms.worst_phase.phase}`}</div>
                <div class="mono text-xs score-red">{formatScore(ms.worst_phase.score)}</div>
              </div>
            {/if}
          </div>
        </div>
      </GlassCard>
    {/each}

    <!-- Cost efficiency table -->
    <GlassCard padding="p-0">
      <div class="px-6 pt-6 pb-3">
        <h2 class="text-lg font-semibold text-primary">Cost Efficiency</h2>
      </div>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Model</th>
              <th>Overall Score</th>
              <th>Total Cost</th>
              <th>Cost per Score Point</th>
            </tr>
          </thead>
          <tbody>
            {#each [...d.model_scores].sort((a, b) => a.cost_per_point - b.cost_per_point) as ms}
              <tr>
                <td>
                  <a href="/model/{ms.model.id}" class="text-primary hover:text-accent transition-colors">
                    {ms.model.display_name}
                  </a>
                </td>
                <td><ScoreBadge score={ms.overall_score} size="sm" /></td>
                <td class="mono text-sm text-secondary">{formatCost(ms.total_cost)}</td>
                <td class="mono text-sm text-secondary">{formatCost(ms.cost_per_point)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>
  {/if}
</div>
