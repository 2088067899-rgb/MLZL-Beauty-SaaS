// pages/my_orders/index.js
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
    emptyDesc: '去活动商城看看吧'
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
      url: `${BASE_URL}/orders/statistics`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({
            statistics: {
              total: res.data.total || 0,
              pending: res.data.pending || 0,
              paid: res.data.paid || 0,
              completed: res.data.completed || 0
            }
          });
        }
      },
      fail: () => {
        this.setData({
          statistics: {
            total: 0,
            pending: 0,
            paid: 0,
            completed: 0
          }
        });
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

    const { currentTab, searchKeyword } = this.data;
    
    let url = `${BASE_URL}/orders/user/${userInfo.id}`;
    
    wx.request({
      url: url,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          let list = res.data?.data || res.data || [];
          
          if (currentTab === 'paid') {
            list = list.filter(item => item.status === 'paid');
          } else if (currentTab === 'refunded') {
            list = list.filter(item => item.status === 'refunded');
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
              product_name: item.product_name || '商品',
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
        emptyDesc: '去活动商城看看吧'
      });
    } else if (currentTab === 'paid') {
      this.setData({
        emptyTitle: '暂无已支付订单',
        emptyDesc: '参加活动后即可查看'
      });
    } else if (currentTab === 'refunded') {
      this.setData({
        emptyTitle: '暂无退款订单',
        emptyDesc: ''
      });
    } else if (currentTab === 'completed') {
      this.setData({
        emptyTitle: '暂无已核销订单',
        emptyDesc: '支付后到店核销即可'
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

  goToShop() {
    wx.navigateTo({ url: '/pages/campaign_shop/index' });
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
