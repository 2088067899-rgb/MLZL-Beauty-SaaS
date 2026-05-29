const api = require('../../utils/api');
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    isStaff: true,
    searchValue: '',
    currentTime: '',
    greeting: '你好',
    targetProgress: 68,
    statsData: {
      shareCount: 0,
      viewCount: 0,
      directReferrals: 0,
      onlineOrders: 0,
      offlineOrders: 0,
      promotionReward: '0.00',
      totalRebate: '0.00',
      rebateCount: 0
    },
    lastUpdateTime: ''
  },

  onLoad: function(options) {
    wx.setNavigationBarTitle({
      title: '员工首页'
    });
    wx.hideHomeButton();
    this.loadUserInfo();
    this.loadStatistics();
    this.loadRebateData();
    this.updateCurrentTime();
    this.timeInterval = setInterval(() => {
      this.updateCurrentTime();
    }, 1000);
    this.startRealTimeUpdate();
  },

  onShow: function() {
    this.loadUserInfo();
    this.loadStatistics();
    this.loadRebateData();
    this.setTabBar();
  },

  setTabBar: function() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      });
    }
  },

  startRealTimeUpdate: function() {
    if (this.realtimeInterval) {
      clearInterval(this.realtimeInterval);
    }
    this.realtimeInterval = setInterval(() => {
      this.loadStatistics(true);
      this.loadRebateData(true);
    }, 30000);
  },

  loadUserInfo: function() {
    const app = getApp();
    if (app && app.globalData && app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo
      });
    } else {
      try {
        const userInfo = wx.getStorageSync('userInfo');
        if (userInfo) {
          this.setData({
            userInfo: userInfo
          });
        }
      } catch (error) {
        console.error('获取用户信息失败:', error);
      }
    }
  },

  loadStatistics: function(silent = false) {
    const userInfo = this.data.userInfo;
    console.log('[staff_index] loadStatistics userInfo:', userInfo);
    if (!userInfo || !userInfo.id) {
      console.log('[staff_index] userInfo is empty, trying from storage');
      userInfo = wx.getStorageSync('userInfo');
      console.log('[staff_index] from storage:', userInfo);
    }
    if (!userInfo || !userInfo.id) return;

    const staffId = userInfo.id;
    console.log('[staff_index] requesting staffId:', staffId);
    const self = this;
    
    wx.request({
      url: `${BASE_URL}/staff-stats/${staffId}`,
      method: 'GET',
      success: function(res) {
        console.log('[staff_index] response:', res.statusCode, res.data);
        if (res.statusCode === 200 && res.data) {
          const promoReward = (Number(res.data.promotion_reward) || 0).toFixed(2);
          self.setData({
            'statsData.shareCount': res.data.share_count || 0,
            'statsData.viewCount': res.data.view_count || 0,
            'statsData.directReferrals': res.data.participate_count || 0,
            'statsData.onlineOrders': res.data.paid_order_count || 0,
            'statsData.offlineOrders': res.data.completed_order_count || 0,
            'statsData.promotionReward': promoReward,
            'statsData.totalRebate': promoReward,
            'statsData.rebateCount': res.data.order_count || 0,
            lastUpdateTime: new Date().toLocaleTimeString()
          });
          console.log('[staff_index] promotionReward set to:', promoReward);
        }
      },
      fail: function(err) {
        console.error('[staff_index] request failed:', err);
      }
    });
  },

  loadRebateData: function(silent = false) {
  },

  updateCurrentTime: function() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const hour = now.getHours();

    let greeting = '你好';
    if (hour >= 5 && hour < 12) {
      greeting = '早上好';
    } else if (hour >= 12 && hour < 14) {
      greeting = '中午好';
    } else if (hour >= 14 && hour < 18) {
      greeting = '下午好';
    } else if (hour >= 18 && hour < 22) {
      greeting = '晚上好';
    } else {
      greeting = '夜深了';
    }

    this.setData({
      currentTime: `${hours}:${minutes}:${seconds}`,
      greeting: greeting
    });
  },

  goToTargetPage: function(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;

    wx.navigateTo({
      url: url,
      fail: function() {
        wx.showToast({
          title: '页面开发中',
          icon: 'none'
        });
      }
    });
  },

  goToBrowseLogs: function() {
    wx.navigateTo({
      url: '/pages/browse_logs/index',
      fail: function() {
        wx.showToast({
          title: '页面开发中',
          icon: 'none'
        });
      }
    });
  },

  onPullDownRefresh: function() {
    this.loadUserInfo();
    this.loadStatistics();
    this.loadRebateData();
    setTimeout(() => {
      wx.stopPullDownRefresh();
      wx.showToast({
        title: '刷新成功',
        icon: 'success',
        duration: 1500
      });
    }, 1000);
  },

  onUnload: function() {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
    if (this.realtimeInterval) {
      clearInterval(this.realtimeInterval);
    }
  },

  onShareAppMessage: function() {
    return {
      title: '员工端首页',
      path: '/pages/staff_index/index'
    };
  }
});
