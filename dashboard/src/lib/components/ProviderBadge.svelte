<script lang="ts">
  import { getProviderColor } from '$lib/constants';

  interface Props {
    provider: string;
    size?: 'sm' | 'md';
  }

  let { provider, size = 'md' }: Props = $props();

  const color = $derived(getProviderColor(provider));
  const dotSize = $derived(size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5');
  const textSize = $derived(size === 'sm' ? 'text-xs' : 'text-sm');
</script>

<span class="inline-flex items-center gap-1.5 {textSize}">
  <span
    class="inline-block rounded-full {dotSize} shrink-0"
    style="background-color: {color}"
  ></span>
  <span class="capitalize" style="color: {color}">{provider}</span>
</span>
