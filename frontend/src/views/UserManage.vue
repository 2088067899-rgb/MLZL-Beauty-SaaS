<template>
  <div class="user-page">
    <div class="page-header">
      <h2>用户管理</h2>
      <p>管理系统用户和权限</p>
    </div>
    
    <a-card>
      <a-table :columns="columns" :data-source="tableData" :pagination="pagination" row-key="id">
        <template #status="{ text }">
          <a-tag :color="text === 'active' ? 'green' : 'red'">
            {{ text === 'active' ? '激活' : '禁用' }}
          </a-tag>
        </template>
        <template #role="{ text }">
          <a-tag :color="text === 'admin' ? 'blue' : text === 'merchant' ? 'purple' : 'default'">
            {{ text === 'admin' ? '管理员' : text === 'merchant' ? '商户' : '用户' }}
          </a-tag>
        </template>
        <template #action>
          <a-space>
            <a-button size="small" type="link">编辑</a-button>
            <a-button size="small" danger type="link">删除</a-button>
          </a-space>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'

const columns = [
  { title: '用户名', dataIndex: 'username', width: 150 },
  { title: '昵称', dataIndex: 'nickname', width: 150 },
  { title: '角色', dataIndex: 'role', width: 100, slots: { customRender: 'role' } },
  { title: '状态', dataIndex: 'status', width: 100, slots: { customRender: 'status' } },
  { title: '创建时间', dataIndex: 'created_at', width: 180 },
  { title: '操作', key: 'action', width: 150, slots: { customRender: 'action' } }
]

const tableData = ref([
  { id: 1, username: 'admin', nickname: '管理员', role: 'admin', status: 'active', created_at: '2024-01-01 10:00:00' },
  { id: 2, username: 'shuangmei', nickname: '双美拓客', role: 'merchant', status: 'active', created_at: '2024-01-02 10:00:00' },
  { id: 3, username: 'ruiyan', nickname: '瑞颜阁', role: 'merchant', status: 'active', created_at: '2024-01-03 10:00:00' }
])

const pagination = reactive({ current: 1, pageSize: 10, total: 3 })
</script>

<style scoped>
.user-page { padding: 24px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }
</style>
