<template>
  <div class="browse-page">
    <div class="page-header">
      <div>
        <h2>浏览记录</h2>
        <p>查看所有用户的浏览和操作记录</p>
      </div>
      <a-space>
        <a-button @click="loadStatistics">
          <template #icon><ReloadOutlined /></template>
          刷新统计
        </a-button>
      </a-space>
    </div>

    <a-row :gutter="16" class="stats-row">
      <a-col :span="12">
        <a-statistic title="总记录数" :value="statistics.total" :value-style="{ color: '#1890ff' }">
          <template #prefix><FileTextOutlined /></template>
        </a-statistic>
      </a-col>
      <a-col :span="12">
        <a-statistic title="今日记录" :value="statistics.todayCount" :value-style="{ color: '#52c41a' }">
          <template #prefix><CalendarOutlined /></template>
        </a-statistic>
      </a-col>
    </a-row>

    <a-card class="search-card">
      <a-form layout="inline">
        <a-form-item label="关键词">
          <a-input v-model:value="searchForm.keyword" placeholder="活动名称/用户昵称" allow-clear style="width: 180px" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card class="table-card">
      <a-table :columns="columns" :data-source="tableData" :pagination="pagination" :loading="loading" row-key="id" :scroll="{ x: 1000 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'user'">
            <div class="user-cell">
              <a-avatar :src="record.user_avatar" :size="36">
                <template #icon><UserOutlined /></template>
              </a-avatar>
              <div class="user-info">
                <div class="user-name">{{ record.user_nickname || '未设置' }}</div>
                <div class="user-phone">{{ record.user_phone || '未填写' }}</div>
              </div>
            </div>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-tag :color="getActionColor(record.action)">{{ getActionText(record.action) }}</a-tag>
          </template>

          <template v-else-if="column.key === 'target'">
            <div class="target-cell">
              <div class="target-title">{{ record.target_title || '-' }}</div>
              <div class="target-type">{{ record.target_type }}</div>
            </div>
          </template>

          <template v-else-if="column.key === 'time'">
            <div>{{ formatDateTime(record.created_at) }}</div>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { FileTextOutlined, CalendarOutlined, UserOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import dayjs from 'dayjs'

const tableData = ref([])
const loading = ref(false)
const searchForm = reactive({ keyword: '' })
const pagination = reactive({ current: 1, pageSize: 20, total: 0, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` })
const statistics = reactive({ total: 0, todayCount: 0 })

const columns = [
  { title: '用户信息', key: 'user', width: 200 },
  { title: '操作类型', key: 'action', width: 120 },
  { title: '浏览内容', key: 'target', width: 250 },
  { title: 'IP地址', dataIndex: 'ip_address', width: 130 },
  { title: '操作时间', key: 'time', width: 180 }
]

const getActionColor = (action) => {
  const colors = {
    view: 'blue',
    click: 'green',
    share: 'orange',
    participate: 'purple',
    purchase: 'red'
  }
  return colors[action] || 'default'
}

const getActionText = (action) => {
  const texts = {
    view: '浏览',
    click: '点击',
    share: '分享',
    participate: '参加',
    purchase: '购买'
  }
  return texts[action] || action
}

const formatDateTime = (d) => d ? dayjs(d).format('YYYY-MM-DD HH:mm:ss') : '-'

const loadData = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: pagination.current,
      limit: pagination.pageSize
    })
    
    if (searchForm.keyword) params.append('keyword', searchForm.keyword)
    
    const response = await fetch(`http://localhost:3000/browse-logs/all?${params}`)
    
    if (response.ok) {
      const data = await response.json()
      tableData.value = data.data || []
      pagination.total = data.total || 0
    } else {
      message.error('获取浏览记录失败')
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('网络错误')
  } finally {
    loading.value = false
  }
}

const loadStatistics = async () => {
  try {
    const response = await fetch('http://localhost:3000/browse-logs/statistics')
    if (response.ok) {
      const data = await response.json()
      Object.assign(statistics, data)
    }
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

const handleSearch = () => {
  pagination.current = 1
  loadData()
}

const handleReset = () => {
  searchForm.keyword = ''
  pagination.current = 1
  loadData()
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

onMounted(() => {
  loadData()
  loadStatistics()
})
</script>

<style scoped>
.browse-page { padding: 24px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }

.stats-row { margin-bottom: 16px; }

.search-card { margin-bottom: 16px; }
.table-card { margin-bottom: 16px; }

.user-cell { display: flex; align-items: center; gap: 10px; }
.user-info { display: flex; flex-direction: column; }
.user-name { font-weight: 500; }
.user-phone { font-size: 12px; color: #999; }

.target-cell { display: flex; flex-direction: column; }
.target-title { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.target-type { font-size: 12px; color: #999; }
</style>
