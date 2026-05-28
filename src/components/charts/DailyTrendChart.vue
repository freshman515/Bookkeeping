<script setup lang="ts">
import * as echarts from 'echarts'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DailySummary } from '../../services/analytics/summary'
import { formatDateLabel } from '../../utils/date'
import { formatMoney } from '../../utils/money'

type TrendPoint = DailySummary & {
  label?: string
}

const props = defineProps<{
  data: TrendPoint[]
  palette?: string[]
}>()

const chartRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

function renderChart(): void {
  if (!chartRef.value) return
  chart ??= echarts.init(chartRef.value)
  chart.resize()
  const palette = props.palette?.length ? props.palette : ['#18b982', '#2f6bff']
  const incomeColor = palette[1] ?? '#18b982'
  const expenseColor = palette[0] ?? '#2f6bff'
  chart.setOption({
    color: [incomeColor, expenseColor],
    grid: { left: 8, right: 12, top: 32, bottom: 18, containLabel: true },
    legend: {
      top: 4,
      left: 0,
      itemWidth: 9,
      itemHeight: 9,
      textStyle: { color: '#4f5b72', fontSize: 11, fontWeight: 700 },
    },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number) => formatMoney(value),
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.data.map((item) => item.label ?? formatDateLabel(item.date)),
      axisLine: { lineStyle: { color: '#cbd5e1' } },
      axisLabel: { color: '#64748b', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitNumber: 3,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        show: false,
        color: '#64748b',
        fontSize: 10,
        margin: 4,
        formatter: (value: number) => (value >= 1000 ? `${value / 1000}k` : `${value}`),
      },
      splitLine: { lineStyle: { color: '#e2e8f0' } },
    },
    series: [
      {
        name: '收入',
        type: 'line',
        smooth: true,
        symbolSize: 5,
        areaStyle: { opacity: 0.08 },
        data: props.data.map((item) => item.income),
      },
      {
        name: '支出',
        type: 'line',
        smooth: true,
        symbolSize: 5,
        areaStyle: { opacity: 0.06 },
        data: props.data.map((item) => item.expense),
      },
    ],
  })
}

function resizeChart(): void {
  chart?.resize()
}

onMounted(() => {
  nextTick(renderChart)
  if (chartRef.value) {
    resizeObserver = new ResizeObserver(() => {
      resizeChart()
    })
    resizeObserver.observe(chartRef.value)
  }
  window.addEventListener('resize', resizeChart)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart)
  resizeObserver?.disconnect()
  chart?.dispose()
})

watch(() => [props.data, props.palette], renderChart, { deep: true })
</script>

<template>
  <div ref="chartRef" class="chart" />
</template>

<style scoped>
.chart {
  width: 100%;
  height: 320px;
}
</style>
