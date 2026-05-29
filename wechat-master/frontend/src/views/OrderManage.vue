<template>
  <div class="order-page">
    <div class="page-header">
      <div>
        <h2>全部订单</h2>
        <p>管理用户的活动报名订单，支持核销操作</p>
      </div>
      <a-space>
        <a-button @click="loadStatistics">
          <template #icon><ReloadOutlined /></template>
          刷新统计
        </a-button>
        <a-button type="primary" @click="handleExport">
          <template #icon><ExportOutlined /></template>
          导出订单
        </a-button>
      </a-space>
    </div>

    <a-row :gutter="16" class="stats-row">
      <a-col :span="6">
        <a-statistic title="总订单数" :value="statistics.total" :value-style="{ color: '#1890ff' }">
          <template #prefix><FileTextOutlined /></template>
        </a-statistic>
      </a-col>
      <a-col :span="6">
        <a-statistic title="待支付" :value="statistics.pending" :value-style="{ color: '#faad14' }">
          <template #prefix><ClockCircleOutlined /></template>
        </a-statistic>
      </a-col>
      <a-col :span="6">
        <a-statistic title="已支付" :value="statistics.paid" :value-style="{ color: '#52c41a' }">
          <template #prefix><CheckCircleOutlined /></template>
        </a-statistic>
      </a-col>
      <a-col :span="6">
        <a-statistic title="已核销" :value="statistics.completed" :value-style="{ color: '#722ed1' }">
          <template #prefix><SafetyCertificateOutlined /></template>
        </a-statistic>
      </a-col>
    </a-row>

    <a-card class="search-card">
      <a-form layout="inline">
        <a-form-item label="订单状态">
          <a-select v-model:value="searchForm.status" placeholder="全部" allow-clear style="width: 120px">
            <a-select-option value="">全部</a-select-option>
            <a-select-option value="pending">待支付</a-select-option>
            <a-select-option value="paid">已支付</a-select-option>
            <a-select-option value="completed">已核销</a-select-option>
            <a-select-option value="cancelled">已取消</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="关键词">
          <a-input v-model:value="searchForm.keyword" placeholder="用户昵称/订单号" allow-clear style="width: 180px" />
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
      <a-table :columns="columns" :data-source="tableData" :pagination="pagination" :loading="loading" row-key="id" :scroll="{ x: 1400 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'order_no'">
            <a-tooltip :title="record.order_no">
              <span class="order-no">{{ record.order_no }}</span>
            </a-tooltip>
          </template>

          <template v-else-if="column.key === 'user'">
            <div class="user-cell">
              <a-avatar :src="record.user_avatar" :size="36">
                <template #icon><UserOutlined /></template>
              </a-avatar>
              <div class="user-info">
                <div class="user-name">{{ record.user_real_name || record.user_nickname || '未设置' }}</div>
                <div class="user-phone">{{ record.user_phone || '未填写' }}</div>
              </div>
            </div>
          </template>

          <template v-else-if="column.key === 'campaign'">
            <div class="campaign-cell">
              <div class="campaign-title">{{ record.campaign_title }}</div>
              <div class="campaign-id">活动ID: {{ record.campaign_id }}</div>
            </div>
          </template>

          <template v-else-if="column.key === 'amount'">
            <span class="amount">¥{{ Number(record.amount).toFixed(2) }}</span>
          </template>

          <template v-else-if="column.key === 'verification'">
            <div class="verify-cell">
              <a-tag :color="Number(record.verification_remaining) > 0 ? 'blue' : 'green'">
                待核销 {{ record.verification_remaining }} / {{ record.verification_count }}
              </a-tag>
            </div>
          </template>

          <template v-else-if="column.key === 'status'">
            <a-tag :color="getStatusColor(record.status)">{{ getStatusText(record.status) }}</a-tag>
          </template>

          <template v-else-if="column.key === 'referrer'">
            <div class="referrer-cell">
              <div class="referrer-item" v-if="record.referrer_name">
                <span class="label">推荐人:</span>
                <span class="value">{{ record.referrer_name }}</span>
              </div>
              <div class="referrer-item" v-if="record.staff_name">
                <span class="label">员工:</span>
                <span class="value">{{ record.staff_name }}</span>
              </div>
              <span v-if="!record.referrer_name && !record.staff_name" class="empty">无</span>
            </div>
          </template>

          <template v-else-if="column.key === 'time'">
            <div class="time-cell">
              <div>创建: {{ formatDateTime(record.created_at) }}</div>
              <div v-if="record.payment_time">支付: {{ formatDateTime(record.payment_time) }}</div>
              <div v-if="record.verify_time">核销: {{ formatDateTime(record.verify_time) }}</div>
            </div>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="handleView(record)">详情</a-button>
              <a-button 
                v-if="record.status === 'paid' && record.verification_remaining > 0" 
                type="link" 
                size="small" 
                style="color: #52c41a"
                @click="handleVerify(record)"
              >
                核销
              </a-button>
              <a-button 
                v-if="record.status === 'pending'" 
                type="link" 
                size="small" 
                danger
                @click="handleCancel(record)"
              >
                取消
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-modal v-model:open="detailVisible" title="订单详情" width="700px" :footer="null">
      <a-descriptions v-if="currentOrder" bordered :column="2">
        <a-descriptions-item label="订单号" :span="2">{{ currentOrder.order_no }}</a-descriptions-item>
        <a-descriptions-item label="活动名称" :span="2">{{ currentOrder.campaign_title }}</a-descriptions-item>
        <a-descriptions-item label="用户头像">
          <a-avatar :src="currentOrder.user_avatar" :size="48">
            <template #icon><UserOutlined /></template>
          </a-avatar>
        </a-descriptions-item>
        <a-descriptions-item label="用户姓名">{{ currentOrder.user_real_name || '未填写' }}</a-descriptions-item>
        <a-descriptions-item label="用户昵称">{{ currentOrder.user_nickname || '未填写' }}</a-descriptions-item>
        <a-descriptions-item label="联系电话">{{ currentOrder.user_phone || '未填写' }}</a-descriptions-item>
        <a-descriptions-item label="订单金额">
          <span style="color: #1890ff; font-weight: bold;">¥{{ currentOrder.amount.toFixed(2) }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="订单状态">
          <a-tag :color="getStatusColor(currentOrder.status)">{{ getStatusText(currentOrder.status) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="待核销次数">
          <a-tag :color="currentOrder.verification_remaining > 0 ? 'blue' : 'green'">
            {{ currentOrder.verification_remaining }} / {{ currentOrder.verification_count }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="支付方式">{{ currentOrder.payment_method || '-' }}</a-descriptions-item>
        <a-descriptions-item label="推荐人">{{ currentOrder.referrer_name || '无' }}</a-descriptions-item>
        <a-descriptions-item label="推荐员工">{{ currentOrder.staff_name || '无' }}</a-descriptions-item>
        <a-descriptions-item label="创建时间" :span="2">{{ formatDateTime(currentOrder.created_at) }}</a-descriptions-item>
        <a-descriptions-item label="支付时间">{{ currentOrder.payment_time ? formatDateTime(currentOrder.payment_time) : '-' }}</a-descriptions-item>
        <a-descriptions-item label="核销时间">{{ currentOrder.verify_time ? formatDateTime(currentOrder.verify_time) : '-' }}</a-descriptions-item>
        <a-descriptions-item label="备注" :span="2">{{ currentOrder.remark || '无' }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>

    <a-modal v-model:open="verifyVisible" title="核销确认" @ok="confirmVerify">
      <div v-if="currentOrder" class="verify-confirm">
        <a-alert type="info" show-icon>
          <template #message>核销信息</template>
          <template #description>
            <p>用户: {{ currentOrder.user_nickname || '未知用户' }}</p>
            <p>活动: {{ currentOrder.campaign_title }}</p>
            <p>剩余核销次数: <strong>{{ currentOrder.verification_remaining }}</strong> 次</p>
          </template>
        </a-alert>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { FileTextOutlined, ClockCircleOutlined, CheckCircleOutlined, SafetyCertificateOutlined, UserOutlined, ReloadOutlined, ExportOutlined } from '@ant-design/icons-vue'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

const tableData = ref([])
const loading = ref(false)
let isLoading = false
const searchForm = reactive({ status: '', keyword: '' })
const pagination = reactive({ current: 1, pageSize: 20, total: 0, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` })
const statistics = reactive({ total: 0, pending: 0, paid: 0, completed: 0 })

const detailVisible = ref(false)
const verifyVisible = ref(false)
const currentOrder = ref(null)

const columns = [
  { title: '订单号', key: 'order_no', width: 180 },
  { title: '用户信息', key: 'user', width: 200 },
  { title: '活动信息', key: 'campaign', width: 200 },
  { title: '金额', key: 'amount', width: 100 },
  { title: '核销次数', key: 'verification', width: 120 },
  { title: '状态', key: 'status', width: 100 },
  { title: '推荐信息', key: 'referrer', width: 160 },
  { title: '时间信息', key: 'time', width: 180 },
  { title: '操作', key: 'action', width: 150, fixed: 'right' }
]

const getStatusColor = (status) => {
  const colors = {
    pending: 'orange',
    paid: 'blue',
    completed: 'green',
    cancelled: 'red',
    refunded: 'purple'
  }
  return colors[status] || 'default'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待支付',
    paid: '已支付',
    completed: '已核销',
    cancelled: '已取消',
    refunded: '已退款'
  }
  return texts[status] || status
}

const formatDateTime = (d) => d ? dayjs(d).format('YYYY-MM-DD HH:mm:ss') : '-'

const loadData = async () => {
  if (isLoading) {
    console.log('请求正在进行中，跳过')
    return
  }
  isLoading = true
  loading.value = true
  console.log('开始加载订单数据...')
  
  try {
    const params = new URLSearchParams({
      page: pagination.current,
      limit: pagination.pageSize
    })
    
    if (searchForm.status) params.append('status', searchForm.status)
    if (searchForm.keyword) params.append('keyword', searchForm.keyword)
    
    const token = localStorage.getItem('token')
    console.log('请求URL:', `http://localhost:3000/orders/all?${params}`)
    console.log('Token:', token ? '存在' : '不存在')
    
    const response = await fetch(`http://localhost:3000/orders/all?${params}`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    })
    
    console.log('响应状态:', response.status)
    
    if (response.ok) {
      const data = await response.json()
      console.log('数据返回:', data)
      tableData.value = data.data || []
      pagination.total = data.total || 0
      console.log('订单数量:', tableData.value.length)
    } else if (response.status === 401) {
      message.error('请先登录')
      tableData.value = []
    } else {
      console.error('获取订单列表失败:', response.status)
      message.error('获取订单列表失败')
      tableData.value = []
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('网络错误，请检查后端服务是否启动')
    tableData.value = []
  } finally {
    loading.value = false
    isLoading = false
    console.log('加载完成')
  }
}

const loadStatistics = async () => {
  console.log('开始加载统计数据...')
  try {
    const response = await fetch('http://localhost:3000/orders/statistics')
    console.log('统计接口响应:', response.status)
    if (response.ok) {
      const data = await response.json()
      console.log('统计数据:', data)
      Object.assign(statistics, data)
    }
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

const handleSearch = async () => {
  pagination.current = 1
  await loadData()
}

const handleReset = async () => {
  searchForm.status = ''
  searchForm.keyword = ''
  pagination.current = 1
  await loadData()
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

const handleView = (record) => {
  currentOrder.value = record
  detailVisible.value = true
}

const handleVerify = (record) => {
  currentOrder.value = record
  verifyVisible.value = true
}

const confirmVerify = async () => {
  if (!currentOrder.value) return
  
  try {
    const response = await fetch(`http://localhost:3000/orders/${currentOrder.value.id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    
    if (response.ok) {
      message.success('核销成功')
      verifyVisible.value = false
      loadData()
      loadStatistics()
    } else {
      const error = await response.json()
      message.error(error.message || '核销失败')
    }
  } catch (error) {
    console.error('核销失败:', error)
    message.error('网络错误')
  }
}

const handleCancel = (record) => {
  Modal.confirm({
    title: '确认取消订单',
    content: `确定要取消订单 ${record.order_no} 吗？`,
    onOk: async () => {
      try {
        const response = await fetch(`http://localhost:3000/orders/${record.id}/cancel`, {
          method: 'POST'
        })
        
        if (response.ok) {
          message.success('订单已取消')
          loadData()
          loadStatistics()
        } else {
          const error = await response.json()
          message.error(error.message || '取消失败')
        }
      } catch (error) {
        message.error('网络错误')
      }
    }
  })
}

const handleExport = () => {
  const exportData = tableData.value.map(item => ({
    '订单号': item.order_no,
    '用户昵称': item.user_nickname,
    '用户姓名': item.user_real_name,
    '联系电话': item.user_phone,
    '活动名称': item.campaign_title,
    '活动ID': item.campaign_id,
    '金额': item.amount,
    '待核销次数': `${item.verification_remaining}/${item.verification_count}`,
    '状态': getStatusText(item.status),
    '推荐人': item.referrer_name || '无',
    '推荐员工': item.staff_name || '无',
    '创建时间': formatDateTime(item.created_at),
    '支付时间': formatDateTime(item.payment_time),
    '核销时间': formatDateTime(item.verify_time)
  }))

  const ws = XLSX.utils.json_to_sheet(exportData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '订单列表')
  XLSX.writeFile(wb, `订单列表_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  message.success('导出成功')
}

onMounted(() => {
  console.log('OrderManage 组件挂载')
  console.log('当前路径:', window.location.pathname)
  loadData()
  loadStatistics()
})
</script>

<style scoped>
.order-page { padding: 24px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }

.stats-row { margin-bottom: 16px; }

.search-card { margin-bottom: 16px; }
.table-card { margin-bottom: 16px; }

.order-no { 
  font-family: monospace; 
  font-size: 12px; 
  color: #1890ff;
  cursor: pointer;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-info { display: flex; flex-direction: column; }
.user-name { font-weight: 500; }
.user-phone { font-size: 12px; color: #999; }

.campaign-cell { display: flex; flex-direction: column; }
.campaign-title { font-weight: 500; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.campaign-id { font-size: 12px; color: #999; }

.amount { color: #e93b3d; font-weight: 600; }

.verify-cell { display: flex; align-items: center; }

.referrer-cell { display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
.referrer-item { display: flex; gap: 4px; }
.referrer-item .label { color: #999; }
.referrer-item .value { color: #333; }
.referrer-cell .empty { color: #d9d9d9; }

.time-cell { font-size: 12px; color: #666; display: flex; flex-direction: column; gap: 2px; }

.verify-confirm { padding: 16px 0; }
</style>
