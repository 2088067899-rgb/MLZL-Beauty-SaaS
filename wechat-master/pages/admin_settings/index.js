const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    settings: {
      inviter_rebate_rate: 0.05,
      user_rebate_rate: 0.02,
      enabled: true
    },
    commission: {
      rate: 0.05
    },
    inputValues: {
      inviterRate: '0.05',
      userRate: '0.02',
      commissionRate: '0.05'
    },
    saving: false,
    loading: false
  },

  onLoad() {
    console.log('权限设置页面加载');
    this.loadSettings();
    this.loadCommissionSettings();
  },

  loadSettings() {
    console.log('加载返现设置...');
    wx.request({
      url: BASE_URL + '/rebate/settings',
      method: 'GET',
      success: (res) => {
        console.log('返现设置返回:', res.statusCode, res.data);
        if (res.statusCode === 200 && res.data) {
          this.setData({
            'settings.enabled': res.data.enabled ?? true,
            'settings.inviter_rebate_rate': res.data.inviter_rebate_rate ?? 0.05,
            'settings.user_rebate_rate': res.data.user_rebate_rate ?? 0.02
          });
        }
      },
      fail: (err) => {
        console.error('加载返现设置失败:', err);
      }
    });
  },

  loadCommissionSettings() {
    console.log('加载佣金设置...');
    wx.request({
      url: BASE_URL + '/staff-stats/settings',
      method: 'GET',
      success: (res) => {
        console.log('佣金设置返回:', res.statusCode, res.data);
        if (res.statusCode === 200 && res.data) {
          const rate = res.data.rate || 0.05;
          this.setData({
            'commission.rate': rate,
            'inputValues.commissionRate': rate.toString()
          });
        }
      },
      fail: (err) => {
        console.error('加载佣金设置失败:', err);
      }
    });
  },

  onSwitchChange(e) {
    this.setData({
      'settings.enabled': e.detail.value
    });
  },

  onInviterRateInput(e) {
    const val = e.detail.value;
    this.setData({ 
      'settings.inviter_rebate_rate': val,
      'inputValues.inviterRate': val
    });
  },

  onUserRateInput(e) {
    const val = e.detail.value;
    this.setData({ 
      'settings.user_rebate_rate': val,
      'inputValues.userRate': val
    });
  },

  onCommissionRateInput(e) {
    const val = e.detail.value;
    this.setData({ 
      'commission.rate': val,
      'inputValues.commissionRate': val
    });
    console.log('[佣金设置] 输入值:', val);
  },

  saveRebateSettings() {
    console.log('开始保存返现设置:', this.data.settings);
    wx.showLoading({ title: '保存中...' });
    
    wx.request({
      url: BASE_URL + '/rebate/settings',
      method: 'PUT',
      header: { 'Content-Type': 'application/json' },
      data: this.data.settings,
      success: (res) => {
        console.log('保存返现设置返回:', res.statusCode, res.data);
        if (res.statusCode === 200) {
          wx.showToast({ title: '返现设置已保存', icon: 'success' });
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('保存返现设置失败:', err);
        wx.showToast({ title: '网络错误', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  saveCommissionSettings() {
    let rate = this.data.commission.rate;
    if (typeof rate === 'string') {
      rate = parseFloat(rate) || 0.05;
    }
    console.log('[佣金设置] 保存, rate:', rate, 'type:', typeof rate);
    wx.showLoading({ title: '保存中...' });
    
    wx.request({
      url: BASE_URL + '/staff-stats/settings',
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: { rate: rate },
      success: (res) => {
        console.log('[佣金设置] 保存返回:', res.statusCode, res.data);
        if (res.statusCode === 200 || res.statusCode === 201) {
          wx.showToast({ title: '佣金设置已保存', icon: 'success' });
        } else {
          wx.showToast({ title: '保存失败: ' + res.statusCode, icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('[佣金设置] 保存失败:', err);
        wx.showToast({ title: '网络错误', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  onPullDownRefresh() {
    this.loadSettings();
    this.loadCommissionSettings();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 500);
  }
});