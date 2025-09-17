<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import PhaseNav from '$lib/components/PhaseNav.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { PHASES, formatScore, formatDuration, formatCost, scoreColor } from '$lib/constants';

  const categoryIcons: Record<string, string> = {
    ranking: '#', cost: '$', reliability: '!', speed: '>', capability: '*', comparison: '='
  };
  const severityStyles: Record<string, string> = {
    headline: 'text-accent font-semibold', notable: 'text-primary', detail: 'text-secondary'
  };
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let sortKey = $state<string>('rank');
  let sortDir = $state<'asc' | 'desc'>('asc');
  let providerFilter = $state<string>('all');
  let phaseFilter = $state<number | null>(null);
  let showPhaseColumns = $state(false);

  function toggleSort(key: string) {
    if (sortKey === key) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortKey = key;
      sortDir = key === 'rank' ? 'asc' : 'desc';
    }
  }

  const sortedLeaderboard = $derived.by(() => {
    let rows = [...data.leaderboard];

    if (providerFilter !== 'all') {
      rows = rows.filter(r => r.model.provider.toLowerCase() === providerFilter.toLowerCase());
    }

    if (phaseFilter !== null) {
      rows = rows.filter(r => r.phase_scores[phaseFilter!] != null);
    }

    rows.sort((a, b) => {
      let av: number, bv: number;
      switch (sortKey) {
        case 'rank': av = a.rank; bv = b.rank; break;
        case 'score': av = a.overall_score; bv = b.overall_score; break;
        case 'cost': av = a.avg_cost; bv = b.avg_cost; break;
        case 'duration': av = a.avg_duration; bv = b.avg_duration; break;
        case 'pass_rate': av = a.pass_rate; bv = b.pass_rate; break;
        default:
          if (sortKey.startsWith('phase_')) {
            const pid = parseInt(sortKey.replace('phase_', ''));
            av = a.phase_scores[pid] ?? -1;
            bv = b.phase_scores[pid] ?? -1;
          } else {
            av = a.rank; bv = b.rank;
          }
      }
      return sortDir === 'asc' ? av - bv : bv - av;
    });

    return rows;
  });

  function sortIcon(key: string): string {
    if (sortKey !== key) return '';
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  }
</script>

<svelte:head>
  <title>Leaderboard | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold text-primary">Leaderboard</h1>
      <p class="text-secondary text-sm mt-1">Overall model rankings across all benchmark phases</p>
    </div>
    <div class="flex items-center gap-3">
      <select
        bind:value={providerFilter}
        class="bg-[rgba(26,26,46,0.7)] border border-[rgba(0,212,170,0.15)] rounded-lg px-3 py-2 text-sm text-primary outline-none focus:border-[rgba(0,212,170,0.4)]"
      >
        <option value="all">All Providers</option>
        {#each data.providers as provider}
          <option value={provider}>{provider}</option>
        {/each}
      </select>
      <button
        class="px-3 py-2 text-xs rounded-lg border transition-all
          {showPhaseColumns
            ? 'bg-[rgba(0,212,170,0.15)] border-[rgba(0,212,170,0.4)] text-accent'
            : 'bg-transparent border-[rgba(0,212,170,0.1)] text-secondary hover:text-primary'}"
        onclick={() => { showPhaseColumns = !showPhaseColumns; }}
      >
        Phase Scores
      </button>
    </div>
  </div>

  <!-- Phase filter -->
  <PhaseNav selected={phaseFilter} onSelect={(p) => { phaseFilter = p; }} />

  {#if sortedLeaderboard.length === 0}
    <GlassCard>
      <EmptyState message="No benchmark results yet" />
    </GlassCard>
  {:else}
    <!-- Table -->
    <GlassCard padding="p-0">
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th class="sortable {sortKey === 'rank' ? 'sorted' : ''}" onclick={() => toggleSort('rank')}>
                #{sortIcon('rank')}
              </th>
              <th>Model</th>
              <th>Provider</th>
              <th class="sortable {sortKey === 'score' ? 'sorted' : ''}" onclick={() => toggleSort('score')}>
                Score{sortIcon('score')}
              </th>
              {#if showPhaseColumns}
                {#each PHASES as phase}
                  <th
                    class="sortable text-center {sortKey === `phase_${phase.id}` ? 'sorted' : ''}"
                    onclick={() => toggleSort(`phase_${phase.id}`)}
                    title={phase.description}
                  >
                    P{phase.id}{sortIcon(`phase_${phase.id}`)}
                  </th>
                {/each}
              {/if}
              <th class="sortable {sortKey === 'pass_rate' ? 'sorted' : ''}" onclick={() => toggleSort('pass_rate')}>
                Pass Rate{sortIcon('pass_rate')}
              </th>
              <th class="sortable {sortKey === 'cost' ? 'sorted' : ''}" onclick={() => toggleSort('cost')}>
                Avg Cost{sortIcon('cost')}
              </th>
              <th class="sortable {sortKey === 'duration' ? 'sorted' : ''}" onclick={() => toggleSort('duration')}>
                Avg Duration{sortIcon('duration')}
              </th>
            </tr>
          </thead>
          <tbody>
            {#each sortedLeaderboard as row}
              <tr>
                <td class="mono text-muted font-medium">{row.rank}</td>
                <td>
                  <a
                    href="/model/{row.model.id}"
                    class="text-primary hover:text-accent transition-colors font-medium"
                  >
                    {row.model.display_name}
                  </a>
                </td>
                <td><ProviderBadge provider={row.model.provider} size="sm" /></td>
                <td><ScoreBadge score={row.overall_score} /></td>
                {#if showPhaseColumns}
                  {#each PHASES as phase}
                    {@const ps = row.phase_scores[phase.id]}
                    <td class="text-center">
                      {#if ps != null}
                        <span class="mono text-xs score-{scoreColor(ps)}">{formatScore(ps)}</span>
                      {:else}
                        <span class="text-muted">--</span>
                      {/if}
                    </td>
                  {/each}
                {/if}
                <td class="mono text-sm">{formatScore(row.pass_rate)}</td>
                <td class="mono text-sm text-secondary">{formatCost(row.avg_cost)}</td>
                <td class="mono text-sm text-secondary">{formatDuration(row.avg_duration)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>
  {/if}

  <!-- Key Findings -->
  {#if data.insights && data.insights.length > 0}
    <GlassCard>
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-xl font-bold text-primary">Key Findings</h2>
          <a href="/findings" class="text-xs text-accent hover:text-accent-hover transition-colors">
            View all →
          </a>
        </div>
        <div class="space-y-2">
          {#each data.insights.slice(0, 10) as insight}
            <div class="flex items-start gap-3 py-2 px-3 rounded-lg bg-[rgba(26,26,46,0.4)] border border-[rgba(0,212,170,0.06)]">
              <span class="mono text-accent text-sm w-5 flex-shrink-0 mt-0.5 text-center">
                {categoryIcons[insight.category] || '?'}
              </span>
              <div class="flex-1 min-w-0">
                <p class="text-sm {severityStyles[insight.severity] || 'text-secondary'}">
                  {insight.message}
                </p>
                <span class="text-[10px] mono text-secondary/50 uppercase tracking-wider">{insight.category}</span>
              </div>
            </div>
          {/each}
        </div>
      </div>
    </GlassCard>
  {/if}
</div>
