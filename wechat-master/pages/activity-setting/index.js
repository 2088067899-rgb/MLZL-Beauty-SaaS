const api = require('../../utils/api');

Page({
  data: {
    campaignList: [],
    selectedCampaign: null,
    pickerIndex: 0,
    loading: false,
    formData: {
      title: '',
      merchant_name: '',
      merchant_phone: '',
      merchant_address: '',
      virtual_views: 0,
      virtual_registrations: 0,
      virtual_participates: 0,
      virtual_shares: 0,
      isPaused: false
    }
  },

  onLoad: function(options) {
    this.loadCampaigns();
  },

  onShow: function() {
    wx.setNavigationBarTitle({
      title: '活动基本设置'
    });
  },

  getStatusText(status) {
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

  async loadCampaigns() {
    this.setData({ loading: true });
    try {
      const res = await api.getCampaigns({ page: 1, limit: 100 });
      let list = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (res && Array.isArray(res.data)) {
        list = res.data;
      }
      this.setData({
        campaignList: list,
        loading: false
      });
    } catch (err) {
      console.error('加载活动列表失败:', err);
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  async onCampaignChange(e) {
    const index = e.detail.value;
    const campaign = this.data.campaignList[index];
    
    this.setData({ loading: true, pickerIndex: index });
    try {
      const detail = await api.getCampaignDetail(campaign.id);
      const settings = detail.settings || {};
      const stats = detail.statistics || {};
      
      this.setData({
        selectedCampaign: detail,
        loading: false,
        formData: {
          title: detail.title || '',
          merchant_name: detail.merchant_name || '',
          merchant_phone: detail.merchant_phone || '',
          merchant_address: detail.merchant_address || '',
          virtual_views: settings.virtual_views || stats.virtual_views || 0,
          virtual_registrations: settings.virtual_registrations || stats.virtual_registrations || 0,
          virtual_participates: settings.virtual_participates || stats.virtual_participates || 0,
          virtual_shares: settings.virtual_shares || stats.virtual_shares || 0,
          isPaused: detail.status === 'paused'
        }
      });
    } catch (err) {
      console.error('加载活动详情失败:', err);
      this.setData({ loading: false });
      wx.showToast({
        title: '加载活动详情失败',
        icon: 'none'
      });
    }
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({
      [`formData.${field}`]: value
    });
  },

  onSwitchChange(e) {
    this.setData({
      'formData.isPaused': e.detail.value
    });
  },

  async saveSettings() {
    const { selectedCampaign, formData } = this.data;
    if (!selectedCampaign) return;

    const newStatus = formData.isPaused ? 'paused' : 'active';

    const updateData = {
      title: formData.title,
      merchant_name: formData.merchant_name,
      merchant_phone: formData.merchant_phone,
      merchant_address: formData.merchant_address,
      status: newStatus,
      settings: {
        ...selectedCampaign.settings,
        virtual_views: parseInt(formData.virtual_views) || 0,
        virtual_registrations: parseInt(formData.virtual_registrations) || 0,
        virtual_participates: parseInt(formData.virtual_participates) || 0,
        virtual_shares: parseInt(formData.virtual_shares) || 0
      }
    };

    this.setData({ loading: true });
    try {
      await api.updateCampaign(selectedCampaign.id, updateData);
      this.setData({ loading: false });
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (err) {
      console.error('保存失败:', err);
      this.setData({ loading: false });
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  }
});
