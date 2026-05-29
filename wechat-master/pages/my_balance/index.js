// pages/my_balance/index.js
const api = require('../../utils/api');

Page({
  data: {
    balance: 0,
    balanceStr: '0.00',
    totalEarnings: 0,
    totalEarningsStr: '0.00',
    totalWithdrawn: 0,
    totalWithdrawnStr: '0.00',
    activeTab: 'redpacket',
    redpacketList: [],
    commissionList: [],
    withdrawList: []
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) return;

    try {
      const [balance, redpackets, commissions, withdrawals] = await Promise.all([
        api.getUserBalance(userInfo.id),
        api.getUserRedPackets(userInfo.id),
        api.getUserCommissions(userInfo.id),
        api.getUserWithdrawals(userInfo.id)
      ]);

      const balanceNum = Number(balance.balance) || 0;
      const totalEarnings = Number(balance.total_earnings) || 0;
      const totalWithdrawn = Number(balance.total_withdrawn) || 0;

      // 处理红包列表金额格式
      const redpacketList = (redpackets.data || []).map(item => ({
        ...item,
        amount: Number(item.amount) || 0,
        amountStr: (Number(item.amount) || 0).toFixed(2)
      }));

      // 处理佣金列表金额格式
      const commissionList = (commissions.data || []).map(item => ({
        ...item,
        amount: Number(item.amount) || 0,
        amountStr: (Number(item.amount) || 0).toFixed(2)
      }));

      // 处理提现列表金额格式
      const withdrawList = (withdrawals.data || []).map(item => ({
        ...item,
        amount: Number(item.amount) || 0,
        amountStr: (Number(item.amount) || 0).toFixed(2)
      }));

      this.setData({
        balance: balanceNum,
        balanceStr: balanceNum.toFixed(2),
        totalEarnings,
        totalEarningsStr: totalEarnings.toFixed(2),
        totalWithdrawn,
        totalWithdrawnStr: totalWithdrawn.toFixed(2),
        redpacketList,
        commissionList,
        withdrawList
      });
    } catch (err) {
      console.error('加载数据失败:', err);
    }
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.tab });
  },

  goToWithdraw() {
    wx.showModal({
      title: '提现',
      placeholderText: '请输入提现金额',
      editable: true,
      success: async (res) => {
        if (res.confirm && res.content) {
          const amount = parseFloat(res.content);
          if (isNaN(amount) || amount <= 0) {
            wx.showToast({ title: '请输入有效金额', icon: 'none' });
            return;
          }
          if (amount > this.data.balance) {
            wx.showToast({ title: '余额不足', icon: 'none' });
            return;
          }

          const userInfo = wx.getStorageSync('userInfo');
          try {
            wx.showLoading({ title: '申请中...' });
            await api.requestWithdraw(userInfo.id, amount);
            wx.hideLoading();
            wx.showToast({ title: '提现申请成功', icon: 'success' });
            this.loadData();
          } catch (err) {
            wx.hideLoading();
            wx.showToast({ title: err.message || '提现失败', icon: 'none' });
          }
        }
      }
    });
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
