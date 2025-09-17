<script lang="ts">
  import { scoreColor, formatScore } from '$lib/constants';

  interface Props {
    score: number | null | undefined;
    size?: 'sm' | 'md' | 'lg';
  }

  let { score, size = 'md' }: Props = $props();

  const color = $derived(scoreColor(score));
  const sizeClasses = $derived(
    size === 'sm' ? 'text-xs px-2 py-0.5' :
    size === 'lg' ? 'text-lg px-4 py-2' :
    'text-sm px-3 py-1'
  );
</script>

<span
  class="mono inline-block rounded-md font-semibold {sizeClasses}
    {color === 'green' ? 'score-green bg-score-green' : ''}
    {color === 'yellow' ? 'score-yellow bg-score-yellow' : ''}
    {color === 'red' ? 'score-red bg-score-red' : ''}"
>
  {formatScore(score)}
</span>
