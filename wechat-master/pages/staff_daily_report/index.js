const api = require('../../utils/api');

Page({
  data: {
    userInfo: null,
    date: '',
    statistics: {
      orders: 0,
      paid_orders: 0,
      total_amount: '0.00',
      shares: 0,
      views: 0,
      promotions: 0,
      deals: 0
    },
    promotionRate: '0.0',
    dealRate: '0.0',
    loading: false,
    startDate: '',
    endDate: ''
  },

  onLoad: function() {
    const userInfo = wx.getStorageSync('userInfo');
    this.setData({ userInfo });
    this.initDate();
    this.loadStatistics();
  },

  onShow: function() {
    this.loadStatistics();
  },

  initDate: function() {
    const today = this.formatDate(new Date());
    const thirtyDaysAgo = this.formatDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
    this.setData({
      date: today,
      startDate: thirtyDaysAgo,
      endDate: today
    });
  },

  formatDate: function(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  loadStatistics: function() {
    this.setData({ loading: true });
    
    const params = {
      startDate: this.data.startDate,
      endDate: this.data.endDate
    };
    
    if (this.data.userInfo && this.data.userInfo.id) {
      params.userId = this.data.userInfo.id;
    }
    
    api.getDailyReport(params).then(res => {
      if (res.success) {
        const stats = res.data;
        const promotionRate = stats.orders > 0 ? (stats.promotions / stats.orders * 100).toFixed(1) : '0.0';
        const dealRate = stats.orders > 0 ? (stats.deals / stats.orders * 100).toFixed(1) : '0.0';
        this.setData({ 
          statistics: stats,
          promotionRate,
          dealRate,
          loading: false
        });
      } else {
        this.setData({ loading: false });
      }
    }).catch(err => {
      console.error('加载日报统计失败:', err);
      this.setData({ loading: false });
    });
  },

  onDateChange: function(e) {
    this.setData({ date: e.detail.value });
  },

  onStartDateChange: function(e) {
    this.setData({ startDate: e.detail.value });
    this.loadStatistics();
  },

  onEndDateChange: function(e) {
    this.setData({ endDate: e.detail.value });
    this.loadStatistics();
  },

  onPullDownRefresh: function() {
    this.loadStatistics();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 500);
  },

  exportReport: function() {
    const stats = this.data.statistics;
    const dateRange = `${this.data.startDate} 至 ${this.data.endDate}`;
    
    const content = [
      '优智创美容 - 员工日报',
      `日期范围: ${dateRange}`,
      '================================',
      '',
      '【订单统计】',
      `总订单数: ${stats.orders}`,
      `已支付订单: ${stats.paid_orders}`,
      `订单总额: ¥${stats.total_amount}`,
      '',
      '【互动统计】',
      `分享次数: ${stats.shares}`,
      `浏览次数: ${stats.views}`,
      '',
      '【转化统计】',
      `推广次数: ${stats.promotions}`,
      `成交次数: ${stats.deals}`,
      '',
      '================================',
      `导出时间: ${this.formatDate(new Date())}`
    ].join('\n');
    
    wx.showModal({
      title: '日报导出',
      content: content,
      showCancel: true,
      cancelText: '关闭',
      confirmText: '复制数据',
      success: (res) => {
        if (res.confirm) {
          wx.setClipboardData({
            data: content,
            success: () => {
              wx.showToast({ title: '已复制到剪贴板', icon: 'success' });
            }
          });
        }
      }
    });
  }
});
