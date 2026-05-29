<template>
  <div class="auditlog-page">
    <div class="page-header">
      <h2>操作日志</h2>
      <p>查看系统操作审计记录</p>
    </div>
    
    <a-row :gutter="16" class="stats-row">
      <a-col :span="8">
        <a-card>
          <div class="stat-number">{{ stats.total }}</div>
          <div class="stat-label">日志总数</div>
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card>
          <div class="stat-number" style="color: #52c41a">{{ stats.todayCount }}</div>
          <div class="stat-label">今日操作</div>
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card>
          <div class="stat-number" style="color: #1890ff">{{ actionTypes.length }}</div>
          <div class="stat-label">操作类型</div>
        </a-card>
      </a-col>
    </a-row>
    
    <a-card>
      <div class="search-bar">
        <a-input-search
          v-model:value="keyword"
          placeholder="搜索用户名或操作描述"
          style="width: 300px"
          @search="onSearch"
          @pressEnter="onSearch"
        />
        <a-select
          v-model:value="selectedAction"
          placeholder="选择操作类型"
          style="width: 150px; margin-left: 16px"
          allowClear
          @change="onActionChange"
        >
          <a-select-option v-for="action in actionTypes" :key="action" :value="action">
            {{ getActionLabel(action) }}
          </a-select-option>
        </a-select>
      </div>
      <a-table
        :columns="columns"
        :data-source="tableData"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        @change="handleTableChange"
      >
        <template #action="{ text }">
          <a-tag :color="getActionColor(text)">
            {{ getActionLabel(text) }}
          </a-tag>
        </template>
        <template #before_data="{ record }">
          <a-popover title="变更前" v-if="record.before_data">
            <template #content>
              <pre style="max-width: 400px; overflow: auto;">{{ JSON.stringify(record.before_data, null, 2) }}</pre>
            </template>
            <a-button type="link" size="small">查看</a-button>
          </a-popover>
          <span v-else>-</span>
        </template>
        <template #after_data="{ record }">
          <a-popover title="变更后" v-if="record.after_data">
            <template #content>
              <pre style="max-width: 400px; overflow: auto;">{{ JSON.stringify(record.after_data, null, 2) }}</pre>
            </template>
            <a-button type="link" size="small">查看</a-button>
          </a-popover>
          <span v-else>-</span>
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
  { title: '操作类型', dataIndex: 'action', width: 120, slots: { customRender: 'action' } },
  { title: '用户', dataIndex: 'username', width: 120 },
  { title: '操作描述', dataIndex: 'description', ellipsis: true },
  { title: '变更前', dataIndex: 'before_data', width: 100, slots: { customRender: 'before_data' } },
  { title: '变更后', dataIndex: 'after_data', width: 100, slots: { customRender: 'after_data' } },
  { title: '时间', dataIndex: 'created_at', width: 180, slots: { customRender: 'created_at' } }
]

const actionTypes = [
  'login', 'logout', 'create', 'update', 'delete',
  'balance_add', 'balance_deduct', 'order_pay', 'order_complete',
  'order_cancel', 'order_verify', 'commission_reward', 'settings_change'
]

const actionLabels = {
  login: '登录',
  logout: '退出',
  create: '创建',
  update: '更新',
  delete: '删除',
  balance_add: '余额增加',
  balance_deduct: '余额扣减',
  order_pay: '订单支付',
  order_complete: '订单完成',
  order_cancel: '订单取消',
  order_verify: '订单核销',
  commission_reward: '佣金奖励',
  settings_change: '设置变更'
}

const actionColors = {
  login: 'blue',
  logout: 'default',
  create: 'green',
  update: 'orange',
  delete: 'red',
  balance_add: 'green',
  balance_deduct: 'orange',
  order_pay: 'blue',
  order_complete: 'green',
  order_cancel: 'red',
  order_verify: 'purple',
  commission_reward: 'cyan',
  settings_change: 'default'
}

const getActionLabel = (action) => actionLabels[action] || action
const getActionColor = (action) => actionColors[action] || 'default'

const tableData = ref([])
const loading = ref(false)
const keyword = ref('')
const selectedAction = ref()
const stats = reactive({ total: 0, todayCount: 0 })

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
    let url = `http://localhost:3000/audit-logs/list?page=${page}&limit=${pagination.pageSize}`
    if (keyword.value) url += `&keyword=${encodeURIComponent(keyword.value)}`
    if (selectedAction.value) url += `&action=${selectedAction.value}`
    
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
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
    const response = await fetch('http://localhost:3000/audit-logs/statistics', {
      headers: { Authorization: `Bearer ${token}` }
    })
    const data = await response.json()
    if (response.ok) {
      stats.total = data.total
      stats.todayCount = data.todayCount || 0
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

const onSearch = () => {
  pagination.current = 1
  fetchList(1)
}

const onActionChange = () => {
  pagination.current = 1
  fetchList(1)
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  fetchList(pag.current)
}

onMounted(() => {
  fetchList()
  fetchStats()
})
</script>

<style scoped>
.auditlog-page { padding: 24px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }
.stats-row { margin-bottom: 16px; }
.stat-number { font-size: 28px; font-weight: 600; color: #1890ff; }
.stat-label { color: #999; font-size: 14px; margin-top: 4px; }
.search-bar { margin-bottom: 16px; display: flex; }
</style>