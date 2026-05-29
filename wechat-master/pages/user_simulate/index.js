const api = require('../../utils/api');
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    selectedCampaign: null,
    inviteCode: '',
    simulating: false,
    result: null,
    step: 0
  },

  onLoad: function(options) {
    if (options.campaignId) {
      wx.request({
        url: `${BASE_URL}/campaigns/${options.campaignId}`,
        method: 'GET',
        success: (res) => {
          if (res.statusCode === 200 && res.data) {
            this.setData({ selectedCampaign: res.data });
          }
        }
      });
    }
    
    if (options.inviteCode) {
      this.setData({ inviteCode: options.inviteCode });
    } else {
      this.loadCurrentStaffInfo();
    }
  },

  loadCurrentStaffInfo: function() {
    let userInfo = wx.getStorageSync('userInfo');
    const token = wx.getStorageSync('token');
    
    if (!userInfo || !userInfo.id) {
      userInfo = { id: 'staff_' + Date.now(), nickname: '员工' };
      wx.setStorageSync('userInfo', userInfo);
    }
    this.setData({ userInfo: userInfo });
    
    if (token) {
      api.getInviteCode().then(res => {
        if (res.invite_code) {
          this.setData({ inviteCode: res.invite_code });
        } else {
          wx.showToast({ title: '请先登录员工账号', icon: 'none' });
        }
      }).catch(err => {
        console.error('获取员工邀请码失败:', err);
      });
    } else {
      wx.showToast({ title: '请先登录员工账号', icon: 'none' });
    }
  },

  simulateUserJoin: function() {
    const { selectedCampaign, inviteCode } = this.data;
    
    if (!selectedCampaign) {
      wx.showToast({ title: '请选择活动', icon: 'none' });
      return;
    }

    if (!inviteCode) {
      wx.showToast({ title: '专属码不存在', icon: 'none' });
      return;
    }

    this.setData({ simulating: true, step: 1 });
    wx.showLoading({ title: '模拟中...' });

    const mockUserId = 'mock_user_' + Date.now();
    const self = this;
    
    wx.request({
      url: `${BASE_URL}/orders/create`,
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      timeout: 30000,
      data: {
        campaign_id: selectedCampaign.id,
        user_id: mockUserId,
        amount: selectedCampaign.price || selectedCampaign.budget || 0,
        invite_code: inviteCode
      },
      success: function(res) {
        console.log('[创建订单] 状态:', res.statusCode, '数据:', res.data);
        if (res.statusCode === 200 || res.statusCode === 201) {
          const order = res.data;
          self.doPayOrder(order, inviteCode);
        } else {
          wx.hideLoading();
          wx.showToast({ title: '创建订单失败', icon: 'none' });
          self.setData({ simulating: false, step: 0 });
        }
      },
      fail: function(err) {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
        console.error('[创建订单] 失败:', err);
        self.setData({ simulating: false, step: 0 });
      }
    });
  },

  doPayOrder: function(order, inviteCode) {
    const self = this;
    console.log('[开始支付] 订单号:', order.order_no);
    
    wx.request({
      url: `${BASE_URL}/orders/pay/${order.order_no}`,
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      timeout: 30000,
      data: {},
      success: function(res) {
        console.log('[支付] 状态:', res.statusCode, '数据:', res.data);
        if (res.statusCode === 200 || res.statusCode === 201) {
          self.showSuccess(order, inviteCode);
        } else {
          wx.hideLoading();
          wx.showToast({ title: '支付失败: ' + res.statusCode, icon: 'none' });
          self.setData({ simulating: false, step: 0 });
        }
      },
      fail: function(err) {
        wx.hideLoading();
        wx.showToast({ title: '支付请求失败', icon: 'none' });
        console.error('[支付] 失败:', err);
        self.setData({ simulating: false, step: 0 });
      }
    });
  },

  showSuccess: function(order, inviteCode) {
    this.setData({
      simulating: false,
      step: 4,
      result: {
        order_no: order.order_no,
        status: 'paid',
        staff_name: order.staff_name || '未知员工',
        invite_code: inviteCode
      }
    });
    wx.hideLoading();
    wx.showToast({
      title: '模拟成功！',
      icon: 'success',
      duration: 3000
    });
  },

  resetSimulation: function() {
    this.setData({
      result: null,
      step: 0,
      simulating: false
    });
  }
});