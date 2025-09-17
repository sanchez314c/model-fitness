<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import { formatDuration, formatCost, getProviderColor } from '$lib/constants';
  import { invalidateAll } from '$app/navigation';
  import { onMount } from 'svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let autoRefresh = $state(true);
  let refreshInterval: ReturnType<typeof setInterval>;
  let activeTab = $state(0);
  let logContainerEl = $state<HTMLPreElement | null>(null);

  // Auto-scroll to bottom when tab or data changes
  $effect(() => {
    // Touch reactive deps so the effect re-runs
    void data.logs;
    void activeTab;
    if (logContainerEl) {
      requestAnimationFrame(() => {
        if (logContainerEl) {
          logContainerEl.scrollTop = logContainerEl.scrollHeight;
        }
      });
    }
  });

  onMount(() => {
    refreshInterval = setInterval(() => {
      if (autoRefresh) invalidateAll();
    }, 10000);

    return () => clearInterval(refreshInterval);
  });

  function classifyLine(line: string): string {
    if (/\[PASS\]|status=pass|score=1\.00/i.test(line)) return 'log-pass';
    if (/\[FAIL\]|\[ERR\]|ERROR|status=fail|Traceback|Exception/i.test(line)) return 'log-fail';
    if (/\[TIME\]|timeout|WARNING|WARN/i.test(line)) return 'log-warn';
    if (/Running:|runner\.harness:|Single-turn|Multi-turn/i.test(line)) return 'log-running';
    return 'log-dim';
  }

  function shortFilename(f: string): string {
    return f.replace('fitness-', '').replace('.log', '');
  }

  function timeAgo(dateStr: string | null | undefined): string {
    if (!dateStr) return '--';
    const d = new Date(dateStr + 'Z');
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  }

  const currentLog = $derived(data.logs[activeTab] ?? null);
</script>

<svelte:head>
  <title>Dev Console | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-lg bg-[rgba(0,212,170,0.12)] flex items-center justify-center">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="3" width="16" height="14" rx="2" stroke="#00D4AA" stroke-width="1.3"/>
          <path d="M5 8l3 2.5L5 13" stroke="#00D4AA" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M10 13h5" stroke="#00D4AA" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      </div>
      <div>
        <h1 class="text-2xl font-bold text-primary">Dev Console</h1>
        <p class="text-secondary text-sm mt-0.5">Live test runner output and recent results</p>
      </div>
    </div>
    <div class="flex items-center gap-3">
      {#if data.activeModels.length > 0}
        <span class="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-[rgba(0,212,170,0.12)] text-accent border border-[rgba(0,212,170,0.25)]">
          <span class="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
          {data.activeModels.length} Active
        </span>
      {/if}
      <button
        class="flex items-center gap-2 px-3 py-2 text-xs rounded-lg border transition-all
          {autoRefresh
            ? 'bg-[rgba(0,212,170,0.15)] border-[rgba(0,212,170,0.4)] text-accent'
            : 'bg-transparent border-[rgba(0,212,170,0.1)] text-secondary hover:text-primary'}"
        onclick={() => { autoRefresh = !autoRefresh; }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" class="{autoRefresh ? 'animate-spin-slow' : ''}">
          <path d="M11.5 2.5A6 6 0 103.17 11.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M11.5 5.5V2.5h-3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        {autoRefresh ? 'Auto' : 'Paused'}
      </button>
      <button
        class="px-3 py-2 text-xs rounded-lg border border-[rgba(0,212,170,0.1)] text-secondary hover:text-primary hover:border-[rgba(0,212,170,0.3)] transition-all"
        onclick={() => invalidateAll()}
      >
        Refresh Now
      </button>
    </div>
  </div>

  <!-- Active Models -->
  {#if data.activeModels.length > 0}
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      {#each data.activeModels as model (model.model_id)}
        {@const completed = data.progressMap[model.model_id] ?? 0}
        {@const progress = data.totalTasks > 0 ? (completed / data.totalTasks) * 100 : 0}
        <GlassCard padding="p-4">
          <div class="flex items-center justify-between mb-2">
            <a href="/model/{model.model_id}" class="text-sm font-medium text-primary hover:text-accent transition-colors truncate">
              {model.display_name}
            </a>
            <ProviderBadge provider={model.provider} size="sm" />
          </div>
          <div class="flex items-center gap-2 mb-2">
            <div class="flex-1 h-1.5 rounded-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500"
                style="width: {progress}%; background: {getProviderColor(model.provider)}"
              ></div>
            </div>
            <span class="mono text-[11px] text-muted shrink-0">{completed}/{data.totalTasks}</span>
          </div>
          <div class="flex items-center justify-between text-[11px] text-muted">
            <span>{model.run_count} runs recent</span>
            <span>{timeAgo(model.last_run)}</span>
          </div>
        </GlassCard>
      {/each}
    </div>
  {/if}

  <!-- Live Log Viewer -->
  <GlassCard padding="p-0">
    {#if data.logs.length === 0}
      <div class="p-8 text-center">
        <div class="text-muted text-sm">No fitness log files found in /tmp</div>
        <div class="text-muted text-xs mt-1">Logs appear at /tmp/fitness-*.log when tests run</div>
      </div>
    {:else}
      <!-- Tabs -->
      <div class="flex items-center border-b border-[rgba(0,212,170,0.1)] overflow-x-auto">
        {#each data.logs as log, i}
          <button
            class="flex items-center gap-2 px-4 py-3 text-sm whitespace-nowrap border-b-2 transition-all
              {activeTab === i
                ? 'border-accent text-accent bg-[rgba(0,212,170,0.05)]'
                : 'border-transparent text-secondary hover:text-primary hover:bg-[rgba(255,255,255,0.02)]'}"
            onclick={() => { activeTab = i; }}
          >
            <span class="mono">{shortFilename(log.filename)}</span>
            <span class="text-[10px] px-1.5 py-0.5 rounded-full bg-[rgba(255,255,255,0.06)] {activeTab === i ? 'text-accent' : 'text-muted'}">
              {log.lines.length}
            </span>
          </button>
        {/each}
      </div>

      <!-- Terminal output -->
      <pre
        bind:this={logContainerEl}
        class="log-terminal overflow-auto p-4 mono text-[12px] leading-[1.65]"
        style="max-height: 480px; background: #0D0D14;"
      >{#each currentLog?.lines ?? [] as line}<span class={classifyLine(line)}>{line}</span>
{/each}</pre>
    {/if}
  </GlassCard>

  <!-- Recent Results Feed -->
  <GlassCard padding="p-0">
    <div class="px-5 py-4 border-b border-[rgba(0,212,170,0.1)]">
      <h2 class="text-sm font-semibold text-primary">Recent Results</h2>
      <p class="text-muted text-xs mt-0.5">Last 20 completed task runs</p>
    </div>
    {#if data.recentRuns.length === 0}
      <div class="p-6 text-center text-muted text-sm">No completed runs yet</div>
    {:else}
      <div class="divide-y divide-[rgba(255,255,255,0.03)] max-h-[480px] overflow-y-auto">
        {#each data.recentRuns as run (run.id)}
          <a
            href="/run/{run.id}"
            class="flex items-center gap-4 px-5 py-3 hover:bg-[rgba(0,212,170,0.03)] transition-colors group"
          >
            <!-- Status dot -->
            <span class="w-2 h-2 rounded-full shrink-0 {run.status === 'pass' ? 'bg-[#00D4AA]' : run.status === 'fail' ? 'bg-[#FF6B6B]' : 'bg-[#FFB347]'}"></span>

            <!-- Model + Task -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-sm font-medium text-primary group-hover:text-accent transition-colors truncate">{run.display_name}</span>
                <ProviderBadge provider={run.provider} size="sm" />
              </div>
              <div class="text-xs text-muted truncate mt-0.5">{run.task_name}</div>
            </div>

            <!-- Score -->
            <div class="shrink-0">
              <ScoreBadge score={run.score} size="sm" />
            </div>

            <!-- Duration + Cost -->
            <div class="text-right shrink-0 hidden sm:block">
              <div class="mono text-xs text-secondary">{formatDuration(run.duration_ms)}</div>
              <div class="mono text-[11px] text-muted">{formatCost(run.cost_usd)}</div>
            </div>

            <!-- Time -->
            <div class="text-[11px] text-muted shrink-0 w-16 text-right hidden md:block">
              {timeAgo(run.completed_at)}
            </div>
          </a>
        {/each}
      </div>
    {/if}
  </GlassCard>
</div>

<style>
  .log-terminal {
    font-family: 'JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Fira Code', ui-monospace, monospace;
  }

  .log-terminal :global(.log-pass) {
    color: #00D4AA;
  }

  .log-terminal :global(.log-fail) {
    color: #FF6B6B;
  }

  .log-terminal :global(.log-warn) {
    color: #FFB347;
  }

  .log-terminal :global(.log-running) {
    color: #4ECDC4;
  }

  .log-terminal :global(.log-dim) {
    color: #555577;
  }

  @keyframes spin-slow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  :global(.animate-spin-slow) {
    animation: spin-slow 2s linear infinite;
  }

  :global(.animate-pulse) {
    animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }
</style>
