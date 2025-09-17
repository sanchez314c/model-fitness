<script lang="ts">
  import ChartContainer from './ChartContainer.svelte';
  import { CHART_COLORS } from '$lib/constants';
  import type { EChartsOption } from 'echarts';

  interface LineSeries {
    name: string;
    data: [string, number][];
    color?: string;
  }

  interface Props {
    series: LineSeries[];
    xLabel?: string;
    yLabel?: string;
    height?: string;
  }

  let { series, xLabel = '', yLabel = '', height = '400px' }: Props = $props();

  const options: EChartsOption = $derived({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(26, 26, 46, 0.95)',
      borderColor: 'rgba(0, 212, 170, 0.3)',
      textStyle: { color: '#E8E8F0' }
    },
    legend: series.length > 1 ? {
      bottom: 0,
      textStyle: { color: '#8888AA', fontSize: 12 },
      data: series.map(s => s.name),
      type: 'scroll'
    } : undefined,
    grid: {
      left: '3%',
      right: '4%',
      top: '8%',
      bottom: series.length > 1 ? '15%' : '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      name: xLabel,
      nameLocation: 'middle',
      nameGap: 35,
      nameTextStyle: { color: '#8888AA' },
      data: [...new Set(series.flatMap(s => s.data.map(d => d[0])))].sort(),
      axisLabel: { color: '#8888AA', fontSize: 11 },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } }
    },
    yAxis: {
      type: 'value',
      name: yLabel,
      nameTextStyle: { color: '#8888AA' },
      axisLabel: { color: '#8888AA' },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
      splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.05)' } },
      min: 0,
      max: 1
    },
    series: series.map((s, i) => ({
      name: s.name,
      type: 'line' as const,
      data: s.data.map(d => d[1]),
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        width: 2,
        color: s.color ?? CHART_COLORS[i % CHART_COLORS.length]
      },
      itemStyle: {
        color: s.color ?? CHART_COLORS[i % CHART_COLORS.length]
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: (s.color ?? CHART_COLORS[i % CHART_COLORS.length]) + '30' },
            { offset: 1, color: (s.color ?? CHART_COLORS[i % CHART_COLORS.length]) + '00' }
          ]
        }
      }
    }))
  });
</script>

{#if series.length === 0}
  <div class="flex items-center justify-center text-secondary" style="height: {height}">
    No trend data available
  </div>
{:else}
  <ChartContainer {options} {height} />
{/if}
