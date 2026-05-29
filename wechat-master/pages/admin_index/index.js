// pages/home/home.js
const api = require('../../utils/api');

Page({
  data: {
    isAdmin: false,
    tenantName: '',
    tenantId: '',
    searchValue: '',
    currentTime: '',
    greeting: '你好',
    functions: [],
    statsData: {
      participants: 0,
      collectionAmount: '0.00',
      viewCount: 0,
      fee: '0.00',
      shareCount: 0,
      redPacketAmount: '0.00',
      onlineOrders: 0,
      withdrawn: '0.00',
      offlineOrders: 0,
      remainingBalance: '0.00'
    }
  },

  onLoad: function (options) {
    console.log('首页页面加载');
    this.checkUserRole();
    wx.setNavigationBarTitle({ title: '首页' });
    this.loadUserInfo();
    this.loadStatistics();
    this.updateCurrentTime();
    this.timeInterval = setInterval(() => {
      this.updateCurrentTime();
    }, 1000);
  },

  onShow() {
    this.checkUserRole();
    this.setTabBar();
  },

  checkUserRole: function() {
    const userInfo = wx.getStorageSync('userInfo');
    const type = wx.getStorageSync('type');
    const role = userInfo?.role;
    const isAdmin = (type === 'admin' || role === 'admin' || role === 'super_admin');
    const tenantName = wx.getStorageSync('switchTenantName') || wx.getStorageSync('tenantName') || '';
    this.setData({ isAdmin: isAdmin, tenantName: tenantName, tenantId: userInfo?.tenant_id || '' });
  },

  /**
   * 加载统计数据
   */
  loadStatistics: function () {
    api.getDashboardStatistics().then(res => {
      console.log('统计数据:', res);
      this.setData({
        statsData: {
          participants: res.participants || 0,
          collectionAmount: res.collectionAmount || '0.00',
          viewCount: res.viewCount || 0,
          fee: res.fee || '0.00',
          shareCount: res.shareCount || 0,
          redPacketAmount: res.redPacketAmount || '0.00',
          onlineOrders: res.onlineOrders || 0,
          withdrawn: res.withdrawn || '0.00',
          offlineOrders: res.offlineOrders || 0,
          remainingBalance: res.remainingBalance || '0.00'
        }
      });
    }).catch(err => {
      console.error('加载统计数据失败:', err);
    });
  },
  setTabBar: function(){
    if (typeof this.getTabBar === 'function' &&
    this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide: function () {
    console.log('首页页面隐藏');
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload: function () {
    console.log('首页页面卸载');

    // 清除定时器
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus: function () {
    const app = getApp();
    if (!app.globalData || !app.globalData.userInfo || !app.globalData.userInfo.isLoggedIn) {
      console.log('用户未登录，跳转到登录页');
      wx.redirectTo({
        url: '/pages/login/login',
        fail: function () {
          wx.showToast({
            title: '请先登录',
            icon: 'none'
          });
        }
      });
      return false;
    }
    return true;
  },

  /**
   * 加载用户信息
   */
  loadUserInfo: function () {
    const app = getApp();

    // 先检查全局数据
    if (app && app.globalData && app.globalData.userInfo) {
      const userInfo = app.globalData.userInfo;
      const isAdmin = userInfo.role === 'admin';

      this.setData({
        userInfo: userInfo,
        isAdmin: isAdmin
      });

      console.log('从全局数据加载用户信息:', userInfo);
    } else {
      // 如果全局数据中没有，尝试从本地存储获取
      try {
        const userInfo = wx.getStorageSync('userInfo');
        if (userInfo) {
          const isAdmin = userInfo.role === 'admin';

          this.setData({
            userInfo: userInfo,
            isAdmin: isAdmin
          });

          console.log('从本地存储加载用户信息:', userInfo);

          // 更新全局数据
          if (app) {
            app.globalData = app.globalData || {};
            app.globalData.userInfo = userInfo;
          }
        } else {
          // 如果没有用户信息，用户未登录
          console.log('用户未登录，跳转到登录页');
          this.redirectToLogin();
        }
      } catch (error) {
        console.error('从本地存储获取用户信息失败:', error);
        this.redirectToLogin();
      }
    }
  },

  /**
   * 跳转到登录页
   */
  redirectToLogin: function () {
    wx.redirectTo({
      url: '/pages/login/login',
      fail: function (error) {
        console.error('跳转到登录页失败:', error);
        wx.showToast({
          title: '请先登录',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  /**
   * 更新当前时间 & 问候语
   */
  updateCurrentTime: function () {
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

  /**
   * 跳转到目标页面
   * 通用跳转函数，处理所有功能跳转
   */
  goToTargetPage: function (e) {
    const url = e.currentTarget.dataset.url;
    console.log('跳转到页面:', url);

    if (!url) {
      console.log('页面URL为空');
      return;
    }

    wx.navigateTo({
      url: url,
      success: function () {
        console.log('跳转成功:', url);
      },
      fail: function (error) {
        console.error('跳转失败:', url, error);

        // 如果页面不存在，显示提示
        if (error.errMsg.includes('fail')) {
          wx.showToast({
            title: '页面开发中',
            icon: 'none',
            duration: 1500
          });
        }
      }
    });
  },

  /**
   * 跳转到我的订单页面
   */
  goToMyOrders: function () {
    wx.navigateTo({
      url: '/pages/my_orders/index',
      success: function () {
        console.log('跳转成功: 我的订单');
      },
      fail: function (error) {
        console.error('跳转失败:', error);
        wx.showToast({
          title: '页面加载失败',
          icon: 'none',
          duration: 1500
        });
      }
    });
  },

  /**
   * 跳转到浏览记录页面
   */
  goToBrowseLogs: function () {
    wx.navigateTo({
      url: '/pages/browse_logs/index',
      success: function () {
        console.log('跳转成功: 浏览记录');
      },
      fail: function (error) {
        console.error('跳转失败:', error);
        wx.showToast({
          title: '页面加载失败',
          icon: 'none',
          duration: 1500
        });
      }
    });
  },

  /**
   * 跳转到权限设置页面
   */
  goToAdminSettings: function () {
    wx.navigateTo({
      url: '/pages/admin_settings/index',
      success: function () {
        console.log('跳转成功: 权限设置');
      },
      fail: function (error) {
        console.error('跳转失败:', error);
        wx.showToast({
          title: '页面加载失败',
          icon: 'none',
          duration: 1500
        });
      }
    });
  },

  /**
   * 搜索输入事件处理
   */
  onSearchInput: function (e) {
    this.setData({
      searchValue: e.detail.value
    });
  },

  /**
   * 清除搜索内容
   */
  clearSearch: function () {
    this.setData({
      searchValue: ''
    });
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh: function () {
    console.log('首页下拉刷新');

    // 重新加载用户信息
    this.loadUserInfo();

    // 重新加载统计数据
    this.loadStatistics();

    // 停止下拉刷新
    setTimeout(() => {
      wx.stopPullDownRefresh();
      wx.showToast({
        title: '刷新成功',
        icon: 'success',
        duration: 1500
      });
    }, 1000);
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function () {
    return {
      title: '首页',
      path: '/pages/home/home'
    };
  },

  goTestPay() {
    wx.navigateTo({ url: '/pages/test_pay/index' });
  }
});