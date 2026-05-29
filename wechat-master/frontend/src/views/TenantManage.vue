<template>
  <div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <h2 style="margin:0">租户管理</h2>
      <a-button type="primary" @click="showCreate = true">新建租户</a-button>
    </div>

    <a-table :columns="columns" :dataSource="tenants" rowKey="id" :loading="loading" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'subscription_status'">
          <a-tag :color="record.subscription_status === 'active' ? 'green' : 'red'">
            {{ record.subscription_status === 'active' ? '使用中' : record.subscription_status === 'expired' ? '已过期' : '已暂停' }}
          </a-tag>
        </template>
        <template v-if="column.key === 'subscription_end'">
          {{ record.subscription_end || '-' }}
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a @click="openRenew(record)">续费</a>
            <a @click="openResetPwd(record, 'web')">重置Web密码</a>
            <a @click="openResetPwd(record, 'mp')">重置小程序密码</a>
            <a @click="showDetail(record)">详情</a>
            <a-popconfirm title="确定停用该租户？" @confirm="doDelete(record.id)">
              <a style="color:red">停用</a>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 新建/编辑租户 -->
    <a-modal v-model:open="showCreate" title="新建租户" @ok="doCreate" :confirmLoading="saving">
      <a-form :model="form" layout="vertical">
        <a-form-item label="公司名称" required><a-input v-model:value="form.name" /></a-form-item>
        <a-form-item label="联系人"><a-input v-model:value="form.contact_person" /></a-form-item>
        <a-form-item label="联系电话"><a-input v-model:value="form.contact_phone" /></a-form-item>
        <a-form-item label="联系邮箱"><a-input v-model:value="form.contact_email" /></a-form-item>
        <a-form-item label="地址"><a-input v-model:value="form.address" /></a-form-item>
        <a-form-item label="到期时间" required><a-date-picker v-model:value="form.subscription_end" style="width:100%" /></a-form-item>
        <a-form-item label="最大员工数"><a-input-number v-model:value="form.max_staff_count" :min="0" style="width:100%" /></a-form-item>
        <a-form-item label="最大活动数"><a-input-number v-model:value="form.max_campaign_count" :min="0" style="width:100%" /></a-form-item>
        <a-form-item label="备注"><a-textarea v-model:value="form.description" :rows="2" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 创建结果 -->
    <a-modal v-model:open="showResult" title="租户创建成功" :footer="null">
      <a-descriptions :column="1" bordered size="small">
        <a-descriptions-item label="公司名称">{{ createdTenant?.name }}</a-descriptions-item>
        <a-descriptions-item label="Web后台账号">{{ resultAccounts?.web_admin?.username }}</a-descriptions-item>
        <a-descriptions-item label="Web后台密码">{{ resultAccounts?.web_admin?.password }}</a-descriptions-item>
        <a-descriptions-item label="小程序账号">{{ resultAccounts?.mp_admin?.username }}</a-descriptions-item>
        <a-descriptions-item label="小程序密码">{{ resultAccounts?.mp_admin?.password }}</a-descriptions-item>
      </a-descriptions>
      <div style="margin-top:12px;color:red;font-size:13px">⚠ 密码仅显示一次，请立即保存</div>
    </a-modal>

    <!-- 续费 -->
    <a-modal v-model:open="showRenew" title="续费" @ok="doRenew" :confirmLoading="saving">
      <a-form layout="vertical">
        <a-form-item label="公司">{{ renewTenant?.name }}</a-form-item>
        <a-form-item label="新到期时间" required><a-date-picker v-model:value="renewEnd" style="width:100%" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 重置密码结果 -->
    <a-modal v-model:open="showPwdResult" title="密码已重置" :footer="null">
      <p><b>账号:</b> {{ pwdResult?.username }}</p>
      <p><b>新密码:</b> {{ pwdResult?.new_password }}</p>
      <p style="color:red;font-size:13px">请立即通知客户</p>
    </a-modal>

    <!-- 详情 -->
    <a-modal v-model:open="showDetailModal" title="租户详情" :footer="null" width="700px">
      <a-descriptions v-if="detailTenant" :column="2" bordered size="small">
        <a-descriptions-item label="名称">{{ detailTenant.name }}</a-descriptions-item>
        <a-descriptions-item label="联系人">{{ detailTenant.contact_person || '-' }}</a-descriptions-item>
        <a-descriptions-item label="电话">{{ detailTenant.contact_phone || '-' }}</a-descriptions-item>
        <a-descriptions-item label="邮箱">{{ detailTenant.contact_email || '-' }}</a-descriptions-item>
        <a-descriptions-item label="订阅开始">{{ detailTenant.subscription_start || '-' }}</a-descriptions-item>
        <a-descriptions-item label="订阅到期">{{ detailTenant.subscription_end || '-' }}</a-descriptions-item>
        <a-descriptions-item label="状态">{{ detailTenant.subscription_status }}</a-descriptions-item>
        <a-descriptions-item label="最大员工">{{ detailTenant.max_staff_count }}</a-descriptions-item>
        <a-descriptions-item label="创建时间" :span="2">{{ detailTenant.created_at }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'

const API = 'http://localhost:3000'
const token = () => localStorage.getItem('token')
const headers = () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${token()}` })

const loading = ref(false)
const saving = ref(false)
const tenants = ref([])
const form = reactive({ name: '', contact_person: '', contact_phone: '', contact_email: '', address: '', subscription_end: null, max_staff_count: 0, max_campaign_count: 0, description: '' })
const showCreate = ref(false)
const showResult = ref(false)
const createdTenant = ref(null)
const resultAccounts = ref(null)
const showRenew = ref(false)
const renewTenant = ref(null)
const renewEnd = ref(null)
const showPwdResult = ref(false)
const pwdResult = ref(null)
const showDetailModal = ref(false)
const detailTenant = ref(null)

const columns = [
  { title: '公司名称', dataIndex: 'name', key: 'name' },
  { title: '联系人', dataIndex: 'contact_person', key: 'contact_person' },
  { title: '联系电话', dataIndex: 'contact_phone', key: 'contact_phone' },
  { title: '订阅到期', dataIndex: 'subscription_end', key: 'subscription_end' },
  { title: '状态', key: 'subscription_status' },
  { title: '操作', key: 'action', width: 380 },
]

const loadTenants = async () => {
  loading.value = true
  try {
    const res = await fetch(`${API}/tenants`, { headers: headers() })
    const data = await res.json()
    tenants.value = Array.isArray(data) ? data : (data.data || [])
  } catch (e) { message.error('加载失败') }
  loading.value = false
}

const doCreate = async () => {
  if (!form.name) { message.warn('请输入公司名称'); return }
  saving.value = true
  try {
    const body = { ...form, subscription_end: form.subscription_end ? form.subscription_end.format('YYYY-MM-DD') : undefined }
    const res = await fetch(`${API}/tenants`, { method: 'POST', headers: headers(), body: JSON.stringify(body) })
    const data = await res.json()
    saving.value = false
    if (res.ok) {
      showCreate.value = false
      createdTenant.value = data.tenant
      resultAccounts.value = data.accounts
      showResult.value = true
      loadTenants()
      Object.assign(form, { name: '', contact_person: '', contact_phone: '', contact_email: '', address: '', subscription_end: null, max_staff_count: 0, max_campaign_count: 0, description: '' })
    } else {
      message.error(data.message || '创建失败')
    }
  } catch (e) { saving.value = false; message.error('网络错误') }
}

const openRenew = (record) => {
  renewTenant.value = record
  renewEnd.value = null
  showRenew.value = true
}

const doRenew = async () => {
  if (!renewEnd.value) { message.warn('请选择到期时间'); return }
  saving.value = true
  try {
    const end = renewEnd.value.format('YYYY-MM-DD')
    const res = await fetch(`${API}/tenants/${renewTenant.value.id}/renew`, { method: 'PUT', headers: headers(), body: JSON.stringify({ subscription_end: end }) })
    const data = await res.json()
    saving.value = false
    if (res.ok) { showRenew.value = false; loadTenants(); message.success('续费成功') }
    else { message.error(data.message || '失败') }
  } catch (e) { saving.value = false }
}

const openResetPwd = async (record, type) => {
  try {
    const res = await fetch(`${API}/tenants/${record.id}/reset-password`, { method: 'POST', headers: headers(), body: JSON.stringify({ type }) })
    const data = await res.json()
    if (res.ok) { pwdResult.value = data; showPwdResult.value = true }
    else { message.error(data.message || '失败') }
  } catch (e) { message.error('网络错误') }
}

const showDetail = async (record) => {
  try {
    const res = await fetch(`${API}/tenants/${record.id}`, { headers: headers() })
    const data = await res.json()
    detailTenant.value = data
    showDetailModal.value = true
  } catch (e) { message.error('加载失败') }
}

const doDelete = async (id) => {
  try {
    const res = await fetch(`${API}/tenants/${id}`, { method: 'DELETE', headers: headers() })
    if (res.ok) { loadTenants(); message.success('已停用') }
    else { message.error('操作失败') }
  } catch (e) { message.error('网络错误') }
}

onMounted(loadTenants)
</script>
