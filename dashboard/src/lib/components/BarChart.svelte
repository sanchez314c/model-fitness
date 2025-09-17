<script lang="ts">
  import ChartContainer from './ChartContainer.svelte';
  import { CHART_COLORS } from '$lib/constants';
  import type { EChartsOption } from 'echarts';

  interface BarSeries {
    name: string;
    data: number[];
    color?: string;
  }

  interface Props {
    categories: string[];
    series: BarSeries[];
    horizontal?: boolean;
    stacked?: boolean;
    height?: string;
    valueFormatter?: (value: number) => string;
  }

  let {
    categories,
    series,
    horizontal = false,
    stacked = false,
    height = '400px',
    valueFormatter
  }: Props = $props();

  const options: EChartsOption = $derived({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(26, 26, 46, 0.95)',
      borderColor: 'rgba(0, 212, 170, 0.3)',
      textStyle: { color: '#E8E8F0' },
      valueFormatter: valueFormatter
    },
    legend: series.length > 1 ? {
      bottom: 0,
      textStyle: { color: '#8888AA', fontSize: 12 },
      data: series.map(s => s.name)
    } : undefined,
    grid: {
      left: horizontal ? '15%' : '3%',
      right: '4%',
      top: '8%',
      bottom: series.length > 1 ? '15%' : '8%',
      containLabel: true
    },
    xAxis: horizontal ? {
      type: 'value',
      axisLabel: { color: '#8888AA' },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
      splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.05)' } }
    } : {
      type: 'category',
      data: categories,
      axisLabel: {
        color: '#8888AA',
        rotate: categories.length > 8 ? 45 : 0,
        fontSize: 11
      },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } }
    },
    yAxis: horizontal ? {
      type: 'category',
      data: categories,
      axisLabel: { color: '#8888AA', fontSize: 11 },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } }
    } : {
      type: 'value',
      axisLabel: { color: '#8888AA' },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
      splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.05)' } }
    },
    series: series.map((s, i) => ({
      name: s.name,
      type: 'bar' as const,
      stack: stacked ? 'total' : undefined,
      data: s.data,
      barMaxWidth: 40,
      itemStyle: {
        color: s.color ?? CHART_COLORS[i % CHART_COLORS.length],
        borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]
      }
    }))
  });
</script>

{#if series.length === 0 || categories.length === 0}
  <div class="flex items-center justify-center text-secondary" style="height: {height}">
    No chart data available
  </div>
{:else}
  <ChartContainer {options} {height} />
{/if}
