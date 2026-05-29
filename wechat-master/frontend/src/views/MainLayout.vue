<template>
  <div class="layout">
    <div class="sidebar" :class="{ collapsed }">
      <div class="logo">
        <span v-if="!collapsed">优智创拓客</span>
        <span v-else>优</span>
      </div>
      <a-menu v-model:selectedKeys="selectedKeys" v-model:openKeys="openKeys" theme="dark" mode="inline" :inline-collapsed="collapsed" @click="handleMenuClick" @openChange="handleOpenChange">
        
        <!-- super_admin 菜单 -->
        <template v-if="userRole === 'super_admin'">
          <a-menu-item key="/tenants">
            <template #icon><BankOutlined /></template>
            <span>租户管理</span>
          </a-menu-item>
        </template>

        <!-- admin 菜单 -->
        <template v-if="userRole === 'admin'">
          <a-menu-item key="/dashboard">
            <template #icon><DashboardOutlined /></template>
            <span>仪表盘</span>
          </a-menu-item>
          <a-menu-item key="/staff">
            <template #icon><TeamOutlined /></template>
            <span>员工管理</span>
          </a-menu-item>

          <a-sub-menu key="campaign">
            <template #title><span><RocketOutlined /><span v-if="!collapsed">活动管理</span></span></template>
            <a-menu-item key="/campaign/list">活动列表</a-menu-item>
          </a-sub-menu>
          <a-sub-menu key="order">
            <template #title><span><ShoppingCartOutlined /><span v-if="!collapsed">订单管理</span></span></template>
            <a-menu-item key="/order/list">全部订单</a-menu-item>
          </a-sub-menu>
          <a-sub-menu key="user">
            <template #title><span><UserOutlined /><span v-if="!collapsed">用户管理</span></span></template>
            <a-menu-item key="/user/list">用户列表</a-menu-item>
          </a-sub-menu>
          <a-sub-menu key="log">
            <template #title><span><EyeOutlined /><span v-if="!collapsed">日志记录</span></span></template>
            <a-menu-item key="/browse-log/list">浏览记录</a-menu-item>
            <a-menu-item key="/audit-log/list">操作日志</a-menu-item>
          </a-sub-menu>
          <a-sub-menu key="finance">
            <template #title><span><DollarOutlined /><span v-if="!collapsed">财务管理</span></span></template>
            <a-menu-item key="/commission/list">佣金列表</a-menu-item>
            <a-menu-item key="/red-packet/list">红包列表</a-menu-item>
          </a-sub-menu>
          <a-sub-menu key="system">
            <template #title><span><SettingOutlined /><span v-if="!collapsed">系统设置</span></span></template>
            <a-menu-item key="/settings">参数配置</a-menu-item>
          </a-sub-menu>
        </template>
      </a-menu>
    </div>

    <div class="main" :style="{ marginLeft: collapsed ? '80px' : '240px' }">
      <a-layout-header class="header">
        <div class="header-left">
          <component :is="collapsed ? MenuUnfoldOutlined : MenuFoldOutlined" @click="collapsed = !collapsed" style="font-size:18px;cursor:pointer;margin-right:16px" />
          <span class="header-title">{{ userRole === 'super_admin' ? '超级管理后台' : '公司管理后台' }}</span>
        </div>
        <div class="header-right">
          <span style="margin-right:12px;color:#666;font-size:13px">{{ userName }} | {{ userRole === 'super_admin' ? '开发方' : '' }}</span>
          <a-dropdown>
            <a-space style="cursor:pointer">
              <a-avatar style="background-color:#1890ff">{{ userName?.charAt(0) || '管' }}</a-avatar>
            </a-space>
            <template #overlay>
              <a-menu>
                <a-menu-item key="logout" @click="handleLogout"><LogoutOutlined /> 退出登录</a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </a-layout-header>
      <a-layout-content class="content">
        <RouterView :key="$route.fullPath" />
      </a-layout-content>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { RocketOutlined, UserOutlined, DollarOutlined, ShoppingCartOutlined, EyeOutlined, MenuFoldOutlined, MenuUnfoldOutlined, LogoutOutlined, SettingOutlined, BankOutlined, DashboardOutlined, TeamOutlined } from '@ant-design/icons-vue'

const router = useRouter()
const route = useRoute()
const collapsed = ref(false)
const selectedKeys = ref([route.path])
const openKeys = ref(['campaign'])

const user = JSON.parse(localStorage.getItem('user') || '{}')
const userRole = computed(() => user.role || '')
const userName = computed(() => user.nickname || user.username || '')

watch(() => route.path, (newPath) => {
  selectedKeys.value = [newPath]
  const menuMap = { '/campaign/list': 'campaign', '/user/list': 'user', '/order/list': 'order', '/commission/list': 'finance', '/red-packet/list': 'finance', '/audit-log/list': 'log', '/browse-log/list': 'log', '/settings': 'system' }
  const parentKey = menuMap[newPath]
  if (parentKey && !openKeys.value.includes(parentKey)) openKeys.value = [parentKey]
})

const handleMenuClick = ({ key }) => router.push(key)
const handleOpenChange = (keys) => { openKeys.value = keys }
const handleLogout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); router.push('/login') }
</script>

<style scoped>
.layout { min-height: 100vh; }
.sidebar { width: 240px; background: #001529; color: white; position: fixed; height: 100vh; z-index: 100; transition: width 0.2s; overflow-y: auto; }
.sidebar.collapsed { width: 80px; }
.logo { height: 64px; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; border-bottom: 1px solid rgba(255,255,255,0.1); }
.main { margin-left: 240px; transition: margin-left 0.2s; }
.header { background: white; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.1); height: 64px; }
.header-left { display: flex; align-items: center; }
.header-title { font-size: 18px; font-weight: 500; }
.header-right { display: flex; align-items: center; }
.content { padding: 24px; background: #f0f2f5; min-height: calc(100vh - 64px); }
:deep(.ant-menu-dark) { background: #001529; }
:deep(.ant-menu-dark .ant-menu-inline.ant-menu-sub) { background: #000c17; }
</style>
