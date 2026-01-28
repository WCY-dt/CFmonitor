<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { PhDesktop, PhUsers, PhUser, PhCalendar, PhPlus, PhEye, PhLightning, PhMonitor, PhWarningCircle } from '@phosphor-icons/vue'
import { analyticsApi, type AnalyticsData } from '../api'
import MetricCard from '../components/MetricCard.vue'
import TrendChart from '../components/TrendChart.vue'
import DistributionChart from '../components/DistributionChart.vue'

const appId = ref(import.meta.env.VITE_APP_ID || '')
const loading = ref(true)
const data = ref<AnalyticsData | null>(null)
const error = ref<string | null>(null)
const dateRange = ref<'7d' | '30d' | '90d'>('30d')

const dateRangeOptions: Array<{ label: string; value: '7d' | '30d' | '90d' }> = [
  { label: '7天', value: '7d' },
  { label: '30天', value: '30d' },
  { label: '90天', value: '90d' }
]

const startDate = computed(() => {
  const days = { '7d': 7, '30d': 30, '90d': 90 }[dateRange.value] || 30
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString().split('T')[0]
})

const endDate = computed(() => {
  return new Date().toISOString().split('T')[0]
})

async function fetchData() {
  if (!appId.value) {
    error.value = '请配置 VITE_APP_ID 环境变量'
    loading.value = false
    return
  }

  loading.value = true
  error.value = null

  try {
    data.value = await analyticsApi.getAnalytics({
      appId: appId.value,
      startDate: startDate.value,
      endDate: endDate.value
    })
  } catch (err: any) {
    error.value = err.message || '获取数据失败'
    console.error('Failed to fetch analytics:', err)
  } finally {
    loading.value = false
  }
}

function handleDateRangeChange(range: '7d' | '30d' | '90d') {
  dateRange.value = range
  fetchData()
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div class="min-h-screen bg-slate-900">
    <div class="p-4 md:p-8 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-6">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 class="text-3xl md:text-4xl font-bold text-slate-100 mb-2">
              数据统计中心
            </h1>
            <p class="text-slate-400">实时监控桌面应用的关键指标</p>
          </div>

          <!-- Date Range Selector -->
          <div class="flex bg-slate-800 rounded-xl p-1 border border-slate-700">
            <button
              v-for="option in dateRangeOptions"
              :key="option.value"
              @click="handleDateRangeChange(option.value)"
              :class="[
                'px-4 md:px-5 py-2 rounded-lg text-sm font-medium transition-colors',
                dateRange === option.value
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              ]"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Error State -->
      <div v-if="error && !data" class="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 mb-8">
        <div class="flex items-center gap-3">
          <PhWarningCircle :size="24" class="text-red-400 flex-shrink-0" />
          <p class="text-red-300">{{ error }}</p>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-32">
        <div class="w-16 h-16 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin"></div>
        <p class="mt-6 text-slate-400 text-lg">加载中...</p>
      </div>

      <!-- Content -->
      <div v-if="!loading && data">
        <!-- Overview Metrics -->
        <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 md:gap-4 mb-6">
          <MetricCard
            title="总装机量"
            :value="data.overview.totalDevices"
            color="blue"
            :icon="PhDesktop"
            :trend="data.trend.length > 1 ? (data.trend[data.trend.length - 1].activeUsers - data.trend[0].activeUsers) : 0"
          />
          <MetricCard
            title="日活用户"
            :value="data.overview.dau"
            color="green"
            :icon="PhUser"
            :trend="data.trend.length > 1 ? data.overview.dau - data.trend[data.trend.length - 2].activeUsers : 0"
          />
          <MetricCard
            title="周活用户"
            :value="data.overview.wau"
            color="purple"
            :icon="PhUsers"
          />
          <MetricCard
            title="月活用户"
            :value="data.overview.mau"
            color="orange"
            :icon="PhCalendar"
          />
          <MetricCard
            title="新增用户"
            :value="data.overview.newUsers"
            color="pink"
            :icon="PhPlus"
          />
          <MetricCard
            title="访问次数"
            :value="data.overview.pageViews"
            color="cyan"
            :icon="PhEye"
          />
          <MetricCard
            title="启动次数"
            :value="data.overview.sessions"
            color="yellow"
            :icon="PhLightning"
          />
        </div>

        <!-- Empty State -->
        <div v-if="data.overview.totalDevices === 0" class="bg-slate-800/50 rounded-2xl p-12 text-center border border-slate-700">
          <div class="flex flex-col items-center gap-6">
            <div class="w-24 h-24 rounded-full bg-slate-700/50 flex items-center justify-center">
              <PhMonitor :size="48" class="text-slate-500" />
            </div>
            <div>
              <h3 class="text-xl font-semibold text-slate-300 mb-2">暂无数据</h3>
              <p class="text-slate-500">等待应用上报数据...</p>
            </div>
          </div>
        </div>

        <!-- Charts (only show when there's data) -->
        <div v-if="data.overview.totalDevices > 0">
          <!-- Quick Stats -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 mb-5">
            <div class="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p class="text-blue-400 text-xs font-medium mb-1">活跃度</p>
              <p class="text-2xl font-bold text-white">{{ data.overview.dau }}</p>
              <p class="text-slate-400 text-xs mt-1">日活跃用户</p>
            </div>

            <div class="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p class="text-green-400 text-xs font-medium mb-1">留存率</p>
              <p class="text-2xl font-bold text-white">{{ data.overview.mau > 0 ? Math.round((data.overview.wau / data.overview.mau) * 100) : 0 }}%</p>
              <p class="text-slate-400 text-xs mt-1">周月活跃比</p>
            </div>

            <div class="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p class="text-purple-400 text-xs font-medium mb-1">平均使用</p>
              <p class="text-2xl font-bold text-white">{{ data.overview.sessions > 0 && data.overview.dau > 0 ? (data.overview.sessions / data.overview.dau).toFixed(1) : '0' }}</p>
              <p class="text-slate-400 text-xs mt-1">次/天/人</p>
            </div>
          </div>

          <!-- Charts -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
            <!-- Trend Chart -->
            <div class="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
              <div class="mb-4">
                <h2 class="text-xl font-bold text-white mb-1">活跃趋势</h2>
                <p class="text-slate-400 text-xs">用户活跃度与启动次数变化</p>
              </div>
              <TrendChart :data="data.trend" />
            </div>

            <!-- OS Distribution -->
            <div class="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
              <div class="mb-4">
                <h2 class="text-xl font-bold text-white mb-1">操作系统分布</h2>
                <p class="text-slate-400 text-xs">用户使用的操作系统占比</p>
              </div>
              <DistributionChart :data="data.devices" label-key="osType" />
            </div>
          </div>

          <!-- App Version Distribution -->
          <div class="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
            <div class="mb-4">
              <h2 class="text-xl font-bold text-white mb-1">应用版本分布</h2>
              <p class="text-slate-400 text-xs">各版本的设备数量统计</p>
            </div>
            <DistributionChart :data="data.appVersions" label-key="version" />
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="mt-12 text-center text-slate-500 text-sm">
        <p>Powered by Cloudflare Workers + D1</p>
      </div>
    </div>
  </div>
</template>
