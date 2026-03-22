<template>
  <div class="campaign-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <div>
        <h2>活动列表</h2>
        <p>管理您的营销活动，监控活动效果</p>
      </div>
      <a-button type="primary" size="large" @click="showCreateModal">
        <template #icon><PlusOutlined /></template>
        新建活动
      </a-button>
    </div>

    <!-- 搜索筛选 -->
    <a-card class="search-card">
      <a-form layout="inline">
        <a-form-item label="活动名称">
          <a-input v-model:value="searchForm.title" placeholder="请输入活动名称" allow-clear style="width: 200px" />
        </a-form-item>
        <a-form-item label="收款商户">
          <a-select v-model:value="searchForm.merchant_id" placeholder="全部" allow-clear style="width: 150px">
            <a-select-option value="">全部</a-select-option>
            <a-select-option value="1">双美拓客</a-select-option>
            <a-select-option value="2">瑞颜阁</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="活动状态">
          <a-select v-model:value="searchForm.status" placeholder="全部" allow-clear style="width: 120px">
            <a-select-option value="">全部</a-select-option>
            <a-select-option value="draft">未开始</a-select-option>
            <a-select-option value="active">进行中</a-select-option>
            <a-select-option value="paused">已暂停</a-select-option>
            <a-select-option value="ended">已结束</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
            <a-button @click="handleExport">导出</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 活动表格 -->
    <div class="table-wrapper">
      <a-card class="table-card">
        <a-table :columns="columns" :data-source="tableData" :pagination="pagination" :loading="loading" :row-selection="rowSelection" row-key="id" @change="handleTableChange">
        <!-- 首图 -->
        <template #coverImage="{ record }">
          <div class="cover-image" @click="handlePreview(record)">
            <img v-if="record.cover_image" :src="record.cover_image" alt="封面" />
            <div v-else class="cover-placeholder">
              <PictureOutlined />
            </div>
          </div>
        </template>

        <!-- 活动状态（编号+开关） -->
        <template #status="{ record }">
          <div class="status-cell">
            <div class="campaign-id">编号：{{ record.campaign_id }}</div>
            <a-switch 
              :checked="record.status === 'active'" 
              checked-children="激活" 
              un-checked-children="禁用"
              size="small"
              @click="handleToggleStatus(record)" 
            />
          </div>
        </template>

        <!-- 活动信息 -->
        <template #info="{ record }">
          <div class="info-cell">
            <div class="campaign-title">{{ record.title }}</div>
            <div class="register-link">
              <a-tooltip title="点击复制注册链接">
                <a @click.stop="handleCopyLink(record)">注册：点击复制</a>
              </a-tooltip>
            </div>
            <div class="merchant-name">收款商户：{{ record.merchant_name }}</div>
          </div>
        </template>

        <!-- 活动时间 -->
        <template #time="{ record }">
          <div class="time-cell">
            <div>开始：{{ formatDateTime(record.start_time) }}</div>
            <div>结束：{{ formatDateTime(record.end_time) }}</div>
            <div class="time-status">状态：{{ record.status === 'ended' ? '已结束' : '进行中' }}</div>
          </div>
        </template>

        <!-- 基本数据 -->
        <template #basicData="{ record }">
          <div class="data-row">
            <span>浏览 {{ record.views }}</span>
            <span>参与 {{ record.participates }}</span>
            <span>报名 {{ record.registrations }}</span>
            <span>支付 {{ record.payments }}</span>
            <span>线下 {{ record.offline }}</span>
          </div>
        </template>

        <!-- 结算数据 -->
        <template #settleData="{ record }">
          <div class="data-row">
            <span>收款 {{ record.revenue?.toFixed(2) || '0.00' }}</span>
            <span>手续费 {{ record.fee?.toFixed(2) || '0.00' }}</span>
            <span>佣金 {{ record.commission || 0 }}</span>
            <span>红包 {{ record.redPacket || 0 }}</span>
            <span>提现 {{ record.withdraw || 0 }}</span>
            <span>余额 {{ record.balance?.toFixed(2) || '0.00' }}</span>
          </div>
        </template>

        <!-- 其他功能 -->
        <template #otherFunc="{ record }">
          <div class="other-func-cell">
            <div class="func-row">
              <a-button type="link" size="small">分销</a-button>
              <a-button type="link" size="small">拼团</a-button>
            </div>
            <div class="func-row">
              <a-button type="link" size="small">核销</a-button>
            </div>
          </div>
        </template>

        <!-- 解冻时间 -->
        <template #unfreezeTime="{ record }">
          <div class="unfreeze-time">未结算</div>
        </template>

      </a-table>
      </a-card>

      <!-- 右侧固定操作面板 -->
      <a-card class="action-panel-fixed" v-if="selectedRecord">
        <template #title>
          <span class="panel-title">操作面板</span>
        </template>
        <div class="panel-content">
          <a-button type="primary" block size="large" @click="handleEditPoster(selectedRecord)">编辑海报</a-button>
          <a-button block size="large" @click="handleEdit(selectedRecord)">编辑活动</a-button>
          <a-button danger block size="large" @click="handleUnfreeze(selectedRecord)">解冻</a-button>
        </div>
      </a-card>
      <a-card class="action-panel-fixed action-panel-empty" v-else>
        <div class="empty-tip">
          <p>请从列表中选择一项</p>
        </div>
      </a-card>
    </div>

    <!-- 创建/编辑活动弹窗 -->
    <a-modal v-model:open="modalVisible" :title="isEdit ? '编辑活动' : '新建活动'" width="700px" :confirm-loading="modalLoading" @ok="handleSubmit" @cancel="modalVisible = false">
      <a-form :model="form" layout="vertical" ref="formRef">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="活动名称" name="title">
              <a-input v-model:value="form.title" placeholder="请输入活动名称" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="收款商户" name="merchant_name">
              <a-select v-model:value="form.merchant_name" placeholder="请选择收款商户">
                <a-select-option value="双美拓客1718143771">双美拓客</a-select-option>
                <a-select-option value="瑞颜阁美容养生会所">瑞颜阁美容养生会所</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="开始时间" name="start_time">
              <a-date-picker v-model:value="form.start_time" style="width: 100%" show-time />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="结束时间" name="end_time">
              <a-date-picker v-model:value="form.end_time" style="width: 100%" show-time />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="活动预算" name="budget">
              <a-input-number v-model:value="form.budget" :min="0" style="width: 100%" placeholder="请输入活动预算" addon-before="¥" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="活动状态" name="status">
              <a-select v-model:value="form.status" placeholder="请选择活动状态">
                <a-select-option value="draft">未开始</a-select-option>
                <a-select-option value="active">进行中</a-select-option>
                <a-select-option value="paused">已暂停</a-select-option>
                <a-select-option value="ended">已结束</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="活动描述" name="description">
          <a-textarea v-model:value="form.description" :rows="3" placeholder="请输入活动描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 图片预览/上传弹窗 -->
    <a-modal v-model:open="previewVisible" title="活动封面" :footer="null">
      <div class="preview-container">
        <img v-if="previewImage" :src="previewImage" alt="预览" class="preview-image" />
        <a-empty v-else description="暂无封面" />
      </div>
      <a-divider />
      <a-upload :before-upload="handleUpload" :show-upload-list="false">
        <a-button icon="Upload">上传封面</a-button>
      </a-upload>
    </a-modal>

    <!-- 编辑海报弹窗 -->
    <a-modal v-model:open="posterVisible" title="编辑海报" width="900px" :footer="null">
      <div v-if="currentRecord" class="poster-editor">
        <div class="poster-preview">
          <img v-if="posterUrl || currentRecord.poster_url" :src="posterUrl || currentRecord.poster_url" alt="海报预览" />
          <div v-else class="poster-placeholder">
            <PictureOutlined style="font-size: 48px; color: #d9d9d9;" />
            <p>暂无海报</p>
          </div>
        </div>
        <a-divider />
        <div class="poster-info">
          <a-descriptions :column="1" bordered size="small">
            <a-descriptions-item label="活动名称">{{ currentRecord.title }}</a-descriptions-item>
            <a-descriptions-item label="活动编号">{{ currentRecord.campaign_id }}</a-descriptions-item>
            <a-descriptions-item label="收款商户">{{ currentRecord.merchant_name }}</a-descriptions-item>
            <a-descriptions-item label="活动时间">{{ formatDateTime(currentRecord.start_time) }} ~ {{ formatDateTime(currentRecord.end_time) }}</a-descriptions-item>
          </a-descriptions>
        </div>
        <a-divider />
        <div class="poster-upload">
          <p>上传新海报：</p>
          <a-upload :before-upload="handlePosterUpload" :show-upload-list="false" list-type="picture">
            <a-button icon="Upload">选择图片</a-button>
          </a-upload>
          <p class="upload-tip">支持 JPG、PNG 格式，建议尺寸 750x1334 像素</p>
        </div>
      </div>
    </a-modal>

    <!-- 数据统计弹窗 -->
    <a-modal v-model:open="statsModalVisible" title="数据统计" width="800px" :footer="null">
      <div v-if="currentRecord">
        <a-descriptions title="活动信息" bordered :column="2">
          <a-descriptions-item label="活动名称">{{ currentRecord.title }}</a-descriptions-item>
          <a-descriptions-item label="活动状态">
            <a-tag :color="getStatusColor(currentRecord.status)">{{ getStatusText(currentRecord.status) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="浏览量">{{ currentRecord.views }}</a-descriptions-item>
          <a-descriptions-item label="参与人数">{{ currentRecord.participates }}</a-descriptions-item>
          <a-descriptions-item label="报名人数">{{ currentRecord.registrations }}</a-descriptions-item>
          <a-descriptions-item label="支付人数">{{ currentRecord.payments }}</a-descriptions-item>
          <a-descriptions-item label="收款金额">{{ currentRecord.revenue?.toFixed(2) || '0.00' }}</a-descriptions-item>
          <a-descriptions-item label="余额">{{ currentRecord.balance?.toFixed(2) || '0.00' }}</a-descriptions-item>
        </a-descriptions>
        <a-divider>数据趋势</a-divider>
        <div style="height: 300px; display: flex; align-items: center; justify-content: center; background: #fafafa; border-radius: 8px;">
          <a-empty description="图表功能开发中..." />
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { PlusOutlined, PictureOutlined } from '@ant-design/icons-vue'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

const tableData = ref([])
const loading = ref(false)
const selectedRowKeys = ref([])
const searchForm = reactive({ title: '', merchant_id: '', status: '' })
const pagination = reactive({ current: 1, pageSize: 20, total: 0, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` })

const rowSelection = {
  selectedRowKeys,
  onChange: (keys, rows) => {
    selectedRowKeys.value = keys
    selectedRecord.value = rows.length > 0 ? rows[0] : null
  }
}

const handleTableChange = (pagination, filters, sorter, extra) => {
  if (extra.action === 'selectRow' && extra.selectedRows.length > 0) {
    selectedRecord.value = extra.selectedRows[0]
  }
}

// 弹窗相关
const modalVisible = ref(false)
const modalLoading = ref(false)
const isEdit = ref(false)
const formRef = ref(null)
const form = reactive({
  id: null,
  title: '',
  merchant_name: '',
  start_time: null,
  end_time: null,
  budget: 0,
  status: 'draft',
  description: ''
})
const rules = {
  title: [{ required: true, message: '请输入活动名称' }],
  merchant_name: [{ required: true, message: '请选择收款商户' }],
  start_time: [{ required: true, message: '请选择开始时间' }],
  end_time: [{ required: true, message: '请选择结束时间' }],
  budget: [{ required: true, message: '请输入活动预算' }]
}

// 图片预览
const previewVisible = ref(false)
const previewImage = ref('')
const currentEditRecord = ref(null)

// 海报编辑
const posterVisible = ref(false)
const posterUrl = ref('')
const currentPosterRecord = ref(null)

// 统计弹窗
const statsModalVisible = ref(false)
const currentRecord = ref(null)
const selectedRecord = ref(null)

// 表格列定义
const columns = [
  { title: '首图', key: 'coverImage', width: 60, slots: { customRender: 'coverImage' } },
  { title: '活动状态', key: 'status', width: 120, slots: { customRender: 'status' } },
  { title: '活动信息', key: 'info', width: 200, slots: { customRender: 'info' } },
  { title: '活动时间', key: 'time', width: 180, slots: { customRender: 'time' } },
  { title: '基本数据', key: 'basicData', width: 180, slots: { customRender: 'basicData' } },
  { title: '结算数据', key: 'settleData', width: 250, slots: { customRender: 'settleData' } },
  { title: '其他功能', key: 'otherFunc', width: 150, slots: { customRender: 'otherFunc' } },
  { title: '解冻时间', key: 'unfreezeTime', width: 100, slots: { customRender: 'unfreezeTime' } }
]

// 计算解冻时间（结束时间+7天）
const calculateUnfreezeTime = (endTime) => {
  return dayjs(endTime).add(7, 'day').format('YYYY-MM-DD HH:mm:ss')
}

const loadData = () => {
  loading.value = true
  setTimeout(() => {
    tableData.value = [
      {
        id: 1,
        cover_image: '',
        poster_url: '',
        campaign_id: 'A2026011160273',
        title: '瑞颜阁美容养生会所 制定美丽 专业呵护 VIP内购会限量秒杀',
        register_url: 'https://example.com/register/A2026011160273',
        merchant_name: '双美拓客1718143771',
        start_time: '2026-01-12 00:00:00',
        end_time: '2026-01-18 05:59:59',
        status: 'ended',
        views: 449,
        participates: 98,
        registrations: 48,
        payments: 44,
        offline: 0,
        revenue: 13156.00,
        fee: 78.93,
        commission: 650,
        redPacket: 0,
        withdraw: 0,
        balance: 12427.07,
        unfreeze_status: 'pending',
        unfreeze_time: calculateUnfreezeTime('2026-01-18 05:59:59')
      },
      {
        id: 2,
        cover_image: '',
        poster_url: '',
        campaign_id: 'A2026010772128',
        title: 'U·娜调肤会所年终答谢会福利299元限时秒杀上万元福利大礼',
        register_url: 'https://example.com/register/A2026010772128',
        merchant_name: '双美拓客1718143771',
        start_time: '2026-01-08 00:00:00',
        end_time: '2026-01-14 23:59:59',
        status: 'ended',
        views: 14,
        participates: 5,
        registrations: 0,
        payments: 0,
        offline: 0,
        revenue: 0.00,
        fee: 0.00,
        commission: 0,
        redPacket: 0,
        withdraw: 0,
        balance: 0.00,
        unfreeze_status: 'pending',
        unfreeze_time: calculateUnfreezeTime('2026-01-14 23:59:59')
      },
      {
        id: 3,
        cover_image: '',
        poster_url: '',
        campaign_id: 'A2025121357460',
        title: '【阳明医美】冬季宠粉盛典 680元撬动万元美丽',
        register_url: 'https://example.com/register/A2025121357460',
        merchant_name: '双美拓客1718143771',
        start_time: '2025-12-14 00:00:00',
        end_time: '2025-12-20 14:59:59',
        status: 'ended',
        views: 577,
        participates: 93,
        registrations: 49,
        payments: 44,
        offline: 0,
        revenue: 29920.00,
        fee: 179.52,
        commission: 2200,
        redPacket: 0,
        withdraw: 0,
        balance: 27540.48,
        unfreeze_status: 'pending',
        unfreeze_time: calculateUnfreezeTime('2025-12-20 14:59:59')
      },
      {
        id: 4,
        cover_image: '',
        poster_url: '',
        campaign_id: 'A2025121134583',
        title: '【叶子.禾壹净】 双12. 爱你有我. 闺蜜同行',
        register_url: 'https://example.com/register/A2025121134583',
        merchant_name: '双美拓客1718143771',
        start_time: '2025-12-12 00:00:00',
        end_time: '2025-12-20 19:59:59',
        status: 'ended',
        views: 934,
        participates: 148,
        registrations: 119,
        payments: 114,
        offline: 0,
        revenue: 34086.00,
        fee: 204.51,
        commission: 3420,
        redPacket: 0,
        withdraw: 0,
        balance: 30461.49,
        unfreeze_status: 'pending',
        unfreeze_time: calculateUnfreezeTime('2025-12-20 19:59:59')
      },
      {
        id: 5,
        cover_image: '',
        poster_url: '',
        campaign_id: 'A2025121156402',
        title: '胭脂堂 感恩回馈 限时秒杀 VIP内购会 超值福利',
        register_url: 'https://example.com/register/A2025121156402',
        merchant_name: '双美拓客1718143771',
        start_time: '2025-12-12 00:00:00',
        end_time: '2025-12-18 06:59:59',
        status: 'ended',
        views: 214,
        participates: 63,
        registrations: 21,
        payments: 18,
        offline: 0,
        revenue: 5382.00,
        fee: 32.29,
        commission: 570,
        redPacket: 0,
        withdraw: 0,
        balance: 4779.71,
        unfreeze_status: 'unfrozen',
        unfreeze_time: null
      }
    ]
    pagination.total = 5
    loading.value = false
  }, 500)
}

const handleSearch = () => { loadData() }
const handleReset = () => { searchForm.title = ''; searchForm.merchant_id = ''; searchForm.status = ''; loadData() }

const getStatusColor = (s) => ({ draft: 'orange', active: 'green', paused: 'volcano', ended: 'red' }[s] || 'default')
const getStatusText = (s) => ({ draft: '未开始', active: '进行中', paused: '已暂停', ended: '已结束' }[s] || s)
const formatDateTime = (d) => d ? dayjs(d).format('YYYY-MM-DD HH:mm:ss') : ''

// 图片预览
const handlePreview = (record) => {
  currentEditRecord.value = record
  previewImage.value = record.cover_image || ''
  previewVisible.value = true
}

// 图片上传
const handleUpload = (file) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    previewImage.value = e.target.result
    if (currentEditRecord.value) {
      currentEditRecord.value.cover_image = e.target.result
    }
  }
  reader.readAsDataURL(file)
  return false
}

// 编辑海报
const handleEditPoster = (record) => {
  currentPosterRecord.value = record
  posterUrl.value = record.poster_url || ''
  posterVisible.value = true
}

// 海报上传
const handlePosterUpload = (file) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    posterUrl.value = e.target.result
    if (currentPosterRecord.value) {
      currentPosterRecord.value.poster_url = e.target.result
    }
    message.success('海报上传成功')
  }
  reader.readAsDataURL(file)
  return false
}

// 复制注册链接
const handleCopyLink = (record) => {
  const url = record.register_url || `https://example.com/register/${record.campaign_id}`
  navigator.clipboard.writeText(url).then(() => {
    message.success('注册链接已复制到剪贴板')
  }).catch(() => {
    message.error('复制失败，请手动复制')
  })
}

// 切换激活状态
const handleToggleStatus = (record) => {
  const newStatus = record.status === 'active' ? 'paused' : 'active'
  record.status = newStatus
  message.success(newStatus === 'active' ? '已激活' : '已禁用')
}

// 解冻
const handleUnfreeze = (record) => {
  if (record.status !== 'ended') {
    message.warning('只能对已结束的活动进行解冻')
    return
  }
  if (record.unfreeze_status === 'unfrozen') {
    message.info('该活动已经解冻')
    return
  }
  Modal.confirm({
    title: '确认解冻',
    content: `确定要解冻活动"${record.title}"的分账吗？解冻后余额将可提现。`,
    okText: '确认解冻',
    cancelText: '取消',
    onOk: () => {
      record.unfreeze_status = 'unfrozen'
      record.unfreeze_time = null
      message.success('解冻成功，余额已可提现')
    }
  })
}

const showCreateModal = () => {
  isEdit.value = false
  Object.assign(form, { id: null, title: '', merchant_name: '', start_time: null, end_time: null, budget: 0, status: 'draft', description: '' })
  modalVisible.value = true
}

const handleEdit = (record) => {
  isEdit.value = true
  Object.assign(form, {
    id: record.id,
    title: record.title,
    merchant_name: record.merchant_name,
    start_time: dayjs(record.start_time),
    end_time: dayjs(record.end_time),
    budget: record.budget || 0,
    status: record.status,
    description: record.description || ''
  })
  modalVisible.value = true
}

const handleSubmit = async () => {
  modalLoading.value = true
  setTimeout(() => {
    modalLoading.value = false
    modalVisible.value = false
    message.success(isEdit.value ? '活动更新成功' : '活动创建成功')
    loadData()
  }, 1000)
}

const handleViewData = (record) => {
  currentRecord.value = record
  statsModalVisible.value = true
}

// 导出Excel
const handleExport = () => {
  const exportData = tableData.value.map(item => ({
    '活动编号': item.campaign_id,
    '活动标题': item.title,
    '收款商户': item.merchant_name,
    '活动状态': getStatusText(item.status),
    '开始时间': formatDateTime(item.start_time),
    '结束时间': formatDateTime(item.end_time),
    '浏览': item.views,
    '参与': item.participates,
    '报名': item.registrations,
    '支付': item.payments,
    '线下': item.offline,
    '收款': item.revenue,
    '手续费': item.fee,
    '佣金': item.commission,
    '红包': item.redPacket,
    '提现': item.withdraw,
    '余额': item.balance,
    '解冻时间': formatDateTime(item.unfreeze_time)
  }))

  const ws = XLSX.utils.json_to_sheet(exportData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '活动列表')
  XLSX.writeFile(wb, `活动列表_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  message.success('导出成功')
}

onMounted(() => { loadData() })
</script>

<style scoped>
.campaign-page { padding: 24px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }
.search-card { margin-bottom: 16px; }

/* 表格单元格样式 */
.cover-image { width: 60px; height: 60px; border-radius: 4px; overflow: hidden; cursor: pointer; }
.cover-image img { width: 100%; height: 100%; object-fit: cover; }
.cover-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #f5f5f5; color: #d9d9d9; font-size: 20px; }

.status-cell { font-size: 12px; }
.campaign-id { margin-bottom: 4px; }

.info-cell { font-size: 12px; }
.info-cell .campaign-title { font-weight: 500; margin-bottom: 4px; line-height: 1.4; }
.info-cell .register-link { margin-bottom: 2px; }
.info-cell .merchant-name { color: #666; }

.time-cell { font-size: 12px; }
.time-cell > div { margin-bottom: 2px; }
.time-status { color: #666; }

.data-row { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; }
.data-row span { white-space: nowrap; }

.other-func-cell { display: flex; flex-direction: column; gap: 4px; }
.other-func-cell .func-row { display: flex; gap: 8px; }

.unfreeze-time { font-size: 12px; color: #666; }

/* 表格和操作面板布局 */
.table-wrapper {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.table-card {
  flex: 1;
  min-width: 0;
}

/* 右侧固定操作面板 */
.action-panel-fixed {
  width: 160px;
  flex-shrink: 0;
  position: sticky;
  top: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.action-panel-fixed :deep(.ant-card-head) {
  background: #1890ff;
  color: white;
  min-height: 40px;
}

.action-panel-fixed :deep(.ant-card-head-title) {
  padding: 8px 0;
  color: white;
}

.panel-title {
  font-weight: 600;
  font-size: 14px;
}

.panel-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 8px 0;
}

.panel-content :deep(.ant-btn) {
  margin: 0;
}

.action-panel-empty {
  height: 150px;
}

.empty-tip {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.empty-tip p {
  margin: 0;
  font-size: 14px;
}

.preview-container { text-align: center; }
.preview-image { max-width: 100%; max-height: 400px; }

.poster-editor { padding: 10px 0; }
.poster-preview { text-align: center; min-height: 200px; display: flex; align-items: center; justify-content: center; }
.poster-preview img { max-width: 100%; max-height: 400px; border-radius: 8px; }
.poster-placeholder { padding: 40px; background: #fafafa; border-radius: 8px; text-align: center; color: #999; }
.poster-info { margin: 16px 0; }
.poster-upload { margin-top: 16px; }
.poster-upload p { margin-bottom: 8px; color: #666; }
.upload-tip { font-size: 12px; color: #999; margin-top: 8px; }
</style>
