const api = require('../../utils/api');

Page({
  data: {
    customerId: '',
    customer: null,
    orders: [],
    recentBrowses: [],
    loading: true
  },

  onLoad: function(options) {
    if (options.id) {
      this.setData({ customerId: options.id });
      this.loadCustomerDetail();
    }
  },

  onShow: function() {
    if (this.data.customerId) {
      this.loadCustomerDetail();
    }
  },

  loadCustomerDetail: function() {
    this.setData({ loading: true });
    
    api.getCustomerDetail(this.data.customerId).then(res => {
      if (res.error) {
        wx.showToast({ title: res.error, icon: 'none' });
        this.setData({ loading: false });
        return;
      }
      
      // 格式化数据
      const customer = {
        ...res,
        created_at: this.formatDateTime(res.created_at),
        last_login_at: this.formatDateTime(res.last_login_at),
      };
      
      const orders = (res.orders || []).map(order => ({
        ...order,
        created_at: this.formatDateTime(order.created_at),
        statusText: this.getOrderStatusText(order.status),
        statusClass: this.getOrderStatusClass(order.status),
      }));
      
      const recentBrowses = (res.recent_browses || []).map(browse => ({
        ...browse,
        created_at: this.formatDateTime(browse.created_at),
        actionText: this.getActionText(browse.action),
      }));
      
      this.setData({
        customer,
        orders,
        recentBrowses,
        loading: false
      });
    }).catch(err => {
      console.error('加载客户详情失败:', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
      this.setData({ loading: false });
    });
  },

  formatDateTime: function(dateStr) {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  getOrderStatusText: function(status) {
    const statusMap = {
      'pending': '待支付',
      'paid': '已支付',
      'cancelled': '已取消',
      'refunded': '已退款',
      'completed': '已完成'
    };
    return statusMap[status] || status;
  },

  getOrderStatusClass: function(status) {
    const classMap = {
      'pending': 'pending',
      'paid': 'paid',
      'cancelled': 'cancelled',
      'refunded': 'refunded',
      'completed': 'completed'
    };
    return classMap[status] || '';
  },

  getActionText: function(action) {
    const actionMap = {
      'view': '浏览',
      'share': '分享',
      'click': '点击',
      'purchase': '购买'
    };
    return actionMap[action] || action;
  },

  callPhone: function() {
    const phone = this.data.customer?.phone;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    }
  },

  copyPhone: function() {
    const phone = this.data.customer?.phone;
    if (phone) {
      wx.setClipboardData({
        data: phone,
        success: () => {
          wx.showToast({ title: '已复制', icon: 'success' });
        }
      });
    }
  }
});
