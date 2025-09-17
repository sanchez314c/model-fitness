<script lang="ts">
  import ChartContainer from './ChartContainer.svelte';
  import type { EChartsOption } from 'echarts';

  interface BoxPlotData {
    name: string;
    values: number[];
  }

  interface Props {
    data: BoxPlotData[];
    height?: string;
    yLabel?: string;
  }

  let { data, height = '400px', yLabel = 'Score' }: Props = $props();

  function computeBoxPlot(values: number[]): [number, number, number, number, number] {
    if (values.length === 0) return [0, 0, 0, 0, 0];
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)] ?? 0;
    const q2 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
    const q3 = sorted[Math.floor(sorted.length * 0.75)] ?? 0;
    const min = sorted[0] ?? 0;
    const max = sorted[sorted.length - 1] ?? 0;
    return [min, q1, q2, q3, max];
  }

  const options: EChartsOption = $derived({
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(26, 26, 46, 0.95)',
      borderColor: 'rgba(0, 212, 170, 0.3)',
      textStyle: { color: '#E8E8F0' }
    },
    grid: {
      left: '3%',
      right: '4%',
      top: '5%',
      bottom: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: data.map(d => d.name),
      axisLabel: {
        color: '#8888AA',
        rotate: data.length > 6 ? 45 : 0,
        fontSize: 11
      },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } }
    },
    yAxis: {
      type: 'value',
      name: yLabel,
      nameTextStyle: { color: '#8888AA' },
      axisLabel: { color: '#8888AA' },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
      splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.05)' } }
    },
    series: [{
      type: 'boxplot',
      data: data.map(d => computeBoxPlot(d.values)),
      itemStyle: {
        color: 'rgba(0, 212, 170, 0.15)',
        borderColor: '#00D4AA',
        borderWidth: 2
      },
      emphasis: {
        itemStyle: {
          borderColor: '#00F5C8',
          borderWidth: 3
        }
      }
    }]
  });
</script>

{#if data.length === 0}
  <div class="flex items-center justify-center text-secondary" style="height: {height}">
    No distribution data available
  </div>
{:else}
  <ChartContainer {options} {height} />
{/if}
