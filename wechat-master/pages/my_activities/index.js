// pages/my_activities/index.js
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    activities: [],
    loading: false
  },

  onLoad() {
    this.loadActivities();
  },

  onShow() {
    this.loadActivities();
  },

  loadActivities() {
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) return;

    this.setData({ loading: true });

    wx.request({
      url: `${BASE_URL}/staff/participations/user/${userInfo.id}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          const activities = (res.data || []).map(item => ({
            ...item,
            createdAt: this.formatDate(item.joinTime || item.createdAt)
          }));
          this.setData({ activities, loading: false });
        } else {
          this.setData({ activities: [], loading: false });
        }
      },
      fail: () => {
        this.setData({ activities: [], loading: false });
      }
    });
  },

  formatDate(dateStr) {
    if (!dateStr) return '未知';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  viewActivity(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: `/pages/campaign_detail/index?id=${id}` });
    }
  },

  goToHome() {
    wx.switchTab({ url: '/pages/user_index/index' });
  },

  onPullDownRefresh() {
    this.loadActivities();
    wx.stopPullDownRefresh();
  }
});
