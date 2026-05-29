const api = require('../../utils/api');

Page({
  data: {
    date: '',
    loading: false,
    users: [],
    totals: {
      orders: 0,
      paid_orders: 0,
      total_amount: '0.00',
      shares: 0,
      views: 0,
      promotions: 0,
      deals: 0
    },
    totalUsers: 0
  },

  onLoad: function() {
    this.initDate();
    this.loadReport();
  },

  onShow: function() {
    this.loadReport();
  },

  initDate: function() {
    const today = this.formatDate(new Date());
    this.setData({ date: today });
  },

  formatDate: function(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  loadReport: function() {
    this.setData({ loading: true });
    
    api.getAllUsersDailyReport(this.data.date).then(res => {
      if (res.success) {
        this.setData({ 
          users: res.users || [],
          totals: res.totals || this.data.totals,
          totalUsers: res.total_users || 0,
          loading: false
        });
      } else {
        this.setData({ loading: false });
      }
    }).catch(err => {
      console.error('加载日报失败:', err);
      this.setData({ loading: false });
    });
  },

  onDateChange: function(e) {
    this.setData({ date: e.detail.value });
    this.loadReport();
  },

  onPullDownRefresh: function() {
    this.loadReport();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 500);
  },

  exportReport: function() {
    const stats = this.data.totals;
    const date = this.data.date;
    const users = this.data.users;
    
    let userRows = users.map(u => 
      `${u.nickname}\t${u.phone}\t${u.orders}\t${u.paid_orders}\t¥${u.total_amount}\t${u.shares}\t${u.views}`
    ).join('\n');

    const content = [
      '优智创美容 - 员工日报汇总',
      `统计日期: ${date}`,
      `员工总数: ${this.data.totalUsers}`,
      '',
      '【汇总统计】',
      `总订单数: ${stats.orders}`,
      `已支付订单: ${stats.paid_orders}`,
      `订单总额: ¥${stats.total_amount}`,
      `分享次数: ${stats.shares}`,
      `浏览次数: ${stats.views}`,
      `推广次数: ${stats.promotions}`,
      `成交次数: ${stats.deals}`,
      '',
      '【员工明细】',
      '昵称\t手机号\t总订单\t已支付\t金额\t分享\t浏览',
      userRows,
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
  },

  viewUserDetail: function(e) {
    const userId = e.currentTarget.dataset.userid;
    const nickname = e.currentTarget.dataset.nickname;
    wx.navigateTo({
      url: `/pages/staff_daily_report/index?userId=${userId}&nickname=${nickname}`
    });
  }
});
