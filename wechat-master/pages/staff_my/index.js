// pages/staff_my/index.js
const app = getApp()
const api = require('../../utils/api')
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    userInfo: {
      nickname: '',
      username: '',
      avatar: '',
      vip: false
    },
    stats: {
      balance: '0.00',
      commission: '0.00',
      points: '0',
      coupons: '0'
    },
    inviteCode: '',
    rebateBalance: '0.00',
    loadingInviteCode: false
  },

  onLoad(options) {
    wx.hideHomeButton();
    this.loadUserInfo()
    this.loadInviteCode()
    this.loadRebateBalance()
  },

  onShow() {
    this.loadUserInfo()
    this.setTabBar()
    this.loadInviteCode()
    this.loadRebateBalance()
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
      this.setData({
        userInfo: {
          nickname: userInfo.nickname || '未设置昵称',
          username: userInfo.username || '-',
          avatar: userInfo.avatar || '',
          vip: userInfo.vip || false
        }
      })
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  },

  loadInviteCode() {
    this.setData({ loadingInviteCode: true })
    api.getInviteCode().then(res => {
      this.setData({
        inviteCode: res.invite_code || '',
        loadingInviteCode: false
      })
    }).catch(err => {
      console.error('获取邀请码失败:', err)
      this.setData({ loadingInviteCode: false })
    })
  },

loadRebateBalance() {
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) {
      this.setData({ rebateBalance: '0.00', 'stats.balance': '0.00' });
      return;
    }
    
    const staffId = userInfo.id;
    const self = this;
    
    wx.request({
      url: `${BASE_URL}/staff-stats/${staffId}`,
      method: 'GET',
      success: function(res) {
        console.log('[staff_my] balance response:', res.statusCode, res.data);
        if (res.statusCode === 200 && res.data) {
          const reward = (Number(res.data.promotion_reward) || 0).toFixed(2);
          self.setData({
            rebateBalance: reward,
            'stats.balance': reward
          });
        }
      },
      fail: function(err) {
        console.error('[staff_my] balance fail:', err);
        self.setData({ rebateBalance: '0.00', 'stats.balance': '0.00' });
      }
    });
  },

  copyInviteCode(e) {
    const code = e.currentTarget.dataset.code
    wx.setClipboardData({
      data: code,
      success: () => {
        wx.showToast({
          title: '邀请码已复制',
          icon: 'success'
        })
      }
    })
  },

  handleEditProfile() {
    wx.navigateTo({
      url: '/pages/edit_profile/index'
    })
  },

  handleMenuTap(e) {
    const type = e.currentTarget.dataset.type
    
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
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('token')
          wx.removeStorageSync('savedAccount')
          wx.removeStorageSync('type')
          
          wx.reLaunch({
            url: '/pages/login/index'
          })
        }
      }
    })
  },

  onPullDownRefresh() {
    this.loadUserInfo()
    this.loadInviteCode()
    this.loadRebateBalance()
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
