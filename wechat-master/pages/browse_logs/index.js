// pages/browse_logs/index.js
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    logs: [],
    loading: false,
    total: 0,
    statistics: {
      total: 0,
      todayCount: 0
    }
  },

  onLoad() {
    this.loadData();
    this.loadStatistics();
  },

  onShow() {
    this.loadData();
    this.loadStatistics();
  },

  loadStatistics() {
    wx.request({
      url: `${BASE_URL}/browse-logs/statistics`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({
            statistics: {
              total: res.data.total || 0,
              todayCount: res.data.todayCount || 0
            }
          });
        }
      }
    });
  },

  loadData() {
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) {
      this.setData({ loading: false });
      return;
    }

    this.setData({ loading: true });

    wx.request({
      url: `${BASE_URL}/browse-logs/user/${userInfo.id}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          const list = res.data || [];
          const logs = list.map(item => {
            let actionText = '浏览';
            if (item.action === 'click') actionText = '点击';
            else if (item.action === 'share') actionText = '分享';
            else if (item.action === 'participate') actionText = '参加';
            else if (item.action === 'purchase') actionText = '购买';
            
            return {
              ...item,
              actionText,
              created_at: this.formatDate(item.created_at)
            };
          });
          this.setData({ 
            logs, 
            loading: false,
            total: logs.length
          });
        } else {
          this.setData({ logs: [], loading: false, total: 0 });
        }
      },
      fail: () => {
        this.setData({ logs: [], loading: false, total: 0 });
      }
    });
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  onPullDownRefresh() {
    this.loadData();
    this.loadStatistics();
    wx.stopPullDownRefresh();
  }
});
