const api = require('../../utils/api');

Page({
  data: {
    campaignList: [],
    selectedCampaign: null,
    pickerIndex: 0,
    loading: false,
    staffInviteCode: ''
  },

  onLoad: function() {
    this.loadCampaigns();
    this.loadStaffInviteCode();
  },

  loadStaffInviteCode: function() {
    api.getInviteCode().then(res => {
      this.setData({ staffInviteCode: res.invite_code || '' });
    }).catch(err => {
      console.error('获取员工邀请码失败:', err);
    });
  },

  onShareAppMessage: function() {
    const campaign = this.data.selectedCampaign;
    const inviteCode = this.data.staffInviteCode;
    if (campaign) {
      return {
        title: campaign.title || '活动分享',
        path: `/pages/campaign_detail/index?id=${campaign.id}&code=${inviteCode}`,
        imageUrl: campaign.cover_image || ''
      };
    }
    return {
      title: '活动分享',
      path: '/pages/staff_index/index'
    };
  },

  loadCampaigns: function() {
    this.setData({ loading: true });
    
    const token = wx.getStorageSync('token');
    if (!token) {
      this.setData({
        campaignList: [],
        loading: false
      });
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }

    api.getCampaigns({ page: 1, limit: 100 }).then(res => {
      const list = Array.isArray(res) ? res : (res.data || []);
      this.setData({
        campaignList: list,
        loading: false
      });
    }).catch(err => {
      console.error('加载活动列表失败:', err);
      this.setData({
        campaignList: [],
        loading: false
      });
    });
  },

  onCampaignChange: function(e) {
    const index = e.detail.value;
    const campaign = this.data.campaignList[index];
    this.setData({
      selectedCampaign: campaign,
      pickerIndex: index
    });
  },

  copyLink: function() {
    const campaign = this.data.selectedCampaign;
    const inviteCode = this.data.staffInviteCode;
    if (!campaign) {
      wx.showToast({ title: '请先选择活动', icon: 'none' });
      return;
    }

    const link = `${campaign.title}\n\n🎁 活动链接：\npages/campaign_detail/index?id=${campaign.id}&code=${inviteCode}\n\n📌 使用此链接参加活动，可获得专属返现优惠！`;
    
    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        });
      }
    });
  },

  generatePoster: function() {
    wx.showToast({
      title: '海报功能开发中',
      icon: 'none'
    });
  },

  goToUserSimulate: function() {
    const campaign = this.data.selectedCampaign;
    const inviteCode = this.data.staffInviteCode;
    if (!campaign) {
      wx.showToast({ title: '请先选择活动', icon: 'none' });
      return;
    }
    
    wx.navigateTo({
      url: `/pages/user_simulate/index?campaignId=${campaign.id}&inviteCode=${inviteCode}`
    });
  },

  onPullDownRefresh: function() {
    this.loadCampaigns();
    this.loadStaffInviteCode();
    setTimeout(() => {
      wx.stopPullDownRefresh();
      wx.showToast({
        title: '刷新成功',
        icon: 'success',
        duration: 1500
      });
    }, 1000);
  }
});
