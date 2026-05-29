// pages/campaign_list/index.js
const api = require('../../utils/api');
const config = require('../../utils/config');

Page({
  data: {
    campaigns: [],
    loading: true,
    statusFilter: ''
  },

  onLoad: function (options) {
    console.log('活动列表页面加载');
    this.loadCampaigns();
  },

  onShow: function () {
    console.log('活动列表页面显示');
  },

  onPullDownRefresh: function () {
    console.log('下拉刷新');
    this.loadCampaigns();
  },

  // 格式化图片URL
  formatImageUrl: function(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return config.API_BASE_URL + url;
  },

  // 加载活动列表
  loadCampaigns: function () {
    const that = this;
    that.setData({ loading: true });

    wx.request({
      url: config.API_BASE_URL + '/campaigns/active/list',
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          const campaigns = (res.data || []).map(item => {
            return {
              ...item,
              statusText: that.getStatusText(item.status),
              typeText: that.getTypeText(item.type),
              start_time: that.formatDate(item.start_time),
              end_time: that.formatDate(item.end_time),
              cover_image: that.formatImageUrl(item.cover_image),
              banner_image: item.banner_images && item.banner_images.length > 0 
                ? that.formatImageUrl(item.banner_images[0]) 
                : that.formatImageUrl(item.cover_image)
            };
          });
          
          that.setData({
            campaigns: campaigns,
            loading: false
          });
        } else {
          that.setData({ loading: false });
          wx.showToast({
            title: '获取活动列表失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('获取活动列表失败:', err);
        that.setData({ loading: false });
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        });
      }
    });
  },

  // 状态筛选
  onStatusFilter: function (e) {
    this.setData({ statusFilter: e.detail.value });
    this.loadCampaigns();
  },

  // 获取状态文本
  getStatusText: function (status) {
    const statusMap = {
      'draft': '草稿',
      'pending': '待审核',
      'active': '进行中',
      'paused': '已暂停',
      'ended': '已结束',
      'frozen': '已冻结'
    };
    return statusMap[status] || status;
  },

  // 获取类型文本
  getTypeText: function (type) {
    const typeMap = {
      'lottery': '抽奖',
      'red_packet': '红包',
      'coupon': '优惠券',
      'game': '游戏',
      'task': '任务',
      'shop': '商城'
    };
    return typeMap[type] || type;
  },

  // 格式化日期
  formatDate: function (dateStr) {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  // 查看活动详情
  viewCampaign: function (e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/campaign_detail/index?id=${id}`
    });
  },

  // 切换活动状态（激活/冻结）
  toggleCampaignStatus: function (e) {
    const id = e.currentTarget.dataset.id;
    const status = e.currentTarget.dataset.status;
    const that = this;
    const action = status === 'active' ? '冻结' : '激活';
    
    wx.showModal({
      title: '确认操作',
      content: `确定要${action}此活动吗？`,
      success: (res) => {
        if (res.confirm) {
          wx.request({
            url: config.API_BASE_URL + `/campaigns/${id}/toggle`,
            method: 'PATCH',
            success: (res) => {
              if (res.statusCode === 200) {
                wx.showToast({
                  title: `活动已${action}`,
                  icon: 'success'
                });
                that.loadCampaigns();
              } else {
                wx.showToast({
                  title: res.data?.message || '操作失败',
                  icon: 'none'
                });
              }
            },
            fail: (err) => {
              console.error(`${action}活动失败:`, err);
              wx.showToast({
                title: '网络错误',
                icon: 'none'
              });
            }
          });
        }
      }
    });
  }
});