// pages/admin_my/index.js
const app = getApp()

Page({
  data: {
    userInfo: {
      nickname: '',
      username: '',
      avatar: '',
      vip: false
    },
    tenantName: '',
    stats: {
      balance: '0.00',
      commission: '0.00',
      points: '0',
      coupons: '0'
    }
  },

  onLoad(options) {
    this.loadUserInfo()
  },

  onShow() {
    this.setTabBar()
    this.loadUserInfo()
  },

  setTabBar() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      })
    }
  },

  loadUserInfo() {
    try {
      const userInfo = wx.getStorageSync('userInfo') || {}
      const tenantName = wx.getStorageSync('switchTenantName') || wx.getStorageSync('tenantName') || '';
      this.setData({
        userInfo: {
          nickname: userInfo.nickname || '未设置昵称',
          username: userInfo.username || '-',
          avatar: userInfo.avatar || '',
          vip: userInfo.vip || false
        },
        tenantName: tenantName
      })
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  },

  handleEditProfile() {
    wx.navigateTo({
      url: '/pages/edit_profile/index'
    })
  },

  handleMenuTap(e) {
    const type = e.currentTarget.dataset.type
    console.log('handleMenuTap type:', type);
    
    if (type === 'settings') {
      wx.navigateTo({
        url: '/pages/admin_settings/index'
      });
      return;
    }
    
    if (type === 'store') {
      wx.navigateTo({
        url: '/pages/store_management/index'
      });
      return;
    }
    
    const menuMap = {
      wallet: { title: '我的钱包' },
      address: { title: '收货地址' },
      customer: { title: '联系客服' },
      feedback: { title: '意见反馈' },
      about: { title: '关于我们' }
    }

    const menu = menuMap[type]
    if (!menu) return

    wx.showToast({
      title: menu.title + '功能开发中',
      icon: 'none',
      duration: 2000
    })
  },

  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除用户信息
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('token')
          wx.removeStorageSync('savedAccount')
          
          // 跳转到登录页
          wx.reLaunch({
            url: '/pages/login/index'
          })
        }
      }
    })
  },

  onPullDownRefresh() {
    this.loadUserInfo()
    setTimeout(() => {
      wx.stopPullDownRefresh()
      wx.showToast({
        title: '刷新成功',
        icon: 'success',
        duration: 1500
      })
    }, 1000)
  }
})
