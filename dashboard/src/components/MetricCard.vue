<script setup lang="ts">
import { computed, type Component } from 'vue'
import { PhArrowUp, PhArrowDown } from '@phosphor-icons/vue'

const props = defineProps<{
  title: string
  value: number
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'pink' | 'cyan' | 'yellow'
  icon?: Component
  trend?: number
}>()

const colorClasses = computed(() => {
  const colors = {
    blue: {
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30',
      text: 'text-blue-400',
      icon: 'text-blue-400'
    },
    green: {
      bg: 'bg-green-500/10',
      border: 'border-green-500/30',
      text: 'text-green-400',
      icon: 'text-green-400'
    },
    purple: {
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/30',
      text: 'text-purple-400',
      icon: 'text-purple-400'
    },
    orange: {
      bg: 'bg-orange-500/10',
      border: 'border-orange-500/30',
      text: 'text-orange-400',
      icon: 'text-orange-400'
    },
    pink: {
      bg: 'bg-pink-500/10',
      border: 'border-pink-500/30',
      text: 'text-pink-400',
      icon: 'text-pink-400'
    },
    cyan: {
      bg: 'bg-cyan-500/10',
      border: 'border-cyan-500/30',
      text: 'text-cyan-400',
      icon: 'text-cyan-400'
    },
    yellow: {
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/30',
      text: 'text-yellow-400',
      icon: 'text-yellow-400'
    }
  }
  return colors[props.color || 'blue']
})

const trendIndicator = computed(() => {
  if (props.trend === undefined || props.trend === 0) return null

  const isPositive = props.trend > 0
  return {
    isPositive,
    color: isPositive ? 'text-green-400' : 'text-red-400',
    icon: isPositive ? PhArrowUp : PhArrowDown
  }
})
</script>

<template>
  <div class="group bg-slate-800/50 border rounded-2xl p-5 transition-all duration-300"
    :class="[colorClasses.border, 'hover:scale-105']">

    <!-- Icon -->
    <div v-if="icon" class="absolute top-4 right-4 opacity-20 group-hover:opacity-30 transition-opacity">
      <component :is="icon" :size="32" :class="colorClasses.icon" />
    </div>

    <div class="flex items-center justify-between">
      <div>
        <p class="text-slate-400 text-sm font-medium mb-1">{{ title }}</p>
        <div class="flex items-baseline gap-2">
          <p class="text-3xl md:text-4xl font-bold text-white tabular-nums">{{ value.toLocaleString() }}</p>

          <!-- Trend Indicator -->
          <span v-if="trendIndicator" class="flex items-center text-sm font-medium" :class="trendIndicator.color">
            <component :is="trendIndicator.icon" :size="16" class="mr-0.5" weight="bold" />
            {{ Math.abs(trend!) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
