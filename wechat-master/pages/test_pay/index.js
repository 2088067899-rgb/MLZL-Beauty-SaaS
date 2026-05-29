const api = require('../../utils/api');

Page({
  data: {
    inviteCode: '',
    amount: 100,
    loading: false,
    campaigns: [],
    selectedCampaignId: null,
    selectedCampaignName: '',
    result: null,
    error: '',
    showResult: false,
    staffBefore: null,
    staffAfter: null,
  },

  onLoad() {
    this.loadCampaigns();

    const code = wx.getStorageSync('lastInviteCode') || '';
    if (code) this.setData({ inviteCode: code });
  },

  loadCampaigns() {
    const token = wx.getStorageSync('token');
    wx.request({
      url: `${api.BASE_URL}/test/campaigns`,
      header: { 'Authorization': `Bearer ${token}` },
      success: (res) => {
        if (res.statusCode === 200 && res.data.length > 0) {
          this.setData({ 
            campaigns: res.data,
            selectedCampaignId: res.data[0].id,
            selectedCampaignName: res.data[0].title
          });
        }
      }
    });
  },

  onInviteCodeInput(e) {
    this.setData({ inviteCode: e.detail.value.trim() });
  },

  inputAmount(e) {
    this.setData({ amount: Number(e.detail.value) || 0 });
  },

  setAmount(e) {
    this.setData({ amount: Number(e.currentTarget.dataset.amount) });
  },

  onSelectCampaign(e) {
    const index = e.detail.value;
    const c = this.data.campaigns[index];
    this.setData({ selectedCampaignId: c.id, selectedCampaignName: c.title });
  },

  // 查看员工当前数据
  viewStaffStats() {
    const { inviteCode } = this.data;
    if (!inviteCode) {
      wx.showToast({ title: '请先输入推荐码', icon: 'none' });
      return;
    }
    const token = wx.getStorageSync('token');
    wx.showLoading({ title: '查询中...' });
    wx.request({
      url: `${api.BASE_URL}/test/staff-stats?invite_code=${inviteCode}`,
      header: { 'Authorization': `Bearer ${token}` },
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200) {
          this.setData({ staffBefore: res.data });
        } else {
          wx.showToast({ title: res.data?.message || '查询失败', icon: 'none' });
        }
      },
      fail: () => { wx.hideLoading(); wx.showToast({ title: '网络错误', icon: 'none' }); }
    });
  },

  startTest() {
    const { inviteCode, amount, selectedCampaignId } = this.data;
    if (!inviteCode) { wx.showToast({ title: '请输入员工推荐码', icon: 'none' }); return; }
    if (!amount || amount <= 0) { wx.showToast({ title: '请输入有效金额', icon: 'none' }); return; }

    this.setData({ loading: true, error: '', result: null, showResult: false });

    wx.setStorageSync('lastInviteCode', inviteCode);

    const token = wx.getStorageSync('token');
    const body = { invite_code: inviteCode, amount };
    if (selectedCampaignId) body.campaign_id = selectedCampaignId;

    wx.request({
      url: `${api.BASE_URL}/test/simulate-payment`,
      method: 'POST',
      header: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      data: body,
      success: (res) => {
        this.setData({ loading: false });
        if (res.statusCode >= 200 && res.statusCode < 300) {
          this.setData({
            result: res.data,
            staffBefore: res.data.staff_before,
            staffAfter: res.data.staff_after,
            showResult: true
          });
          wx.showToast({ title: '测试完成', icon: 'success' });
        } else {
          this.setData({ error: res.data?.message || '请求失败' });
        }
      },
      fail: (err) => {
        this.setData({ loading: false, error: '网络错误: ' + (err.errMsg || '') });
      }
    });
  },

  onBack() {
    wx.navigateBack();
  }
});
