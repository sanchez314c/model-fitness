<script lang="ts">
  import { PHASES } from '$lib/constants';

  interface Props {
    selected?: number | null;
    onSelect?: (phase: number | null) => void;
  }

  let { selected = null, onSelect }: Props = $props();
</script>

<div class="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0 -mx-1 px-1">
  <button
    class="px-3 py-1.5 text-xs rounded-lg transition-all border whitespace-nowrap shrink-0
      {selected === null
        ? 'bg-[rgba(0,212,170,0.15)] border-[rgba(0,212,170,0.4)] text-accent'
        : 'bg-transparent border-[rgba(0,212,170,0.1)] text-secondary hover:text-primary hover:border-[rgba(0,212,170,0.3)]'}"
    onclick={() => onSelect?.(null)}
  >
    All Phases
  </button>
  {#each PHASES as phase}
    <button
      class="px-3 py-1.5 text-xs rounded-lg transition-all border whitespace-nowrap shrink-0
        {selected === phase.id
          ? 'bg-[rgba(0,212,170,0.15)] border-[rgba(0,212,170,0.4)] text-accent'
          : 'bg-transparent border-[rgba(0,212,170,0.1)] text-secondary hover:text-primary hover:border-[rgba(0,212,170,0.3)]'}"
      onclick={() => onSelect?.(phase.id)}
      title={phase.description}
    >
      {phase.name}
    </button>
  {/each}
</div>
