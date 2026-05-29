<template>
  <div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <h2 style="margin:0">员工管理</h2>
      <a-button type="primary" @click="showCreate = true">创建员工账号</a-button>
    </div>

    <a-table :columns="columns" :dataSource="users" rowKey="id" :loading="loading" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          <a-tag :color="record.role === 'admin' ? 'blue' : 'default'">{{ record.role === 'admin' ? '管理员' : '员工' }}</a-tag>
        </template>
        <template v-if="column.key === 'wechat_bound'">
          <a-tag :color="record.wechat_openid ? 'green' : 'orange'">{{ record.wechat_openid ? '已绑定' : '未绑定' }}</a-tag>
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-popconfirm title="确定拉黑该员工？" @confirm="toggleLock(record)">
              <a :style="{color: record.status === 'locked' ? 'green' : 'red'}">{{ record.status === 'locked' ? '解封' : '拉黑' }}</a>
            </a-popconfirm>
            <a-popconfirm title="确定删除该员工？" @confirm="doDelete(record.id)">
              <a style="color:red">删除</a>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 创建员工 -->
    <a-modal v-model:open="showCreate" title="创建员工账号" @ok="doCreate" :confirmLoading="saving">
      <a-form :model="form" layout="vertical">
        <a-form-item label="用户名" required><a-input v-model:value="form.username" placeholder="员工登录账号" /></a-form-item>
        <a-form-item label="密码" required><a-input v-model:value="form.password" placeholder="员工登录密码" /></a-form-item>
        <a-form-item label="昵称" required><a-input v-model:value="form.nickname" /></a-form-item>
        <a-form-item label="手机号"><a-input v-model:value="form.phone" /></a-form-item>
      </a-form>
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
const users = ref([])
const form = reactive({ username: '', password: '', nickname: '', phone: '' })
const showCreate = ref(false)

const columns = [
  { title: '用户名', dataIndex: 'username' },
  { title: '昵称', dataIndex: 'nickname' },
  { title: '手机号', dataIndex: 'phone' },
  { title: '角色', key: 'role' },
  { title: '微信绑定', key: 'wechat_bound' },
  { title: '状态', dataIndex: 'status' },
  { title: '创建时间', dataIndex: 'created_at' },
  { title: '操作', key: 'action', width: 140 },
]

const loadUsers = async () => {
  loading.value = true
  try {
    const res = await fetch(`${API}/auth/users?limit=100`, { headers: headers() })
    const data = await res.json()
    const all = data.data || data || []
    users.value = all.filter(u => u.role === 'staff')
  } catch (e) { message.error('加载失败') }
  loading.value = false
}

const doCreate = async () => {
  if (!form.username || !form.password || !form.nickname) { message.warn('请完整填写'); return }
  saving.value = true
  try {
    const res = await fetch(`${API}/auth/create-staff`, { method: 'POST', headers: headers(), body: JSON.stringify(form) })
    const data = await res.json()
    saving.value = false
    if (res.ok) { showCreate.value = false; loadUsers(); message.success('创建成功'); Object.assign(form, { username: '', password: '', nickname: '', phone: '' }) }
    else { message.error(data.message || '创建失败') }
  } catch (e) { saving.value = false }
}

const toggleLock = async (record) => {
  const action = record.status === 'locked' ? 'unlock' : 'lock'
  try {
    await fetch(`${API}/auth/users/${record.id}/${action}`, { method: 'PUT', headers: headers() })
    loadUsers()
    message.success(action === 'lock' ? '已拉黑' : '已解封')
  } catch (e) { message.error('操作失败') }
}

const doDelete = async (id) => {
  try {
    await fetch(`${API}/auth/users/${id}/delete`, { method: 'PUT', headers: headers() })
    loadUsers()
    message.success('已删除')
  } catch (e) { message.error('操作失败') }
}

onMounted(loadUsers)
</script>
