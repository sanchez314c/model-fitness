<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ModelSelector from '$lib/components/ModelSelector.svelte';
  import LineChart from '$lib/components/LineChart.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { getProviderColor, CHART_COLORS } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const t = $derived(data.trends);

  let selectedModelIds = $state<string[]>([]);
  let dateRange = $state<{ start: string; end: string }>({ start: '', end: '' });

  // All unique dates for range
  const allDates = $derived.by(() => {
    const dates = new Set<string>();
    for (const r of t.runs_over_time) dates.add(r.date);
    for (const r of t.provider_trends) dates.add(r.date);
    return [...dates].sort();
  });

  const minDate = $derived(allDates[0] ?? '');
  const maxDate = $derived(allDates[allDates.length - 1] ?? '');

  // Filtered runs
  const filteredRuns = $derived.by(() => {
    let runs = t.runs_over_time;
    if (selectedModelIds.length > 0) {
      runs = runs.filter(r => selectedModelIds.includes(r.model_id));
    }
    if (dateRange.start) {
      runs = runs.filter(r => r.date >= dateRange.start);
    }
    if (dateRange.end) {
      runs = runs.filter(r => r.date <= dateRange.end);
    }
    return runs;
  });

  // Model line series
  const modelSeries = $derived.by(() => {
    const modelMap = new Map(t.models.map(m => [m.id, m]));
    const grouped = new Map<string, [string, number][]>();

    for (const r of filteredRuns) {
      if (!grouped.has(r.model_id)) grouped.set(r.model_id, []);
      grouped.get(r.model_id)!.push([r.date, r.avg_score]);
    }

    return [...grouped.entries()].map(([modelId, data]) => {
      const model = modelMap.get(modelId);
      return {
        name: model?.display_name ?? modelId,
        data: data.sort((a, b) => a[0].localeCompare(b[0])) as [string, number][],
        color: model ? getProviderColor(model.provider) : undefined
      };
    });
  });

  // Provider trend series
  const providerSeries = $derived.by(() => {
    let trends = t.provider_trends;
    if (dateRange.start) {
      trends = trends.filter(r => r.date >= dateRange.start);
    }
    if (dateRange.end) {
      trends = trends.filter(r => r.date <= dateRange.end);
    }

    const grouped = new Map<string, [string, number][]>();
    for (const r of trends) {
      if (!grouped.has(r.provider)) grouped.set(r.provider, []);
      grouped.get(r.provider)!.push([r.date, r.avg_score]);
    }

    return [...grouped.entries()].map(([provider, data]) => ({
      name: provider,
      data: data.sort((a, b) => a[0].localeCompare(b[0])) as [string, number][],
      color: getProviderColor(provider)
    }));
  });
</script>

<svelte:head>
  <title>Trends | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <div>
    <h1 class="text-2xl font-bold text-primary">Trends</h1>
    <p class="text-secondary text-sm mt-1">Track model performance over time</p>
  </div>

  {#if t.runs_over_time.length === 0}
    <GlassCard>
      <EmptyState message="No trend data available yet. Re-run benchmarks over time to see trends." />
    </GlassCard>
  {:else}
    <!-- Controls -->
    <GlassCard>
      <div class="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <ModelSelector
          models={t.models}
          selected={selectedModelIds}
          onSelect={(ids) => { selectedModelIds = ids; }}
          max={6}
        />
        <div class="flex gap-3 items-center">
          <label class="text-secondary text-sm">
            From:
            <input
              type="date"
              bind:value={dateRange.start}
              min={minDate}
              max={maxDate}
              class="ml-1 bg-[rgba(0,0,0,0.3)] border border-[rgba(0,212,170,0.15)] rounded-lg px-3 py-1.5 text-sm text-primary outline-none focus:border-[rgba(0,212,170,0.4)]"
            />
          </label>
          <label class="text-secondary text-sm">
            To:
            <input
              type="date"
              bind:value={dateRange.end}
              min={minDate}
              max={maxDate}
              class="ml-1 bg-[rgba(0,0,0,0.3)] border border-[rgba(0,212,170,0.15)] rounded-lg px-3 py-1.5 text-sm text-primary outline-none focus:border-[rgba(0,212,170,0.4)]"
            />
          </label>
        </div>
        {#if selectedModelIds.length > 0 || dateRange.start || dateRange.end}
          <button
            class="text-xs text-muted hover:text-error transition-colors"
            onclick={() => { selectedModelIds = []; dateRange = { start: '', end: '' }; }}
          >
            Reset filters
          </button>
        {/if}
      </div>
    </GlassCard>

    <!-- Model score over time -->
    <GlassCard>
      <h2 class="text-lg font-semibold text-primary mb-4">Model Score Over Time</h2>
      {#if modelSeries.length > 0}
        <LineChart series={modelSeries} xLabel="Date" yLabel="Avg Score" height="400px" />
      {:else}
        <EmptyState message="Select models or adjust date range to see trends" />
      {/if}
    </GlassCard>

    <!-- Provider trends -->
    {#if providerSeries.length > 0}
      <GlassCard>
        <h2 class="text-lg font-semibold text-primary mb-4">Provider Trends</h2>
        <LineChart series={providerSeries} xLabel="Date" yLabel="Avg Score" height="400px" />
      </GlassCard>
    {/if}
  {/if}
</div>
