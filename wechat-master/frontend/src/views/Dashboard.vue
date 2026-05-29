<template>
  <div>
    <h2 style="margin-bottom:16px">仪表盘</h2>
    
    <a-row :gutter="16">
      <a-col :span="6">
        <a-card><a-statistic title="用户总数" :value="stats.user_count" /></a-card>
      </a-col>
      <a-col :span="6">
        <a-card><a-statistic title="活动数" :value="stats.campaign_count" /></a-card>
      </a-col>
      <a-col :span="6">
        <a-card><a-statistic title="订单数" :value="stats.order_count" /></a-card>
      </a-col>
      <a-col :span="6">
        <a-card><a-statistic title="交易总额" :value="stats.total_amount" prefix="¥" /></a-card>
      </a-col>
    </a-row>

    <a-row :gutter="16" style="margin-top:16px">
      <a-col :span="24">
        <a-card title="公司信息">
          <a-descriptions :column="3" v-if="tenant" bordered size="small">
            <a-descriptions-item label="公司名称">{{ tenant.name }}</a-descriptions-item>
            <a-descriptions-item label="联系人">{{ tenant.contact_person || '-' }}</a-descriptions-item>
            <a-descriptions-item label="联系电话">{{ tenant.contact_phone || '-' }}</a-descriptions-item>
            <a-descriptions-item label="订阅到期">{{ tenant.subscription_end || '-' }}</a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="tenant.subscription_status === 'active' ? 'green' : 'red'">
                {{ tenant.subscription_status === 'active' ? '使用中' : '已过期' }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="最大员工">{{ tenant.max_staff_count || '无限制' }}</a-descriptions-item>
          </a-descriptions>
          <div v-else style="text-align:center;padding:40px;color:#999">加载中...</div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'

const API = 'http://localhost:3000'
const token = () => localStorage.getItem('token')
const headers = () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${token()}` })
const user = JSON.parse(localStorage.getItem('user') || '{}')

const stats = reactive({ user_count: 0, campaign_count: 0, order_count: 0, total_amount: '0.00' })
const tenant = ref(null)

onMounted(async () => {
  if (!user.tenant_id) return
  
  try {
    const res = await fetch(`${API}/tenants/${user.tenant_id}/statistics`, { headers: headers() })
    const data = await res.json()
    Object.assign(stats, data)
  } catch (e) {}

  try {
    const res = await fetch(`${API}/tenants/${user.tenant_id}`, { headers: headers() })
    const data = await res.json()
    tenant.value = data
  } catch (e) {}
})
</script>
