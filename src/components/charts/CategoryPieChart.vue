<script setup lang="ts">
import * as echarts from 'echarts'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { CategorySummary } from '../../services/analytics/summary'
import { formatMoney } from '../../utils/money'

const props = defineProps<{
  data: CategorySummary[]
  palette?: string[]
}>()

const chartRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

function renderChart(): void {
  if (!chartRef.value) return
  chart ??= echarts.init(chartRef.value)
  chart.resize()
  const palette = props.palette?.length ? props.palette : []
  chart.setOption({
    tooltip: { trigger: 'item', valueFormatter: (value: number) => formatMoney(value) },
    legend: { bottom: 0, left: 'center', itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11, color: '#475569' } },
    series: [
      {
        name: '分类支出',
        type: 'pie',
        radius: ['50%', '70%'],
        center: ['50%', '42%'],
        avoidLabelOverlap: true,
        label: { show: false },
        labelLine: { show: false },
        data: props.data.map((item, index) => ({
          name: item.name,
          value: item.amount,
          itemStyle: { color: palette[index % palette.length] ?? item.color },
        })),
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
