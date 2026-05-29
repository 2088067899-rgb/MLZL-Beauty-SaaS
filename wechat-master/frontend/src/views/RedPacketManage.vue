<template>
  <div class="redpacket-page">
    <div class="page-header">
      <h2>红包列表</h2>
      <p>查看员工推广佣金奖励记录</p>
    </div>
    
    <a-row :gutter="16" class="stats-row">
      <a-col :span="6">
        <a-card>
          <div class="stat-number">{{ stats.total }}</div>
          <div class="stat-label">发放总数</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <div class="stat-number" style="color: #52c41a">¥{{ stats.totalAmount.toFixed(2) }}</div>
          <div class="stat-label">发放金额</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <div class="stat-number" style="color: #faad14">{{ stats.received }}</div>
          <div class="stat-label">领取人数</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <div class="stat-number" style="color: #1890ff">{{ stats.receiveRate }}%</div>
          <div class="stat-label">领取率</div>
        </a-card>
      </a-col>
    </a-row>
    
    <a-card>
      <div class="search-bar">
        <a-input-search
          v-model:value="keyword"
          placeholder="搜索员工姓名或红包ID"
          style="width: 300px"
          @search="onSearch"
          @pressEnter="onSearch"
        />
        <a-button type="primary" @click="migrateData" :loading="migrating" style="margin-left: 16px">
          导入历史数据
        </a-button>
      </div>
      <a-table
        :columns="columns"
        :data-source="tableData"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        @change="handleTableChange"
      >
        <template #packet_id="{ text }">
          <span style="font-family: monospace; color: #666;">{{ text }}</span>
        </template>
        <template #amount="{ text }">
          <span style="color: #52c41a; font-weight: 600;">¥{{ Number(text).toFixed(2) }}</span>
        </template>
        <template #status="{ text }">
          <a-tag :color="text === 'available' ? 'green' : text === 'used' ? 'blue' : 'default'">
            {{ text === 'available' ? '已发放' : text === 'used' ? '已使用' : '已过期' }}
          </a-tag>
        </template>
        <template #created_at="{ text }">
          {{ formatDate(text) }}
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'

const columns = [
  { title: '红包ID', dataIndex: 'packet_id', width: 180 },
  { title: '员工姓名', dataIndex: 'receiver_name', width: 120 },
  { title: '金额', dataIndex: 'amount', width: 120, slots: { customRender: 'amount' } },
  { title: '标题', dataIndex: 'title', width: 150 },
  { title: '状态', dataIndex: 'status', width: 100, slots: { customRender: 'status' } },
  { title: '发放时间', dataIndex: 'created_at', width: 180, slots: { customRender: 'created_at' } }
]

const tableData = ref([])
const loading = ref(false)
const migrating = ref(false)
const keyword = ref('')
const stats = reactive({ total: 0, totalAmount: 0, received: 0, receiveRate: 0 })

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total) => `共 ${total} 条`
})

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

const fetchList = async (page = 1) => {
  loading.value = true
  try {
    const token = localStorage.getItem('token')
    const response = await fetch(
      `http://localhost:3000/red-packet/list?page=${page}&limit=${pagination.pageSize}${keyword.value ? '&keyword=' + encodeURIComponent(keyword.value) : ''}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const data = await response.json()
    if (response.ok) {
      tableData.value = data.data
      pagination.current = data.page
      pagination.total = data.total
    } else {
      message.error(data.message || '获取列表失败')
    }
  } catch (error) {
    message.error('网络错误')
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  try {
    const token = localStorage.getItem('token')
    const response = await fetch('http://localhost:3000/red-packet/statistics', {
      headers: { Authorization: `Bearer ${token}` }
    })
    const data = await response.json()
    if (response.ok) {
      Object.assign(stats, data)
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

const onSearch = () => {
  pagination.current = 1
  fetchList(1)
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  fetchList(pag.current)
}

const migrateData = async () => {
  migrating.value = true
  try {
    const response = await fetch('http://localhost:3000/red-packet/migrate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    const data = await response.json()
    if (response.ok) {
      message.success(data.message || '迁移成功')
      fetchList()
      fetchStats()
    } else {
      message.error(data.message || '迁移失败')
    }
  } catch (error) {
    message.error('网络错误')
  } finally {
    migrating.value = false
  }
}

onMounted(() => {
  fetchList()
  fetchStats()
})
</script>

<style scoped>
.redpacket-page { padding: 24px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }
.stats-row { margin-bottom: 16px; }
.stat-number { font-size: 28px; font-weight: 600; color: #1890ff; }
.stat-label { color: #999; font-size: 14px; margin-top: 4px; }
.search-bar { margin-bottom: 16px; }
</style>