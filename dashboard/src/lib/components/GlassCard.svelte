<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    class?: string;
    hoverable?: boolean;
    padding?: string;
    children?: Snippet;
  }

  let { class: className = '', hoverable = false, padding = 'p-3 sm:p-6', children }: Props = $props();
</script>

<div class="{hoverable ? 'glass-card-hover' : 'glass-card'} {padding} {className}">
  {#if children}
    {@render children()}
  {/if}
</div>
