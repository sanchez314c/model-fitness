<script lang="ts">
  import ChartContainer from './ChartContainer.svelte';
  import { PHASES, CHART_COLORS } from '$lib/constants';
  import type { EChartsOption } from 'echarts';

  interface RadarSeries {
    name: string;
    values: (number | null)[];
    color?: string;
  }

  interface Props {
    series: RadarSeries[];
    height?: string;
  }

  let { series, height = '400px' }: Props = $props();

  const options: EChartsOption = $derived({
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(26, 26, 46, 0.95)',
      borderColor: 'rgba(0, 212, 170, 0.3)',
      textStyle: { color: '#E8E8F0' }
    },
    legend: {
      bottom: 0,
      textStyle: { color: '#8888AA', fontSize: 12 },
      data: series.map(s => s.name)
    },
    radar: {
      shape: 'polygon',
      indicator: PHASES.map(p => ({
        name: p.name,
        max: 1
      })),
      center: ['50%', '48%'],
      radius: '65%',
      axisName: {
        color: '#8888AA',
        fontSize: 11
      },
      splitArea: {
        areaStyle: { color: ['rgba(0, 212, 170, 0.02)', 'rgba(0, 212, 170, 0.04)'] }
      },
      axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
      splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.1)' } }
    },
    series: [{
      type: 'radar',
      data: series.map((s, i) => ({
        name: s.name,
        value: s.values.map(v => v ?? 0),
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: {
          width: 2,
          color: s.color ?? CHART_COLORS[i % CHART_COLORS.length]
        },
        itemStyle: {
          color: s.color ?? CHART_COLORS[i % CHART_COLORS.length]
        },
        areaStyle: {
          color: (s.color ?? CHART_COLORS[i % CHART_COLORS.length]) + '20'
        }
      }))
    }]
  });
</script>

{#if series.length === 0}
  <div class="flex items-center justify-center text-secondary" style="height: {height}">
    No radar data available
  </div>
{:else}
  <ChartContainer {options} {height} />
{/if}
