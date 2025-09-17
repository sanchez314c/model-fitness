<script lang="ts">
  import GlassCard from '$lib/components/GlassCard.svelte';
  import ScoreBadge from '$lib/components/ScoreBadge.svelte';
  import ProviderBadge from '$lib/components/ProviderBadge.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatScore, formatDuration, formatCost } from '$lib/constants';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let expandedTurns = $state<Set<number>>(new Set());

  function toggleTurn(idx: number) {
    const next = new Set(expandedTurns);
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    expandedTurns = next;
  }

  function expandAll() {
    expandedTurns = new Set(data.transcript.map((_, i) => i));
  }

  function collapseAll() {
    expandedTurns = new Set();
  }

  const totalTranscriptCost = $derived(
    data.transcript.reduce((sum, t) => sum + (t.cost_usd ?? 0), 0)
  );

  const totalTranscriptDuration = $derived(
    data.transcript.reduce((sum, t) => sum + (t.duration_ms ?? 0), 0)
  );
</script>

<svelte:head>
  <title>Run: {data.run.display_name} on {data.run.task_name} | Model Fitness</title>
</svelte:head>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <div class="text-sm text-muted">
    <a href="/" class="hover:text-accent transition-colors">Leaderboard</a>
    <span class="mx-2">/</span>
    {#if data.phaseInfo}
      <a href="/phase/{data.run.task_phase}" class="hover:text-accent transition-colors">
        {data.phaseInfo.icon} Phase {data.run.task_phase}
      </a>
      <span class="mx-2">/</span>
    {/if}
    <a href="/task/{data.run.task_id}" class="hover:text-accent transition-colors">
      {data.run.task_name}
    </a>
    <span class="mx-2">/</span>
    <span class="text-primary">Run</span>
  </div>

  <!-- Header -->
  <GlassCard>
    <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-primary">
          <a href="/model/{data.run.model_id}" class="hover:text-accent transition-colors">
            {data.run.display_name}
          </a>
        </h1>
        <div class="flex items-center gap-3 mt-2">
          <ProviderBadge provider={data.run.provider} size="sm" />
          <span class="text-muted">on</span>
          <a href="/task/{data.run.task_id}" class="text-secondary hover:text-accent transition-colors text-sm">
            {data.run.task_name}
          </a>
        </div>
      </div>
      <div class="flex flex-wrap gap-4">
        <div class="text-center min-w-[60px]">
          <div class="text-muted text-xs uppercase mb-1">Score</div>
          <ScoreBadge score={data.run.score} size="md" />
        </div>
        <div class="text-center min-w-[60px]">
          <div class="text-muted text-xs uppercase mb-1">Status</div>
          {#if data.run.status === 'pass'}
            <span class="text-sm score-green font-semibold">PASS</span>
          {:else if data.run.status === 'fail'}
            <span class="text-sm score-red font-semibold">FAIL</span>
          {:else if data.run.status === 'error'}
            <span class="text-sm score-red font-semibold">ERROR</span>
          {:else if data.run.status === 'timeout'}
            <span class="text-sm score-yellow font-semibold">TIMEOUT</span>
          {:else}
            <span class="text-sm text-muted uppercase">{data.run.status}</span>
          {/if}
        </div>
        <div class="text-center min-w-[60px]">
          <div class="text-muted text-xs uppercase mb-1">Duration</div>
          <div class="mono text-sm text-secondary">{formatDuration(data.run.duration_ms)}</div>
        </div>
        <div class="text-center min-w-[60px]">
          <div class="text-muted text-xs uppercase mb-1">Cost</div>
          <div class="mono text-sm text-secondary">{formatCost(data.run.cost_usd)}</div>
        </div>
        <div class="text-center min-w-[60px]">
          <div class="text-muted text-xs uppercase mb-1">Turns</div>
          <div class="mono text-sm text-secondary">{data.run.num_turns ?? (data.transcript.length > 0 ? data.transcript.length : '--')}</div>
        </div>
        {#if data.run.quality_score != null}
          <div class="text-center min-w-[60px]">
            <div class="text-muted text-xs uppercase mb-1">Quality</div>
            <div class="mono text-sm text-secondary">{formatScore(data.run.quality_score)}</div>
          </div>
        {/if}
        {#if data.run.efficiency_score != null}
          <div class="text-center min-w-[60px]">
            <div class="text-muted text-xs uppercase mb-1">Efficiency</div>
            <div class="mono text-sm text-secondary">{(data.run.efficiency_score).toFixed(2)}</div>
          </div>
        {/if}
        {#if data.run.loop_count != null && data.run.loop_count > 0}
          <div class="text-center min-w-[60px]">
            <div class="text-muted text-xs uppercase mb-1">Loops</div>
            <div class="mono text-sm text-secondary">{data.run.loop_count}</div>
          </div>
        {/if}
        {#if data.run.tool_call_count != null && data.run.tool_call_count > 0}
          <div class="text-center min-w-[60px]">
            <div class="text-muted text-xs uppercase mb-1">Tool Calls</div>
            <div class="mono text-sm text-secondary">{data.run.tool_call_count}</div>
          </div>
        {/if}
      </div>
    </div>

    {#if data.run.error_message}
      <div class="mt-4 p-3 rounded-lg bg-[rgba(255,107,107,0.08)] border border-[rgba(255,107,107,0.2)]">
        <span class="text-xs text-muted uppercase tracking-wider">Error</span>
        <p class="text-sm text-[#FF6B6B] mono mt-1">{data.run.error_message}</p>
      </div>
    {/if}
  </GlassCard>

  <!-- Transcript -->
  {#if data.transcriptError}
    <GlassCard>
      <EmptyState message={data.transcriptError} />
    </GlassCard>
  {:else if data.transcript.length === 0}
    <GlassCard>
      <EmptyState message="Transcript is empty" />
    </GlassCard>
  {:else}
    <div class="flex items-center justify-between mb-2">
      <h2 class="text-lg font-semibold text-primary">
        Transcript ({data.transcript.length} {data.transcript.length === 1 ? 'turn' : 'turns'})
      </h2>
      <div class="flex gap-2">
        <button
          onclick={expandAll}
          class="text-xs px-3 py-1.5 rounded-md bg-[rgba(0,212,170,0.08)] text-accent
                 hover:bg-[rgba(0,212,170,0.15)] transition-colors"
        >
          Expand All
        </button>
        <button
          onclick={collapseAll}
          class="text-xs px-3 py-1.5 rounded-md bg-[rgba(0,212,170,0.08)] text-secondary
                 hover:bg-[rgba(0,212,170,0.15)] transition-colors"
        >
          Collapse All
        </button>
      </div>
    </div>

    <!-- Transcript summary bar -->
    <div class="glass-card p-3 flex flex-wrap gap-6 text-xs mb-4">
      <span class="text-muted">Total Duration: <span class="mono text-secondary">{formatDuration(totalTranscriptDuration)}</span></span>
      <span class="text-muted">Total Cost: <span class="mono text-secondary">{formatCost(totalTranscriptCost)}</span></span>
      <span class="text-muted">Tokens In: <span class="mono text-secondary">{data.transcript.reduce((s, t) => s + (t.tokens_in ?? 0), 0).toLocaleString()}</span></span>
      <span class="text-muted">Tokens Out: <span class="mono text-secondary">{data.transcript.reduce((s, t) => s + (t.tokens_out ?? 0), 0).toLocaleString()}</span></span>
    </div>

    <div class="space-y-3">
      {#each data.transcript as turn, i}
        <div class="glass-card overflow-hidden">
          <!-- Turn header (always visible, clickable) -->
          <button
            onclick={() => toggleTurn(i)}
            class="w-full flex items-center justify-between p-4 text-left hover:bg-[rgba(0,212,170,0.03)] transition-colors"
          >
            <div class="flex items-center gap-3">
              <span class="mono text-xs text-muted w-6 text-right shrink-0">#{turn.turn_index}</span>
              <span class="text-accent text-xs font-medium uppercase">Prompt</span>
              <span class="text-secondary text-sm truncate max-w-[500px]">
                {turn.prompt.length > 100 ? turn.prompt.slice(0, 100) + '...' : turn.prompt}
              </span>
            </div>
            <div class="flex items-center gap-4 shrink-0">
              <span class="mono text-xs text-muted">{formatDuration(turn.duration_ms)}</span>
              <span class="mono text-xs text-muted">{formatCost(turn.cost_usd)}</span>
              <svg
                width="12" height="12" viewBox="0 0 12 12" fill="none"
                class="text-muted transition-transform {expandedTurns.has(i) ? 'rotate-90' : ''}"
              >
                <path d="M4 2l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </div>
          </button>

          <!-- Expanded content -->
          {#if expandedTurns.has(i)}
            <div class="border-t border-[rgba(0,212,170,0.08)]">
              <!-- Prompt section -->
              <div class="p-4 bg-[rgba(0,212,170,0.02)]">
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-accent text-xs font-medium uppercase tracking-wider">Prompt</span>
                </div>
                <div class="bg-[rgba(0,0,0,0.3)] rounded-lg p-4 border border-[rgba(0,212,170,0.06)]">
                  <pre class="text-secondary text-sm whitespace-pre-wrap mono leading-relaxed">{turn.prompt}</pre>
                </div>
              </div>

              <!-- Response section -->
              <div class="p-4">
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-[#6C5CE7] text-xs font-medium uppercase tracking-wider">Response</span>
                  {#if turn.error}
                    <span class="text-xs px-2 py-0.5 rounded bg-[rgba(255,107,107,0.15)] text-[#FF6B6B]">Error</span>
                  {/if}
                </div>
                <div class="bg-[rgba(0,0,0,0.2)] rounded-lg p-4 border border-[rgba(108,92,231,0.1)]">
                  {#if turn.error}
                    <pre class="text-[#FF6B6B] text-sm whitespace-pre-wrap mono leading-relaxed">{turn.error}</pre>
                  {:else}
                    <pre class="text-secondary text-sm whitespace-pre-wrap mono leading-relaxed">{turn.response_text}</pre>
                  {/if}
                </div>
              </div>

              <!-- Turn metadata -->
              <div class="px-4 pb-3 flex flex-wrap gap-4 text-[10px] text-muted">
                <span>Duration: <span class="mono text-secondary">{formatDuration(turn.duration_ms)}</span></span>
                <span>Cost: <span class="mono text-secondary">{formatCost(turn.cost_usd)}</span></span>
                {#if turn.tokens_in > 0}
                  <span>Tokens In: <span class="mono text-secondary">{turn.tokens_in.toLocaleString()}</span></span>
                {/if}
                {#if turn.tokens_out > 0}
                  <span>Tokens Out: <span class="mono text-secondary">{turn.tokens_out.toLocaleString()}</span></span>
                {/if}
                {#if turn.tool_calls && turn.tool_calls.length > 0}
                  <span>Tool Calls: <span class="mono text-secondary">{turn.tool_calls.length}</span></span>
                {/if}
              </div>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>
