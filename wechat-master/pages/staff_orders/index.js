const api = require('../../utils/api');
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    orders: [],
    loading: false,
    showDetail: false,
    currentOrder: null,
    searchKeyword: '',
    currentTab: 'all',
    totalCount: 0,
    statistics: {
      total: 0,
      pending: 0,
      paid: 0,
      completed: 0
    },
    emptyTitle: '暂无订单',
    emptyDesc: '暂无员工订单'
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
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) return;

    const staffId = userInfo.id;
    api.getStaffStats(staffId).then(res => {
      this.setData({
        statistics: {
          total: res.order_count || 0,
          paid: res.paid_order_count || 0,
          completed: res.completed_order_count || 0,
          pending: (res.order_count || 0) - (res.paid_order_count || 0) - (res.completed_order_count || 0)
        }
      });
    }).catch(err => {
      console.error('加载统计失败:', err);
    });
  },

  loadData() {
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) {
      this.setData({ loading: false });
      return;
    }

    this.setData({ loading: true });

    const { currentTab, searchKeyword } = this.data;
    const staffId = userInfo.id;
    
    wx.request({
      url: `${BASE_URL}/orders/staff/${staffId}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          let list = res.data?.data || res.data || [];
          
          if (currentTab === 'paid') {
            list = list.filter(item => item.status === 'paid');
          } else if (currentTab === 'pending') {
            list = list.filter(item => item.status === 'pending');
          } else if (currentTab === 'completed') {
            list = list.filter(item => item.status === 'completed');
          }
          
          if (searchKeyword) {
            const keyword = searchKeyword.toLowerCase();
            list = list.filter(item => 
              (item.order_no && item.order_no.toLowerCase().includes(keyword)) ||
              (item.campaign_title && item.campaign_title.toLowerCase().includes(keyword)) ||
              (item.user_nickname && item.user_nickname.toLowerCase().includes(keyword)) ||
              (item.user_real_name && item.user_real_name.toLowerCase().includes(keyword))
            );
          }
          
          const orders = list.map(item => {
            const amount = Number(item.amount) || 0;
            let statusClass = 'pending';
            let statusText = '待支付';
            if (item.status === 'paid') {
              statusClass = 'paid';
              statusText = '已支付';
            } else if (item.status === 'completed') {
              statusClass = 'completed';
              statusText = '已核销';
            } else if (item.status === 'cancelled') {
              statusClass = 'cancelled';
              statusText = '已取消';
            } else if (item.status === 'refunded') {
              statusClass = 'refunded';
              statusText = '已退款';
            }
            return {
              id: item.id,
              order_no: item.order_no || '-',
              campaign_title: item.campaign_title || '',
              amount,
              amountStr: amount.toFixed(2),
              status: item.status || 'pending',
              statusClass,
              statusText,
              created_at: this.formatDate(item.created_at),
              payment_time: item.payment_time ? this.formatDate(item.payment_time) : '',
              verify_time: item.verify_time ? this.formatDate(item.verify_time) : '',
              user_avatar: item.user_avatar || '',
              user_nickname: item.user_nickname || '',
              user_real_name: item.user_real_name || '',
              user_phone: item.user_phone || '',
              verification_count: item.verification_count || 1,
              verification_remaining: item.verification_remaining !== undefined ? item.verification_remaining : 1,
              referrer_name: item.referrer_name || '',
              staff_name: item.staff_name || ''
            };
          });
          
          this.setData({ 
            orders, 
            loading: false,
            totalCount: orders.length
          });
          
          this.updateEmptyState();
        } else {
          this.setData({ orders: [], loading: false, totalCount: 0 });
          this.updateEmptyState();
        }
      },
      fail: () => {
        this.setData({ orders: [], loading: false, totalCount: 0 });
        this.updateEmptyState();
      }
    });
  },

  updateEmptyState() {
    const { currentTab, searchKeyword } = this.data;
    
    if (searchKeyword) {
      this.setData({
        emptyTitle: '未找到相关订单',
        emptyDesc: '换个关键词试试吧'
      });
    } else if (currentTab === 'all') {
      this.setData({
        emptyTitle: '暂无订单',
        emptyDesc: '暂无员工订单'
      });
    } else if (currentTab === 'paid') {
      this.setData({
        emptyTitle: '暂无已支付订单',
        emptyDesc: '暂无已支付订单'
      });
    } else if (currentTab === 'pending') {
      this.setData({
        emptyTitle: '暂无待支付订单',
        emptyDesc: '暂无待支付订单'
      });
    } else if (currentTab === 'completed') {
      this.setData({
        emptyTitle: '暂无已核销订单',
        emptyDesc: '暂无已核销订单'
      });
    }
  },

  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  onSearchConfirm(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
    this.loadData();
  },

  clearSearch() {
    this.setData({
      searchKeyword: ''
    });
    this.loadData();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.currentTab) return;
    
    this.setData({
      currentTab: tab,
      searchKeyword: ''
    });
    this.loadData();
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

  showOrderDetail(e) {
    const order = e.currentTarget.dataset.order;
    this.setData({
      showDetail: true,
      currentOrder: order
    });
  },

  hideOrderDetail() {
    this.setData({
      showDetail: false,
      currentOrder: null
    });
  },

  preventBubble() {
    
  },

  onPullDownRefresh() {
    this.loadData();
    this.loadStatistics();
    wx.stopPullDownRefresh();
  }
});