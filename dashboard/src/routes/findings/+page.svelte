<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let categoryFilter = $state<string>('all');

  const categories = $derived(() => {
    const cats = new Set(data.insights.map((i: any) => i.category));
    return ['all', ...Array.from(cats).sort()];
  });

  const filtered = $derived(() => {
    if (categoryFilter === 'all') return data.insights;
    return data.insights.filter((i: any) => i.category === categoryFilter);
  });

  // Group by date
  const grouped = $derived(() => {
    const groups: Record<string, any[]> = {};
    for (const ins of filtered()) {
      const date = ins.created_at?.split('T')[0] || 'Unknown';
      if (!groups[date]) groups[date] = [];
      groups[date].push(ins);
    }
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  });

  const categoryIcons: Record<string, string> = {
    ranking: '#',
    cost: '$',
    reliability: '!',
    speed: '>',
    capability: '*',
    comparison: '=',
  };

  const severityStyles: Record<string, string> = {
    headline: 'text-accent font-semibold',
    notable: 'text-primary',
    detail: 'text-secondary',
  };
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-2xl font-bold text-primary">Key Findings</h1>
      <p class="text-secondary text-sm mt-1">
        Automated analysis of benchmark results. New findings are added as models complete testing.
        {data.insights.length} observations across {categories().length - 1} categories.
      </p>
    </div>
    <select
      bind:value={categoryFilter}
      class="bg-[rgba(26,26,46,0.7)] border border-[rgba(0,212,170,0.15)] rounded-lg px-3 py-2 text-sm text-primary outline-none focus:border-[rgba(0,212,170,0.4)]"
    >
      {#each categories() as cat}
        <option value={cat}>{cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
      {/each}
    </select>
  </div>

  <!-- Summary cards -->
  <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
    {#each ['ranking', 'cost', 'reliability', 'speed', 'capability', 'comparison'] as cat}
      {@const count = data.insights.filter((i: any) => i.category === cat).length}
      <button
        class="text-left p-3 rounded-lg border transition-all {categoryFilter === cat
          ? 'bg-[rgba(0,212,170,0.1)] border-[rgba(0,212,170,0.4)]'
          : 'bg-[rgba(26,26,46,0.4)] border-[rgba(0,212,170,0.08)] hover:border-[rgba(0,212,170,0.2)]'}"
        onclick={() => { categoryFilter = categoryFilter === cat ? 'all' : cat; }}
      >
        <div class="text-lg font-mono font-bold text-accent">{count}</div>
        <div class="text-xs text-secondary capitalize">{cat}</div>
      </button>
    {/each}
  </div>

  <!-- Timeline -->
  {#each grouped() as [date, insights]}
    <div>
      <div class="text-xs text-secondary font-mono mb-2 border-b border-[rgba(0,212,170,0.1)] pb-1">
        {date}
      </div>
      <div class="space-y-2">
        {#each insights as insight}
          <GlassCard padding="sm" class="!py-2.5 !px-4">
            <div class="flex items-start gap-3">
              <span class="font-mono text-accent text-sm w-5 flex-shrink-0 mt-0.5 text-center">
                {categoryIcons[insight.category] || '?'}
              </span>
              <div class="flex-1 min-w-0">
                <p class="text-sm {severityStyles[insight.severity] || 'text-secondary'}">
                  {insight.message}
                </p>
                <div class="flex items-center gap-3 mt-1">
                  <span class="text-[10px] font-mono text-secondary/50 uppercase tracking-wider">
                    {insight.category}
                  </span>
                  {#if insight.severity === 'headline'}
                    <span class="text-[10px] font-mono text-accent/50 uppercase tracking-wider">
                      headline
                    </span>
                  {/if}
                </div>
              </div>
            </div>
          </GlassCard>
        {/each}
      </div>
    </div>
  {/each}

  {#if data.insights.length === 0}
    <GlassCard>
      <div class="text-center py-12">
        <div class="text-4xl mb-3 opacity-30">?</div>
        <p class="text-secondary">No findings yet. Insights appear as models complete testing.</p>
      </div>
    </GlassCard>
  {/if}
</div>
