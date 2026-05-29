const api = require('../../utils/api');

Page({
  data: {
    customerList: [],
    statistics: {
      total_customers: 0,
      customers_with_orders: 0,
      total_orders: 0,
      total_amount: '0.00',
      total_browses: 0
    },
    loading: true,
    page: 1,
    limit: 20,
    hasMore: true,
    searchKeyword: '',
    showSearch: false
  },

  onLoad: function() {
    this.loadStatistics();
    this.loadCustomers();
  },

  onShow: function() {
    this.loadStatistics();
    this.loadCustomers();
  },

  onPullDownRefresh: function() {
    this.setData({ page: 1, customerList: [], hasMore: true });
    this.loadStatistics();
    this.loadCustomers();
  },

  onReachBottom: function() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({ page: this.data.page + 1 });
      this.loadCustomers(true);
    }
  },

  loadStatistics: function() {
    api.getCustomerStatistics().then(res => {
      this.setData({ statistics: res });
    }).catch(err => {
      console.error('加载统计失败:', err);
    });
  },

  loadCustomers: function(isLoadMore = false) {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    const params = {
      page: this.data.page,
      limit: this.data.limit
    };
    
    if (this.data.searchKeyword) {
      params.keyword = this.data.searchKeyword;
    }
    
    api.getCustomerList(params).then(res => {
      let customers = res.data || [];
      
      // 格式化数据
      customers = customers.map(item => ({
        ...item,
        created_at: this.formatDate(item.created_at),
        last_buy_time: item.last_buy_time ? this.formatDate(item.last_buy_time) : '暂无购买'
      }));
      
      if (isLoadMore) {
        this.setData({
          customerList: [...this.data.customerList, ...customers],
          hasMore: customers.length >= this.data.limit,
          loading: false
        });
      } else {
        this.setData({
          customerList: customers,
          hasMore: customers.length >= this.data.limit,
          loading: false
        });
      }
      
      wx.stopPullDownRefresh();
    }).catch(err => {
      console.error('加载客户列表失败:', err);
      this.setData({ loading: false, customerList: [] });
      wx.stopPullDownRefresh();
    });
  },

  formatDate: function(dateStr) {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  goToCustomerDetail: function(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/customer_detail/index?id=${id}`
    });
  },

  toggleSearch: function() {
    this.setData({ showSearch: !this.data.showSearch });
    if (!this.data.showSearch) {
      this.setData({ searchKeyword: '' });
    }
  },

  onSearchInput: function(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  onSearchConfirm: function(e) {
    this.setData({ page: 1, customerList: [], hasMore: true });
    this.loadCustomers();
  },

  clearSearch: function() {
    this.setData({ searchKeyword: '', page: 1, customerList: [], hasMore: true });
    this.loadCustomers();
  },

  onPullDownRefresh: function() {
    this.setData({ page: 1, customerList: [], hasMore: true });
    this.loadStatistics();
    this.loadCustomers();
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
