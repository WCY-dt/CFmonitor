<script setup lang="ts">
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend
)

const props = defineProps<{
  data: Array<{
    [key: string]: string | number
  }>
  labelKey: string
}>()

const colors = [
  'rgb(59, 130, 246)',   // blue
  'rgb(34, 197, 94)',    // green
  'rgb(168, 85, 247)',   // purple
  'rgb(249, 115, 22)',   // orange
  'rgb(236, 72, 153)',   // pink
  'rgb(20, 184, 166)',   // teal
  'rgb(234, 179, 8)',    // yellow
  'rgb(239, 68, 68)'     // red
]

const chartData = computed(() => ({
  labels: props.data.map(d => String(d[props.labelKey])),
  datasets: [{
    data: props.data.map(d => Number(d.count)),
    backgroundColor: colors.slice(0, props.data.length),
    borderWidth: 0
  }]
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'right' as const,
      labels: {
        color: '#9CA3AF',
        padding: 15,
        font: {
          size: 12
        }
      }
    },
    tooltip: {
      callbacks: {
        label: (context: any) => {
          const label = context.label || ''
          const value = context.parsed || 0
          const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0)
          const percentage = ((value / total) * 100).toFixed(1)
          return `${label}: ${value} (${percentage}%)`
        }
      }
    }
  }
}))
</script>

<template>
  <div class="h-80">
    <Doughnut
      :data="chartData"
      :options="chartOptions"
    />
  </div>
</template>
