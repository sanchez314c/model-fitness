<script lang="ts">
  import ChartContainer from './ChartContainer.svelte';
  import { CHART_COLORS } from '$lib/constants';
  import type { EChartsOption } from 'echarts';

  interface ScatterPoint {
    x: number;
    y: number;
    name: string;
    group?: string;
    color?: string;
  }

  interface ScatterLine {
    data: [number, number][];
    name: string;
    color?: string;
  }

  interface Props {
    points: ScatterPoint[];
    xLabel?: string;
    yLabel?: string;
    lines?: ScatterLine[];
    height?: string;
    xFormatter?: (value: number) => string;
    yFormatter?: (value: number) => string;
  }

  let {
    points,
    xLabel = '',
    yLabel = '',
    lines = [],
    height = '400px',
    xFormatter,
    yFormatter
  }: Props = $props();

  const options: EChartsOption = $derived.by(() => {
    const groups = new Map<string, ScatterPoint[]>();
    for (const p of points) {
      const g = p.group ?? 'default';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(p);
    }

    const groupNames = [...groups.keys()];
    const scatterSeries = groupNames.map((gName, i) => ({
      name: gName,
      type: 'scatter' as const,
      data: groups.get(gName)!.map(p => ({
        value: [p.x, p.y],
        name: p.name
      })),
      symbolSize: 14,
      itemStyle: {
        color: groups.get(gName)![0]?.color ?? CHART_COLORS[i % CHART_COLORS.length],
        borderColor: 'rgba(0, 0, 0, 0.3)',
        borderWidth: 1
      },
      emphasis: {
        symbolSize: 20,
        itemStyle: { borderWidth: 2, borderColor: '#fff' }
      }
    }));

    const lineSeries = lines.map(l => ({
      name: l.name,
      type: 'line' as const,
      data: l.data,
      smooth: true,
      lineStyle: {
        color: l.color ?? '#00D4AA',
        width: 2,
        type: 'dashed' as const
      },
      symbol: 'none',
      z: 1
    }));

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(26, 26, 46, 0.95)',
        borderColor: 'rgba(0, 212, 170, 0.3)',
        textStyle: { color: '#E8E8F0' },
        formatter: (params: any) => {
          const v = params.value || params.data?.value;
          if (!v) return '';
          const xVal = xFormatter ? xFormatter(v[0]) : v[0];
          const yVal = yFormatter ? yFormatter(v[1]) : v[1];
          return `<strong>${params.name || params.seriesName}</strong><br/>${xLabel}: ${xVal}<br/>${yLabel}: ${yVal}`;
        }
      },
      legend: groupNames.length > 1 ? {
        bottom: 0,
        textStyle: { color: '#8888AA', fontSize: 12 }
      } : undefined,
      grid: {
        left: '8%',
        right: '8%',
        top: '8%',
        bottom: groupNames.length > 1 ? '15%' : '10%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: xLabel,
        nameLocation: 'middle',
        nameGap: 35,
        nameTextStyle: { color: '#8888AA' },
        axisLabel: { color: '#8888AA', formatter: xFormatter },
        axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
        splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.05)' } }
      },
      yAxis: {
        type: 'value',
        name: yLabel,
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: { color: '#8888AA' },
        axisLabel: { color: '#8888AA', formatter: yFormatter },
        axisLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.15)' } },
        splitLine: { lineStyle: { color: 'rgba(0, 212, 170, 0.05)' } }
      },
      series: [...scatterSeries, ...lineSeries]
    } satisfies EChartsOption;
  });
</script>

{#if points.length === 0}
  <div class="flex items-center justify-center text-secondary" style="height: {height}">
    No scatter data available
  </div>
{:else}
  <ChartContainer {options} {height} />
{/if}
