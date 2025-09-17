<script lang="ts">
  import { onMount } from 'svelte';
  import * as echarts from 'echarts';

  interface Props {
    options: echarts.EChartsOption;
    height?: string;
    class?: string;
  }

  let { options, height = '400px', class: className = '' }: Props = $props();

  let container: HTMLDivElement;
  let chart: echarts.ECharts | null = null;

  onMount(() => {
    chart = echarts.init(container, undefined, { renderer: 'canvas' });
    chart.setOption(options);

    const resizeObserver = new ResizeObserver(() => {
      chart?.resize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart?.dispose();
    };
  });

  $effect(() => {
    if (chart && options) {
      chart.setOption(options, true);
    }
  });
</script>

<div bind:this={container} class="{className}" style="height: {height}; width: 100%;"></div>
