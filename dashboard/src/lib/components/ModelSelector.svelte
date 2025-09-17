<script lang="ts">
  import type { Model } from '$lib/types';
  import { getProviderColor } from '$lib/constants';

  interface Props {
    models: Model[];
    selected: string[];
    onSelect: (ids: string[]) => void;
    max?: number;
  }

  let { models, selected, onSelect, max = 4 }: Props = $props();
  let open = $state(false);
  let search = $state('');

  const filtered = $derived(
    models.filter(m =>
      m.display_name.toLowerCase().includes(search.toLowerCase()) ||
      m.provider.toLowerCase().includes(search.toLowerCase())
    )
  );

  function toggle(id: string) {
    if (selected.includes(id)) {
      onSelect(selected.filter(s => s !== id));
    } else if (selected.length < max) {
      onSelect([...selected, id]);
    }
  }

  function handleClickOutside(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (!target.closest('.model-selector')) {
      open = false;
    }
  }
</script>

<svelte:window onclick={handleClickOutside} />

<div class="model-selector relative">
  <button
    class="glass-card px-4 py-2.5 text-sm cursor-pointer flex items-center gap-2 min-w-[200px]"
    onclick={() => { open = !open; }}
  >
    <span class="text-secondary">
      {selected.length === 0
        ? 'Select models...'
        : `${selected.length} model${selected.length > 1 ? 's' : ''} selected`}
    </span>
    <span class="ml-auto text-muted text-xs">{selected.length}/{max}</span>
  </button>

  {#if open}
    <div class="absolute top-full left-0 mt-2 w-80 glass-card p-2 z-50 max-h-80 overflow-y-auto">
      <input
        type="text"
        bind:value={search}
        placeholder="Search models..."
        class="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(0,212,170,0.15)] rounded-lg px-3 py-2 text-sm text-primary outline-none focus:border-[rgba(0,212,170,0.4)] mb-2"
      />
      {#each filtered as model}
        {@const isSelected = selected.includes(model.id)}
        {@const disabled = !isSelected && selected.length >= max}
        <button
          class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors
            {isSelected ? 'bg-[rgba(0,212,170,0.12)] text-primary' : disabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[rgba(0,212,170,0.05)] text-secondary'}"
          onclick={() => { if (!disabled) toggle(model.id); }}
        >
          <span
            class="w-2 h-2 rounded-full shrink-0"
            style="background-color: {getProviderColor(model.provider)}"
          ></span>
          <span class="truncate">{model.display_name}</span>
          <span class="text-muted text-xs ml-auto capitalize">{model.provider}</span>
          {#if isSelected}
            <span class="text-accent text-xs">&#10003;</span>
          {/if}
        </button>
      {/each}
      {#if filtered.length === 0}
        <p class="text-muted text-sm text-center py-4">No models found</p>
      {/if}
    </div>
  {/if}
</div>
