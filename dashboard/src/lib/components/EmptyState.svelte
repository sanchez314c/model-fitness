<script lang="ts">
  interface Props {
    message?: string;
    icon?: string;
  }

  let { message = 'No data available yet', icon = '' }: Props = $props();
</script>

<div class="flex flex-col items-center justify-center py-20 text-center">
  {#if icon}
    <span class="text-4xl mb-4 opacity-40">{icon}</span>
  {/if}
  <p class="text-secondary text-lg">{message}</p>
  <p class="text-muted text-sm mt-2">Run some benchmarks to see results here.</p>
</div>
