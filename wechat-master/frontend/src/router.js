import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from './views/MainLayout.vue'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: () => import('./views/Login.vue') },

  // super_admin 租户管理
  { path: '/tenants', component: MainLayout, children: [{ path: '', component: () => import('./views/TenantManage.vue') }] },

  // admin 仪表盘
  { path: '/dashboard', component: MainLayout, children: [{ path: '', component: () => import('./views/Dashboard.vue') }] },

  // admin 员工管理
  { path: '/staff', component: MainLayout, children: [{ path: '', component: () => import('./views/StaffManage.vue') }] },

  // 活动管理
  { path: '/campaign', component: MainLayout, children: [{ path: 'list', component: () => import('./views/CampaignManage.vue') }] },

  // 订单管理
  { path: '/order', component: MainLayout, children: [{ path: 'list', component: () => import('./views/OrderManage.vue') }] },

  // 用户管理
  { path: '/user', component: MainLayout, children: [{ path: 'list', component: () => import('./views/UserManage.vue') }] },

  // 浏览记录
  { path: '/browse-log', component: MainLayout, children: [{ path: 'list', component: () => import('./views/BrowseLogManage.vue') }] },

  // 佣金
  { path: '/commission', component: MainLayout, children: [{ path: 'list', component: () => import('./views/CommissionManage.vue') }] },
  
  // 红包
  { path: '/red-packet', component: MainLayout, children: [{ path: 'list', component: () => import('./views/RedPacketManage.vue') }] },

  // 日志
  { path: '/audit-log', component: MainLayout, children: [{ path: 'list', component: () => import('./views/AuditLogManage.vue') }] },

  // 设置
  { path: '/settings', component: MainLayout, children: [{ path: '', component: () => import('./views/SystemSettings.vue') }] },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  if (to.path !== '/login' && !token) {
    next('/login')
    return
  }

  if (to.path === '/login' && token) {
    if (user.role === 'super_admin') next('/tenants')
    else next('/dashboard')
    return
  }

  next()
})

export default router
